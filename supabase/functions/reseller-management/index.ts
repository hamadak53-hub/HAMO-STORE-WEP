import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const hash=async(s:string)=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");};
const makeKey=()=> "hmo_live_"+Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,"0")).join("");
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!anon||!secret)return json({error:"Server configuration incomplete"},500);
  const auth=req.headers.get("Authorization")||"";if(!auth.startsWith("Bearer "))return json({error:"Unauthorized"},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:authData,error:authError}=await userClient.auth.getUser();if(authError||!authData.user)return json({error:"Unauthorized"},401);
  const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}}),uid=authData.user.id,body=await req.json().catch(()=>({})),action=String(body?.action||"");
  if(action==="apply"){
   const name=String(body?.display_name||"").trim(),website=String(body?.website_url||"").trim(),phone=String(body?.contact_phone||"").trim();
   if(name.length<2||name.length>120||website.length>300||phone.length>30)return json({error:"بيانات الطلب غير صالحة."},400);
   if(website){try{const u=new URL(website);if(!["http:","https:"].includes(u.protocol))throw new Error();}catch{return json({error:"رابط الموقع غير صالح."},400);}}
   const {data:old,error:e}=await db.from("store_resellers").select("id,status").eq("user_id",uid).maybeSingle();if(e)throw e;if(old)return json({error:old.status==="pending"?"طلبك قيد المراجعة بالفعل.":"لديك ملف موزع بالفعل؛ تواصل مع الإدارة."},409);
   const {error}=await db.from("store_resellers").insert({user_id:uid,display_name:name,website_url:website||null,contact_phone:phone||null,status:"pending"});if(error)throw error;return json({success:true,status:"pending"});
  }
  if(action==="admin_list"||action==="admin_review"){
   const {data:admin,error}=await db.from("store_admins").select("user_id").eq("user_id",uid).maybeSingle();if(error)throw error;if(!admin)return json({error:"Admin access required."},403);
   if(action==="admin_list"){const {data,error}=await db.from("store_resellers").select("id,user_id,display_name,website_url,contact_phone,status,created_at,admin_note").order("created_at",{ascending:false}).limit(200);if(error)throw error;return json({applications:data||[]});}
   const id=String(body?.reseller_id||""),status=String(body?.status||"");if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected","suspended"].includes(status))return json({error:"Invalid review."},400);
   const now=new Date().toISOString(),{error}=await db.from("store_resellers").update({status,updated_at:now,approved_at:status==="approved"?now:null,approved_by:status==="approved"?uid:null}).eq("id",id);if(error)throw error;return json({success:true,status});
  }
  const {data:reseller,error:re}=await db.from("store_resellers").select("id,status").eq("user_id",uid).maybeSingle();if(re)throw re;if(!reseller||reseller.status!=="approved")return json({error:"حساب الموزع غير معتمد."},403);
  if(action==="list_keys"){const {data,error}=await db.from("store_reseller_api_keys").select("id,label,key_prefix,created_at,last_used_at,revoked_at").eq("reseller_id",reseller.id).is("revoked_at",null).order("created_at",{ascending:false});if(error)throw error;return json({keys:data||[]});}
  if(action==="create_key"){const raw=makeKey(),prefix=raw.slice(0,16),key_hash=await hash(raw),{error}=await db.from("store_reseller_api_keys").insert({reseller_id:reseller.id,label:String(body?.label||"Default key").slice(0,80),key_prefix:prefix,key_hash});if(error)throw error;return json({success:true,api_key:raw,key_prefix:prefix});}
  if(action==="revoke_key"){const id=String(body?.key_id||"");if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Invalid key ID."},400);const {error}=await db.from("store_reseller_api_keys").update({revoked_at:new Date().toISOString()}).eq("id",id).eq("reseller_id",reseller.id).is("revoked_at",null);if(error)throw error;return json({success:true});}
  return json({error:"Unsupported action."},400);
 }catch(e){console.error("reseller management error",e);return json({error:"تعذر إكمال العملية حاليًا."},500);}
});