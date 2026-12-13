import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type, idempotency-key","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const sha=async(s:string)=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");};
const uuid=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL"),serviceRole=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!serviceRole)return json({error:"Server configuration incomplete"},500);
  const auth=req.headers.get("Authorization")||"",rawKey=auth.startsWith("Bearer ")?auth.slice(7).trim():"";
  if(!rawKey.startsWith("hmo_live_")||rawKey.length<40||rawKey.length>100)return json({error:"Invalid API key"},401);
  const db=createClient(url,serviceRole,{auth:{persistSession:false,autoRefreshToken:false}});
  const keyHash=await sha(rawKey);
  const {data:key,error:keyError}=await db.from("store_reseller_api_keys").select("id,reseller_id").eq("key_hash",keyHash).is("revoked_at",null).maybeSingle();
  if(keyError)throw keyError;
  if(!key)return json({error:"Invalid or revoked API key"},401);
  const {data:reseller,error:resellerError}=await db.from("store_resellers").select("id,user_id,display_name,status").eq("id",key.reseller_id).maybeSingle();
  if(resellerError)throw resellerError;
  if(!reseller||reseller.status!=="approved")return json({error:"Reseller account is not approved"},403);
  await db.from("store_reseller_api_keys").update({last_used_at:new Date().toISOString()}).eq("id",key.id);
  const body=await req.json().catch(()=>({})),action=String(body?.action||"");
  if(action==="services"){
   const requestedLimit=Number(body?.limit??100),requestedOffset=Number(body?.offset??0);
   if(!Number.isInteger(requestedLimit)||requestedLimit<1||requestedLimit>500||!Number.isInteger(requestedOffset)||requestedOffset<0||requestedOffset>1000000)return json({error:"limit must be 1-500 and offset must be a non-negative integer"},400);
   const {data:services,error,count}=await db.from("store_services").select("id,category,name,package_name,description,provider_min,provider_max,provider_type,provider_refill,provider_cancel",{count:"exact"}).eq("active",true).eq("provider","drd3m").eq("provider_type","Default").order("sort_order").range(requestedOffset,requestedOffset+requestedLimit-1);
   if(error)throw error;
   const {data:prices,error:priceError}=await db.from("store_reseller_pricing").select("service_id,price,currency").eq("reseller_id",reseller.id).eq("active",true);
   if(priceError)throw priceError;
   const priceMap=new Map((prices||[]).map(p=>[p.service_id,p]));
   const visible=(services||[]).filter(s=>priceMap.has(s.id)).map(s=>({service:s.id,name:s.name,category:s.category,package:s.package_name,rate:Number(priceMap.get(s.id).price),currency:"EGP",min:s.provider_min||1,max:s.provider_max||10000000,type:s.provider_type,refill:s.provider_refill,cancel:s.provider_cancel}));
   const nextOffset=requestedOffset+(services||[]).length;
   return json({success:true,action,count:visible.length,total_catalog_services:count||0,offset:requestedOffset,limit:requestedLimit,next_offset:nextOffset,has_more:nextOffset<(count||0),services:visible});
  }
  if(action==="balance"){
   const {data:balance,error}=await db.rpc("get_store_reseller_balance",{p_reseller_id:reseller.id});
   if(error)throw error;
   return json({success:true,balance:Number(balance||0),currency:"EGP"});
  }
  if(action==="status"){
   const requested=String(body?.order||"").trim();
   let query=db.from("store_orders").select("order_number,id,status,provider,provider_order_id,provider_status,provider_remains,provider_start_count,provider_refunded_amount,price_label,created_at").eq("reseller_id",reseller.id);
   if(/^\d+$/.test(requested))query=query.eq("order_number",Number(requested));
   else if(uuid(requested))query=query.eq("id",requested);
   else return json({error:"A valid order number or UUID is required"},400);
   const {data:order,error}=await query.maybeSingle();if(error)throw error;if(!order)return json({error:"Order not found"},404);
   if(order.provider==="drd3m"&&order.provider_order_id&&/^\d+$/.test(String(order.provider_order_id))){
    const providerKey=Deno.env.get("DRD3M_API_KEY");
    if(providerKey){
     try{
      const response=await fetch("https://drd3m.me/api/v2",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({key:providerKey,action:"status",order:String(order.provider_order_id)}),signal:AbortSignal.timeout(15000)});
      if(response.ok){
       const state:any=await response.json();if(state&&typeof state==="object"&&!Array.isArray(state)&&state.status){
        const normalized=String(state.status).toLowerCase();
        const remains=state.remains!==undefined&&Number.isFinite(Number(state.remains))?Math.max(0,Math.trunc(Number(state.remains))):null;
        const startCount=state.start_count!==undefined&&Number.isFinite(Number(state.start_count))?Math.max(0,Math.trunc(Number(state.start_count))):null;
        if(["partial","cancelled","canceled"].includes(normalized)){
         if(remains===null)throw new Error("Provider did not return remains; refund was not applied.");
         const {data:refundResult,error:refundError}=await db.rpc("apply_store_reseller_provider_refund",{p_order_id:order.id,p_provider_status:String(state.status),p_provider_remains:remains,p_provider_start_count:startCount});
         if(refundError)throw refundError;
         Object.assign(order,{status:normalized==="partial"?"partial":"cancelled",provider_status:String(state.status),provider_remains:remains,provider_start_count:startCount,provider_refund:refundResult});
        }else{
         const update:any={provider_status:String(state.status),provider_checked_at:new Date().toISOString()};
         if(remains!==null)update.provider_remains=remains;
         if(startCount!==null)update.provider_start_count=startCount;
         if(["completed","complete"].includes(normalized))update.status="completed";
         else if(["in progress","processing"].includes(normalized))update.status="processing";
         const {error:statusUpdateError}=await db.from("store_orders").update(update).eq("id",order.id).eq("reseller_id",reseller.id);
         if(statusUpdateError)throw statusUpdateError;
         Object.assign(order,update);
        }
       }
      }
     }catch(e){console.warn("Reseller status refresh deferred",e);}
    }
   }
   return json({success:true,order:order.order_number||order.id,order_id:order.id,status:order.status,provider_status:order.provider_status,remains:order.provider_remains,start_count:order.provider_start_count,refunded_amount:Number(order.provider_refunded_amount||0),charge:order.price_label,created_at:order.created_at});
  }
  if(action!=="add")return json({error:"Unsupported action. Use services, balance, add, or status."},400);
  const providerKey=Deno.env.get("DRD3M_API_KEY");
  if(!providerKey)return json({error:"Order execution is not configured"},503);
  const serviceId=String(body?.service||""),link=String(body?.link||"").trim(),quantity=Number(body?.quantity);
  const idem=req.headers.get("Idempotency-Key")||String(body?.idempotency_key||"");
  if(!uuid(serviceId))return json({error:"service must be a service UUID from the services action"},400);
  if(!Number.isInteger(quantity)||quantity<1||quantity>10000000)return json({error:"Invalid quantity"},400);
  if(link.length>2048)return json({error:"Link is too long"},400);
  let parsed:URL;try{parsed=new URL(link);}catch{return json({error:"A valid HTTP or HTTPS link is required"},400);}
  if(!["http:","https:"].includes(parsed.protocol)||parsed.username||parsed.password)return json({error:"A valid public HTTP or HTTPS link is required"},400);
  if(idem.length<8||idem.length>128||!/^[A-Za-z0-9._:-]+$/.test(idem))return json({error:"Idempotency-Key header (8-128 safe characters) is required"},400);
  const requestHash=await sha(JSON.stringify({service:serviceId,link,quantity}));
  const {data:created,error:createError}=await db.rpc("create_store_reseller_order",{p_reseller_id:reseller.id,p_service_id:serviceId,p_link:link,p_quantity:quantity,p_idempotency_key:idem,p_request_hash:requestHash});
  if(createError){
   const msg=createError.message||"Unable to create order";
   const status=msg.includes("insufficient reseller balance")?402:msg.includes("idempotency key already used")?409:msg.includes("service is unavailable")||msg.includes("price is not configured")||msg.includes("not enabled")?422:400;
   return json({error:msg},status);
  }
  if(created?.already_submitted)return json(created);
  const orderId=String(created?.order_id||"");if(!uuid(orderId))return json({error:"Order was created but its ID could not be confirmed",order:created?.order},500);
  const claimKey=crypto.randomUUID();
  const {data:claim,error:claimError}=await db.rpc("claim_store_provider_submission",{p_order_id:orderId,p_idempotency_key:claimKey,p_provider:"drd3m"});
  if(claimError)throw claimError;
  const claimRow=Array.isArray(claim)?claim[0]:claim;
  if(!claimRow?.claimed){
   if(claimRow?.current_state==="submitted"&&claimRow?.provider_order_id)return json({success:true,order:created.order,order_id:orderId,provider_order_id:claimRow.provider_order_id,charge:created.charge,currency:"EGP",status:"processing",already_submitted:true});
   if(claimRow?.current_state==="failed_safe")return json({success:false,order:created.order,order_id:orderId,refunded:true,status:"failed",message:"The provider rejected this order and the reseller balance was refunded."});
   return json({success:true,order:created.order,order_id:orderId,charge:created.charge,currency:"EGP",status:"pending_review",message:"Order submission is already in progress or needs reconciliation. Do not resubmit."},202);
  }
  const {data:order,error:orderError}=await db.from("store_orders").select("provider_service_id,account_identifier,quantity").eq("id",orderId).maybeSingle();
  if(orderError||!order)throw orderError||new Error("Order details not found");
  let response:Response;
  try{
   response=await fetch("https://drd3m.me/api/v2",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({key:providerKey,action:"add",service:String(order.provider_service_id),link:String(order.account_identifier),quantity:String(order.quantity)}),signal:AbortSignal.timeout(30000)});
  }catch{
   await db.rpc("update_store_provider_submission",{p_order_id:orderId,p_state:"unknown",p_provider_order_id:null,p_last_error:"Provider network timeout; manual reconciliation required."});
   return json({success:true,order:created.order,order_id:orderId,charge:created.charge,currency:"EGP",status:"pending_review",message:"Provider response is uncertain. Do not resubmit; contact support or query status."},202);
  }
  const raw=await response.text();let payload:any;try{payload=JSON.parse(raw);}catch{
   await db.rpc("update_store_provider_submission",{p_order_id:orderId,p_state:"unknown",p_provider_order_id:null,p_last_error:"Provider returned non-JSON; manual reconciliation required."});
   const pendingResponse={success:true,order:created.order,order_id:orderId,charge:created.charge,currency:"EGP",status:"pending_review",message:"Provider response is unclear. Do not resubmit."};await db.from("store_reseller_api_requests").update({response_json:pendingResponse}).eq("reseller_id",reseller.id).eq("idempotency_key",idem);return json(pendingResponse,202);
  }
  const providerOrder=payload?.order!=null?String(payload.order).trim():"";
  if(!response.ok){
   await db.rpc("update_store_provider_submission",{p_order_id:orderId,p_state:"unknown",p_provider_order_id:null,p_last_error:"Provider HTTP "+response.status});
   const pendingResponse={success:true,order:created.order,order_id:orderId,charge:created.charge,currency:"EGP",status:"pending_review",message:"Provider response is uncertain. Do not resubmit."};await db.from("store_reseller_api_requests").update({response_json:pendingResponse}).eq("reseller_id",reseller.id).eq("idempotency_key",idem);return json(pendingResponse,202);
  }
  if(!/^\d+$/.test(providerOrder)){
   const reason=String(payload?.error||payload?.message||"Provider rejected order").slice(0,300);
   await db.rpc("refund_store_reseller_order",{p_order_id:orderId,p_reason:reason});
   await db.rpc("update_store_provider_submission",{p_order_id:orderId,p_state:"failed_safe",p_provider_order_id:null,p_last_error:reason});
   const rejectedResponse={success:false,order:created.order,order_id:orderId,refunded:true,status:"failed",error:"Provider rejected the order; reseller balance was refunded."};await db.from("store_reseller_api_requests").update({response_json:rejectedResponse}).eq("reseller_id",reseller.id).eq("idempotency_key",idem);return json(rejectedResponse,200);
  }
  const {error:updateError}=await db.rpc("update_store_provider_submission",{p_order_id:orderId,p_state:"submitted",p_provider_order_id:providerOrder,p_last_error:null});
  if(updateError)throw updateError;
  const {error:statusError}=await db.from("store_orders").update({status:"processing",provider_status:"Pending"}).eq("id",orderId);
  if(statusError)throw statusError;
  const successResponse={success:true,order:created.order,order_id:orderId,provider_order_id:providerOrder,charge:created.charge,currency:"EGP",status:"processing"};await db.from("store_reseller_api_requests").update({response_json:successResponse}).eq("reseller_id",reseller.id).eq("idempotency_key",idem);return json(successResponse);
 }catch(error){
  console.error("HAMO reseller API error",error);
  return json({error:"Unable to process API request"},500);
 }
});