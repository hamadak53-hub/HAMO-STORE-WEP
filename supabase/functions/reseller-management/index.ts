import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const hash=async(s:string)=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");};
const randomKey=()=>"hmo_live_"+Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,"0")).join("");
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),serviceRole=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!anon||!serviceRole)return json({error:"Server configuration incomplete"},500);
  const authorization=req.headers.get("Authorization")||"";if(!authorization.startsWith("Bearer "))return json({error:"Unauthorized"},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:authData,error:authError}=await userClient.auth.getUser();if(authError||!authData.user)return json({error:"Unauthorized"},401);
  const db=createClient(url,serviceRole,{auth:{persistSession:false,autoRefreshToken:false}}),uid=authData.user.id,body=await req.json().catch(()=>({})),action=String(body?.action||"");
  if(action==="apply"){
   const display_name=String(body?.display_name||"").trim(),website_url=String(body?.website_url||"").trim(),contact_phone=String(body?.contact_phone||"").trim();
   if(display_name.length<2||display_name.length>120||website_url.length>300||contact_phone.length>30)return json({error:"بيانات الطلب غير صالحة."},400);
   if(website_url){try{const u=new URL(website_url);if(!["http:","https:"].includes(u.protocol))throw new Error();}catch{return json({error:"رابط الموقع غير صالح."},400);}}
   const {data:old,error}=await db.from("store_resellers").select("id,status").eq("user_id",uid).maybeSingle();if(error)throw error;if(old)return json({error:old.status==="pending"?"طلبك قيد المراجعة بالفعل.":"لديك ملف موزع بالفعل؛ تواصل مع الإدارة."},409);
   const {error:insertError}=await db.from("store_resellers").insert({user_id:uid,display_name,website_url:website_url||null,contact_phone:contact_phone||null,status:"pending"});if(insertError)throw insertError;return json({success:true,status:"pending"});
  }
  const {data:admin,error:adminError}=await db.from("store_admins").select("user_id").eq("user_id",uid).maybeSingle();if(adminError)throw adminError;
  if(["admin_list","admin_review","admin_credit","admin_set_price","admin_pricing"].includes(action)&&!admin)return json({error:"Admin access required."},403);
  if(action==="admin_list"){const {data,error}=await db.from("store_resellers").select("id,user_id,display_name,website_url,contact_phone,status,created_at,admin_note").order("created_at",{ascending:false}).limit(200);if(error)throw error;return json({applications:data||[]});}
  if(action==="admin_review"){
   const id=String(body?.reseller_id||""),status=String(body?.status||"");if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected","suspended"].includes(status))return json({error:"Invalid review."},400);
   const now=new Date().toISOString(),{error}=await db.from("store_resellers").update({status,updated_at:now,approved_at:status==="approved"?now:null,approved_by:status==="approved"?uid:null}).eq("id",id);if(error)throw error;return json({success:true,status});
  }
  if(action==="admin_credit"){
   const id=String(body?.reseller_id||""),amount=Number(body?.amount),description=String(body?.description||"شحن رصيد موزع").trim().slice(0,180),idempotency_key=String(body?.idempotency_key||"");
   if(!/^[0-9a-f-]{36}$/i.test(id)||!Number.isFinite(amount)||amount<=0||amount>1000000||idempotency_key.length<8||idempotency_key.length>128)return json({error:"Invalid credit details."},400);
   const {data,error}=await db.rpc("admin_credit_store_reseller",{p_reseller_id:id,p_amount:amount,p_description:description,p_idempotency_key:idempotency_key,p_admin_user_id:uid});if(error)throw error;return json({success:true,transaction:data});
  }
  if(action==="admin_pricing"){
   const id=String(body?.reseller_id||"");if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Invalid reseller ID."},400);
   const {data,error}=await db.from("store_reseller_pricing").select("service_id,price,currency,active").eq("reseller_id",id);if(error)throw error;return json({pricing:data||[]});
  }
  if(action==="admin_set_price"){
   const reseller_id=String(body?.reseller_id||""),service_id=String(body?.service_id||""),price=Number(body?.price);
   if(!/^[0-9a-f-]{36}$/i.test(reseller_id)||!/^[0-9a-f-]{36}$/i.test(service_id)||!Number.isFinite(price)||price<=0||price>1000000)return json({error:"Invalid reseller price."},400);
   const {data,error}=await db.from("store_reseller_pricing").upsert({reseller_id,service_id,price,currency:"EGP",active:true,updated_at:new Date().toISOString()},{onConflict:"reseller_id,service_id"}).select().single();if(error)throw error;return json({success:true,pricing:data});
  }
  const {data:reseller,error:resellerError}=await db.from("store_resellers").select("id,status").eq("user_id",uid).maybeSingle();if(resellerError)throw resellerError;if(!reseller||reseller.status!=="approved")return json({error:"حساب الموزع غير معتمد."},403);
  if(action==="list_keys"){const {data,error}=await db.from("store_reseller_api_keys").select("id,label,key_prefix,created_at,last_used_at").eq("reseller_id",reseller.id).is("revoked_at",null).order("created_at",{ascending:false});if(error)throw error;return json({keys:data||[]});}
  if(action==="create_key"){
   const label=String(body?.label||"Default key").trim().slice(0,80)||"Default key",api_key=randomKey(),key_prefix=api_key.slice(0,16),key_hash=await hash(api_key);
   const {error}=await db.from("store_reseller_api_keys").insert({reseller_id:reseller.id,label,key_prefix,key_hash});if(error)throw error;return json({success:true,api_key,key_prefix});
  }
  if(action==="revoke_key"){
   const id=String(body?.key_id||"");if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Invalid key ID."},400);
   const {error}=await db.from("store_reseller_api_keys").update({revoked_at:new Date().toISOString()}).eq("id",id).eq("reseller_id",reseller.id).is("revoked_at",null);if(error)throw error;return json({success:true});
  }
  if(action==="balance"||action==="ledger"){
   const [{data,error},{data:balance,error:balanceError}]=await Promise.all([
    db.from("store_reseller_transactions").select("id,amount,transaction_type,description,created_at,reference_order_id").eq("reseller_id",reseller.id).order("created_at",{ascending:false}).limit(100),
    db.rpc("get_store_reseller_balance",{p_reseller_id:reseller.id})
   ]);if(error)throw error;if(balanceError)throw balanceError;
   return json({transactions:data||[],balance:Number(balance||0),currency:"EGP"});
  }
  return json({error:"Unsupported action."},400);
 }catch(e){console.error("HAMO reseller management error",e);return json({error:"تعذر إكمال العملية حاليًا."},500);}
});