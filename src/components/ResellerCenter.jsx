import React,{useCallback,useEffect,useState} from 'react';
import {KeyRound,ShieldCheck,Code2,Copy,Ban,Wallet,SlidersHorizontal,RefreshCw} from 'lucide-react';
import {supabase} from '../lib/supabase';
const labels={pending:'قيد المراجعة',approved:'موزع معتمد',rejected:'مرفوض',suspended:'موقوف'};
const API_URL='https://ufkdrdkwenimhyzqeduh.supabase.co/functions/v1/reseller-api';
export default function ResellerCenter({user,isAdmin,onBack}){
 const [profile,setProfile]=useState(null),[apps,setApps]=useState([]),[keys,setKeys]=useState([]),[transactions,setTransactions]=useState([]),[balance,setBalance]=useState(0),[services,setServices]=useState([]),[serviceTotal,setServiceTotal]=useState(0),[servicePage,setServicePage]=useState(0),[prices,setPrices]=useState({}),[selected,setSelected]=useState(''),[serviceSearch,setServiceSearch]=useState(''),[credit,setCredit]=useState(''),[creditNote,setCreditNote]=useState('شحن رصيد موزع'),[form,setForm]=useState({display_name:user?.user_metadata?.full_name||'',website_url:'',contact_phone:''}),[secret,setSecret]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const call=useCallback(async(action,extra={})=>{const {data,error}=await supabase.functions.invoke('reseller-management',{body:{action,...extra}});if(error||data?.error)throw new Error(data?.error||error?.message||'تعذر إكمال العملية');return data;},[]);
 const SERVICE_PAGE_SIZE=50;
 const loadServices=useCallback(async()=>{
  if(!isAdmin)return;
  const from=servicePage*SERVICE_PAGE_SIZE;
  let query=supabase.from('store_services').select('id,name,package_name,provider_min,provider_max,provider_type,provider',{count:'exact'}).eq('active',true).eq('provider','drd3m').eq('provider_type','Default').order('name').range(from,from+SERVICE_PAGE_SIZE-1);
  const term=serviceSearch.trim().replace(/[^\\p{L}\\p{N}\\s-]/gu,' ').slice(0,80);
  if(term)query=query.or('name.ilike.%'+term+'%,package_name.ilike.%'+term+'%');
  const {data,error,count}=await query;
  if(error){setError(error.message||'تعذر تحميل الخدمات');return;}
  setServices(data||[]);setServiceTotal(count||0);
 },[isAdmin,servicePage,serviceSearch]);
 useEffect(()=>{loadServices();},[loadServices]);
 const load=useCallback(async()=>{
  if(!user)return;setBusy(true);setError('');
  try{
   if(isAdmin){
    const d=await call('admin_list');setApps(d.applications||[]);

   }else{
    const {data,error}=await supabase.from('store_resellers').select('*').eq('user_id',user.id).maybeSingle();if(error)throw error;setProfile(data);
    if(data?.status==='approved'){
     const [k,l]=await Promise.all([call('list_keys'),call('ledger')]);setKeys(k.keys||[]);setTransactions(l.transactions||[]);setBalance(Number(l.balance||0));
    }
   }
  }catch(e){setError(e.message||'تعذر تحميل البيانات');}finally{setBusy(false);}
 },[user,isAdmin,call]);
 useEffect(()=>{load();},[load]);
 async function apply(e){e.preventDefault();setBusy(true);setError('');setNotice('');try{await call('apply',{display_name:form.display_name.trim(),website_url:form.website_url.trim(),contact_phone:form.contact_phone.trim()});setNotice('تم استلام طلبك. التفعيل بعد موافقة الإدارة.');await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function createKey(){setBusy(true);setError('');setSecret('');try{const d=await call('create_key',{label:'مفتاح HAMO STORE'});setSecret(d.api_key);setNotice('انسخ المفتاح الآن؛ لن يظهر كاملًا مرة أخرى.');await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function revoke(id){if(!window.confirm('إلغاء مفتاح API؟'))return;setBusy(true);try{await call('revoke_key',{key_id:id});await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function review(id,status){setBusy(true);setError('');try{await call('admin_review',{reseller_id:id,status});await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function chooseReseller(id){setSelected(id);setPrices({});if(!id)return;setBusy(true);try{const d=await call('admin_pricing',{reseller_id:id});setPrices(Object.fromEntries((d.pricing||[]).map(x=>[x.service_id,String(x.price)])));}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function savePrice(serviceId){const price=Number(prices[serviceId]);if(!Number.isFinite(price)||price<=0){setError('اكتب سعرًا صحيحًا لكل 1000 وحدة.');return;}setBusy(true);try{await call('admin_set_price',{reseller_id:selected,service_id:serviceId,price});setNotice('تم حفظ سعر الموزع.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function addCredit(e){e.preventDefault();const amount=Number(credit);if(!selected||!Number.isFinite(amount)||amount<=0){setError('حدد موزعًا واكتب مبلغًا صحيحًا.');return;}setBusy(true);try{await call('admin_credit',{reseller_id:selected,amount,description:creditNote,idempotency_key:crypto.randomUUID()});setCredit('');setNotice('تم إضافة الرصيد إلى حساب الموزع.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <section className="account-dashboard wrap reseller-center">
  <div className="account-heading"><div><div className="eyebrow">HAMO STORE · PARTNER PROGRAM</div><h2>مركز <em>الموزعين و API</em></h2><p>إدارة الموزعين والأسعار والرصيد ومفاتيح الربط.</p></div><button className="secondary" onClick={onBack}>العودة للمتجر</button></div>
  <div className="reseller-hero-grid"><article><ShieldCheck/><b>اعتماد الإدارة</b><small>كل موزع يحتاج موافقة قبل التفعيل.</small></article><article><KeyRound/><b>مفاتيح آمنة</b><small>يُحفظ تجزئة المفتاح ويظهر مرة واحدة.</small></article><article><Code2/><b>API موحد</b><small>خدمات متاحة وأسعار جملة وطلبات قابلة للتتبع.</small></article></div>
  {error&&<p className="order-error" role="alert">{error}</p>}{notice&&<p className="coupon-success" role="status">{notice}</p>}{busy&&<p className="reseller-loading"><RefreshCw size={15}/> جاري تحديث البيانات...</p>}
  {isAdmin?<>
   <div className="service-admin-list"><h3>طلبات اعتماد الموزعين</h3>{apps.length===0?<p>لا توجد طلبات.</p>:apps.map(a=><article className="service-admin-row" key={a.id}><div><b>{a.display_name}</b><small>{a.contact_phone||'—'} · {a.website_url||'—'}</small><small>الحالة: {labels[a.status]||a.status}</small></div><div className="admin-order-actions">{a.status!=='approved'&&<button className="status-action" disabled={busy} onClick={()=>review(a.id,'approved')}>اعتماد</button>}{a.status!=='rejected'&&<button className="status-action danger" disabled={busy} onClick={()=>review(a.id,'rejected')}>رفض</button>}{a.status==='approved'&&<button className="status-action danger" disabled={busy} onClick={()=>review(a.id,'suspended')}>إيقاف</button>}</div></article>)}</div>
   <div className="service-editor reseller-admin-tools"><h3><Wallet size={18}/> رصيد وأسعار الموزعين</h3><label>اختار الموزع المعتمد<select value={selected} onChange={e=>chooseReseller(e.target.value)}><option value="">اختيار موزع</option>{apps.filter(a=>a.status==='approved').map(a=><option key={a.id} value={a.id}>{a.display_name}</option>)}</select></label>
    {selected&&<><form className="reseller-credit-form" onSubmit={addCredit}><label>مبلغ الشحن بالجنيه<input type="number" min="0.01" step="0.01" value={credit} onChange={e=>setCredit(e.target.value)} placeholder="مثال: 500"/></label><label>وصف العملية<input value={creditNote} onChange={e=>setCreditNote(e.target.value)}/></label><button className="order-submit" disabled={busy}>إضافة الرصيد</button></form>
     <h4><SlidersHorizontal size={16}/> أسعار الموزع (لكل 1000 وحدة)</h4><input type="search" value={serviceSearch} onChange={e=>{setServiceSearch(e.target.value);setServicePage(0);}} placeholder="ابحث باسم الخدمة أو الباقة..." aria-label="البحث في خدمات الموزع"/><div className="reseller-price-list">{services.map(s=><article key={s.id}><div><b>{s.name}</b><small>{s.package_name} · أقل {s.provider_min||1} / أقصى {s.provider_max||'—'}</small></div><input aria-label={'سعر الموزع '+s.name} type="number" min="0.01" step="0.01" value={prices[s.id]||''} placeholder="سعر جنيه" onChange={e=>setPrices(p=>({...p,[s.id]:e.target.value}))}/><button className="status-action" disabled={busy} onClick={()=>savePrice(s.id)}>حفظ</button></article>)}</div><div className="reseller-pagination"><small>عرض {serviceTotal===0?0:servicePage*SERVICE_PAGE_SIZE+1}–{Math.min((servicePage+1)*SERVICE_PAGE_SIZE,serviceTotal)} من {serviceTotal} خدمة</small><div><button type="button" className="status-action" disabled={busy||servicePage===0} onClick={()=>setServicePage(p=>Math.max(0,p-1))}>السابق</button><button type="button" className="status-action" disabled={busy||(servicePage+1)*SERVICE_PAGE_SIZE>=serviceTotal} onClick={()=>setServicePage(p=>p+1)}>التالي</button></div></div>
    </>}
   </div>
  </>:profile?<>
   <div className="reseller-status-card"><span>حالة حسابك</span><strong>{labels[profile.status]||profile.status}</strong><small>{profile.status==='pending'?'طلبك قيد المراجعة.':profile.status==='approved'?'حسابك معتمد ويمكنك استخدام واجهة API.':'تواصل مع الإدارة لمعرفة التفاصيل.'}</small></div>
   {profile.status==='approved'&&<>
    <div className="reseller-balance-card"><small>رصيد الموزع المتاح</small><strong>{balance.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</strong><span>رصيدك يُخصم تلقائيًا عند إنشاء الطلبات من API</span></div>
    <div className="service-admin-list"><div className="reseller-section-head"><div><h3>مفاتيح API</h3><p>احتفظ بالمفتاح على خادمك فقط ولا ترسله للعميل النهائي.</p></div><button className="order-submit reseller-create-key" disabled={busy} onClick={createKey}>إنشاء مفتاح</button></div>
     {secret&&<div className="reseller-secret"><small>انسخ المفتاح الآن — لن يظهر مرة أخرى</small><code dir="ltr">{secret}</code><button className="status-action" onClick={()=>navigator.clipboard.writeText(secret)}><Copy size={15}/> نسخ المفتاح</button></div>}
     {keys.length===0?<p>لم تنشئ مفاتيح بعد.</p>:keys.map(k=><article className="service-admin-row" key={k.id}><div><b>{k.label}</b><small dir="ltr">{k.key_prefix}••••••••</small><small>{k.last_used_at?'آخر استخدام: '+new Date(k.last_used_at).toLocaleString('ar-EG'):'لم يُستخدم بعد'}</small></div><button className="status-action danger" onClick={()=>revoke(k.id)} disabled={busy}><Ban size={14}/> إلغاء</button></article>)}
    </div>
    <div className="service-admin-list"><h3>حركة الرصيد</h3>{transactions.length===0?<p>لا توجد حركات حتى الآن.</p>:transactions.map(t=><article className="service-admin-row" key={t.id}><div><b>{t.description||t.transaction_type}</b><small>{new Date(t.created_at).toLocaleString('ar-EG')}</small></div><strong>{Number(t.amount).toFixed(2)} جنيه</strong></article>)}</div>
    <div className="service-admin-list"><h3>توثيق API</h3><p dir="ltr" className="reseller-api-url">{API_URL}</p><button className="status-action" onClick={()=>navigator.clipboard.writeText(API_URL)}><Copy size={14}/> نسخ رابط API</button><a href="https://github.com/hamadak53-hub/HAMO-STORE-WEP/blob/feature/multi-provider/docs/RESELLER_API.md" target="_blank" rel="noreferrer">فتح دليل الربط والأوامر</a><p className="reseller-note">لا تضع مفتاح API في كود واجهة الموقع. استخدمه من الخادم الخلفي فقط.</p></div>
   </>}
  </>:<form className="service-editor reseller-apply-form" onSubmit={apply}><h3>طلب الانضمام كموزع</h3><p>أرسل بيانات نشاطك لمراجعة الإدارة.</p><label>اسم النشاط<input required minLength="2" maxLength="120" value={form.display_name} onChange={e=>setForm({...form,display_name:e.target.value})}/></label><label>رابط الموقع (اختياري)<input type="url" dir="ltr" value={form.website_url} onChange={e=>setForm({...form,website_url:e.target.value})} placeholder="https://example.com"/></label><label>رقم التواصل<input value={form.contact_phone} onChange={e=>setForm({...form,contact_phone:e.target.value})}/></label><button className="order-submit" disabled={busy}>إرسال طلب الاعتماد</button></form>}
  <div className="service-admin-list"><h3>نطاق API الحالي</h3><ol className="reseller-api-steps"><li>عرض الخدمات التي اعتمدت الإدارة أسعارها لهذا الموزع.</li><li>عرض الرصيد وحركات الحساب.</li><li>إنشاء طلب آلي لخدمات DrD3M من نوع Default فقط.</li><li>تتبع الطلب باستخدام رقم الطلب.</li></ol><p className="reseller-note">الخدمات الأخرى وأنواع التنفيذ المخصصة تظل غير متاحة عبر API حتى إضافة واختبار موصلاتها.</p></div>
 </section>;
}