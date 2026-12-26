import React from 'react';

function getAdminOrderStatus(item){
  const raw=String(item?.provider==='smmfedex'?(item?.provider_status||item?.status):(item?.status||'pending')).trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\\s+/g,' ');
  const labels={pending:'قيد الانتظار',awaiting:'قيد الانتظار',queued:'قيد الانتظار','in queue':'قيد الانتظار',processing:'جاري التنفيذ','in progress':'جاري التنفيذ',inprogress:'جاري التنفيذ',running:'جاري التنفيذ',completed:'مكتمل',complete:'مكتمل',success:'مكتمل',finished:'مكتمل',partial:'مكتمل جزئيًا','partially completed':'مكتمل جزئيًا',cancelled:'ملغي',canceled:'ملغي',cancel:'ملغي',rejected:'مرفوض',failed:'فشل التنفيذ',failure:'فشل التنفيذ',error:'فشل التنفيذ','pending payment review':'قيد مراجعة الدفع'};
  return labels[raw]||raw;
}


function SmmFedexPanel({data,loading,error,onRefresh,onImportMissingSocial,onImportCatalogService,usdRate,marginPercent,onSaveMargin,onReprice}){
  const [margin,setMargin]=React.useState(String(marginPercent??'10'));
  const [catalogQuery,setCatalogQuery]=React.useState('');
  const [catalogCategory,setCatalogCategory]=React.useState('all');
  const [categoryOverrides,setCategoryOverrides]=React.useState({});
  React.useEffect(()=>setMargin(String(marginPercent??'10')),[marginPercent]);
  const missingSocial=data?.comparison?.missingSocial||[];
  const categoryOptions=[['tiktok','TikTok'],['instagram','Instagram'],['facebook','Facebook'],['youtube','YouTube'],['telegram','Telegram'],['x','X / Twitter'],['snapchat','Snapchat'],['linkedin','LinkedIn'],['kwai','Kwai'],['kick','Kick'],['google-reviews','تقييمات Google'],['whatsapp','WhatsApp'],['discord','Discord'],['gaming','الألعاب'],['subscriptions','الاشتراكات']];
  const classify=item=>{
    const raw=[item?.name,item?.category,item?.platform,item?.type,item?.description,item?.service_type].filter(Boolean).join(' ').toLowerCase().replace(/[أإآ]/g,'ا');
    if(/canva|chatgpt|openai|spotify|netflix|youtube\\s?premium|youtube premium|microsoft 365|office 365|google one|shahid|osn|disney|crunchyroll|subscription|اشتراك|اشتراكات|بريميوم|premium/.test(raw))return 'subscriptions';
    if(/kick\\.com|\\bkick\\b|كيك/.test(raw))return 'kick';
    
    if(/pubg|ببجي|free fire|فري فاير|cod mobile|call of duty|gaming|game top.?up|uc\b|يوسي|شحن العاب/.test(raw))return 'gaming';
    if(/google.{0,12}(reviews?|ratings?)|تقييمات? جوجل|خرائط جوجل/.test(raw))return 'google-reviews';
    if(/linkedin|لينكد.{0,2}ن/.test(raw))return 'linkedin';
    if(/kwai|كواي/.test(raw))return 'kwai';
    if(/tiktok|تيك.?توك/.test(raw))return 'tiktok';
    if(/instagram|insta|انستجرام|انستغرام/.test(raw))return 'instagram';
    if(/facebook|فيسبوك/.test(raw))return 'facebook';
    if(/youtube|يوتيوب/.test(raw))return 'youtube';
    if(/telegram|تيليجرام|تلجرام/.test(raw))return 'telegram';
    if(/twitter|\bx\b|تويتر/.test(raw))return 'x';
    if(/snapchat|سناب/.test(raw))return 'snapchat';
    if(/whatsapp|واتساب/.test(raw))return 'whatsapp';
    if(/discord|ديسكورد/.test(raw))return 'discord';
    return 'instagram';
  };
  const source=data?.allServices||[];
  const storedIds=new Set((data?.comparison?.storedIds||[]).map(String));
  const filtered=source.filter(item=>{
    const id=String(item.id??item.service??item.service_id??item.serviceId??item.ID??'').trim();
    const category=categoryOverrides[id]||classify(item);
    const query=catalogQuery.trim().toLowerCase();
    const matchesCategory=catalogCategory==='all'||category===catalogCategory;
    const matchesQuery=!query||[item.name,item.category,item.platform,item.type,item.description,id].some(value=>String(value??'').toLowerCase().includes(query));
    return matchesCategory&&matchesQuery;
  });
  const fmt=value=>value==null||value===''?'—':String(value);
  return <section className="service-admin"><div className="service-editor">
    <div className="admin-order-top"><div><h3>كتالوج المورد الكامل</h3><p>استعرض كل خدمات واشتراكات المورد، وحدد بنفسك ما تريد إضافته والقسم المناسب له.</p></div><button className="order-submit" type="button" onClick={onRefresh} disabled={loading}>{loading?'جاري التحديث...':'تحديث الكتالوج'}</button></div>
    {error&&<p className="order-error">{error}</p>}
    {data&&<><div className="wallet-balance"><span>الرصيد الحالي لدى SMMFedex</span><strong>{data.balance?.balance!=null?Number(data.balance.balance).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:5})+' '+(data.balance.currency||'USD'):'تعذر قراءة الرصيد'}</strong><small>{data.checkedAt?'آخر تحديث: '+new Date(data.checkedAt).toLocaleString('ar-EG'):'لم يتم تسجيل وقت التحديث'}</small></div>
    <div className="admin-order-summary"><article><strong>{source.length.toLocaleString('en-US')}</strong><span>كل خدمات المورد</span></article><article><strong>{data.comparison?.matched??'—'}</strong><span>مضافة للمتجر</span></article><article><strong>{source.length-(data.comparison?.matched||0)}</strong><span>غير مضافة</span></article><article><strong>{missingSocial.length}</strong><span>خدمات سوشيال ناقصة</span></article></div>
    <div className="service-editor" style={{marginTop:16}}><h4>استعراض واختيار الخدمات</h4><p>ابحث عن Canva Pro في كتالوج المورد؛ خدمات الاشتراكات التي تضيفها تُنشر مباشرة في قسم الاشتراكات بسعر المورد بعد تحويله للجنيه وإضافة هامش الربح.</p>
      <label>هامش ربح الخدمات والاشتراكات (%)<input type="number" min="0" max="500" step="0.1" value={margin} onChange={e=>setMargin(e.target.value)}/></label><div className="admin-order-actions"><button type="button" className="status-action" disabled={loading} onClick={()=>onSaveMargin?.(Number(margin)||0)}>حفظ هامش الخدمات</button><button type="button" className="status-action" disabled={loading} onClick={onReprice}>إعادة تسعير الخدمات المنشورة</button></div>
      <p>سعر التحويل المستخدم: {Number(usdRate||55.25).toFixed(2)} جنيه لكل دولار. هذا الهامش مستقل عن هامش ربح العملات.</p>
      <input aria-label="بحث في كتالوج المورد" type="search" placeholder="ابحث باسم الخدمة أو رقمها..." value={catalogQuery} onChange={e=>setCatalogQuery(e.target.value)}/>
      <div className="provider-category-filters"><button type="button" className={catalogCategory==='all'?'active':''} onClick={()=>setCatalogCategory('all')}>الكل ({source.length})</button>{categoryOptions.map(([key,label])=><button type="button" className={catalogCategory===key?'active':''} key={key} onClick={()=>setCatalogCategory(key)}>{label} ({source.filter(item=>(categoryOverrides[String(item.id??item.service??item.service_id??item.serviceId??item.ID??'').trim()]||classify(item))===key).length})</button>)}</div>
      <small>النتائج: {filtered.length.toLocaleString('en-US')} من {source.length.toLocaleString('en-US')}</small>
      <div className="service-admin-list">{filtered.slice(0,200).map((item,index)=>{
        const id=String(item.id??item.service??item.service_id??item.serviceId??item.ID??'').trim();
        const chosenCategory=categoryOverrides[id]||classify(item);
        const imported=storedIds.has(id);
        const rate=item.rate??item.price??item.cost??item.amount??item.price_per_1000??item.rate_per_1000;
        return <article className="service-admin-row" key={id||index}><div><b>{item.name||'خدمة بدون اسم'}</b><small>رقم الخدمة: {id||'—'} · النوع: {fmt(item.type||item.category)}</small><small>سعر المورد: {fmt(rate)} · الحدود: {fmt(item.min??item.minimum)} إلى {fmt(item.max??item.maximum)}</small><label>القسم داخل HAMO STORE<select value={chosenCategory} disabled={imported} onChange={e=>setCategoryOverrides(current=>({...current,[id]:e.target.value}))}>{categoryOptions.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div><div><button type="button" className="status-action" disabled={loading||imported||!id||!Number.isFinite(Number(rate))||Number(rate)<=0} onClick={()=>onImportCatalogService(item,chosenCategory,Number(margin)||0)}>{imported?'مضافة بالفعل':chosenCategory==='subscriptions'?'نشر الاشتراك':'إضافة كمسودة'}</button></div></article>;
      })}{filtered.length===0&&<p>لا توجد خدمات مطابقة لهذا القسم أو البحث.</p>}{filtered.length>200&&<p>يتم عرض أول 200 نتيجة. استخدم البحث لتضييق النتائج.</p>}</div>
    </div></>}
  </div></section>;
}

function StaffManagementPanel({members,loading,error,message,email,role,saving,onEmailChange,onRoleChange,onLoad,onSave,onRemove}){
 const roleNames={manager:'مدير',deputy_manager:'نائب مدير',moderator:'مشرف'};
 return <section className="service-admin"><div className="service-editor">
  <div className="admin-order-top"><div><h3>إدارة المديرين والمشرفين</h3><p>أضف حسابًا مسجلًا بالفعل باستخدام بريده الإلكتروني وحدد دوره داخل المتجر.</p></div><button type="button" className="secondary" onClick={onLoad} disabled={loading}>{loading?'جاري التحديث...':'تحديث القائمة'}</button></div>
  <form className="service-editor" onSubmit={onSave} style={{marginTop:14}}>
   <h4>إضافة أو تعديل صلاحية حساب</h4>
   <label>البريد الإلكتروني للحساب<input required type="email" dir="ltr" value={email} onChange={e=>onEmailChange(e.target.value)} placeholder="name@gmail.com"/></label>
   <label>نوع الصلاحية<select value={role} onChange={e=>onRoleChange(e.target.value)}><option value="deputy_manager">نائب مدير — كامل صلاحيات الإدارة</option><option value="moderator">مشرف</option><option value="manager">مدير</option></select></label>
   <button className="order-submit" disabled={saving}>{saving?'جاري الحفظ...':'حفظ الصلاحية'}</button>
  </form>
  {error&&<p className="order-error" role="alert">{error}</p>}{message&&<p className="coupon-success" role="status">{message}</p>}
  <div className="service-admin-list"><h3>فريق الإدارة ({members.length})</h3>{loading&&members.length===0?<p>جاري تحميل القائمة...</p>:members.length===0?<p>لا يوجد مديرون أو مشرفون.</p>:members.map(member=><article className="service-admin-row" key={member.user_id}><div><b>{roleNames[member.role]||member.role}</b><strong dir="ltr">{member.email||member.user_id}</strong><small>تاريخ الإضافة: {member.created_at?new Date(member.created_at).toLocaleDateString('ar-EG'):'—'}</small></div><div><button type="button" className="status-action danger" disabled={member.role==='manager'||member.user_id==='6d17f203-1159-4a5c-bfb0-a2b057b7fac8'||saving} onClick={()=>onRemove(member.user_id)}>إزالة الصلاحية</button></div></article>)}</div>
  <p className="service-hint">المدير الأساسي وحده يستطيع إدارة هذا القسم. لا يمكن إزالة حساب المالك الأساسي.</p>
 </div></section>;
}


function CategoryManager({categories,services,onSave,onDelete,onMove}){
 const [name,setName]=React.useState(''),[platform,setPlatform]=React.useState('social'),[editing,setEditing]=React.useState(null),[busy,setBusy]=React.useState(false),[message,setMessage]=React.useState('');
 const save=async e=>{e.preventDefault();setBusy(true);const old=categories.find(c=>c.id===editing);const r=await onSave({id:editing||('provider:'+Date.now()),name:name.trim(),platform,sort_order:old?.sort_order??(Math.max(0,...categories.map(c=>Number(c.sort_order)||0))+10),is_virtual:false,active:true});setBusy(false);setMessage(r?.error?'تعذر الحفظ: '+r.error.message:'تم الحفظ');if(!r?.error){setName('');setEditing(null);}};
 const remove=async c=>{if(!window.confirm(c.is_virtual?'إخفاء قسم العروض؟':'حذف القسم وفك ارتباط خدماته فقط؟ لن يتم حذف الخدمات أو الطلبات.'))return;setBusy(true);const r=await onDelete(c);setBusy(false);setMessage(r?.error?'تعذر التنفيذ: '+r.error.message:'تم التنفيذ دون حذف الخدمات أو الطلبات');};
 const reorder=async(c,d)=>{const list=[...categories].sort((x,y)=>x.sort_order-y.sort_order),i=list.findIndex(x=>x.id===c.id),o=list[i+d];if(!o)return;setBusy(true);await onSave({...c,sort_order:o.sort_order});await onSave({...o,sort_order:c.sort_order});setBusy(false);};
 return <section className="service-admin"><div className="service-editor"><h3>إضافة / تعديل قسم</h3><form onSubmit={save}><label>اسم القسم<input required value={name} onChange={e=>setName(e.target.value)} placeholder="اسم القسم"/></label><label>المنصة<select value={platform} onChange={e=>setPlatform(e.target.value)}><option value="social">كل المنصات</option><option value="tiktok">TikTok</option><option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="youtube">YouTube</option><option value="telegram">Telegram</option><option value="kick">Kick</option></select></label><button className="order-submit" disabled={busy}>{editing?'حفظ التعديل':'إضافة القسم'}</button>{editing&&<button type="button" onClick={()=>{setEditing(null);setName('');}}>إلغاء</button>}</form>{message&&<p>{message}</p>}</div><div className="service-admin-list"><h3>الأقسام ({categories.length})</h3>{[...categories].sort((x,y)=>x.sort_order-y.sort_order).map((c,i)=><article className="service-admin-row" key={c.id}><div><b>{c.name}</b><small>{c.is_virtual?'افتراضي':c.platform} · {c.active?'ظاهر':'مخفي'}</small></div><div><button className="status-action" disabled={busy||i===0} onClick={()=>reorder(c,-1)}>↑</button><button className="status-action" disabled={busy||i===categories.length-1} onClick={()=>reorder(c,1)}>↓</button><button className="status-action" onClick={()=>{setEditing(c.id);setName(c.name);setPlatform(c.platform||'social');}}>تعديل</button><button className="status-action danger" disabled={busy} onClick={()=>remove(c)}>{c.is_virtual?'إخفاء':'حذف'}</button></div></article>)}</div><div className="service-admin-list"><h3>نقل الخدمات</h3>{services.filter(s=>s.provider==='smmfedex').map(s=><article className="service-admin-row" key={s.id}><div><b>{s.name}</b><small>{s.provider_category||'بدون قسم'} · {s.active?'ظاهرة':'مخفية'}</small></div><select value={s.provider_category||''} disabled={busy} onChange={async e=>{setBusy(true);const r=await onMove(s,e.target.value);setBusy(false);setMessage(r?.error?'تعذر النقل: '+r.error.message:'تم نقل الخدمة');}}><option value="">بدون قسم</option>{categories.filter(c=>c.active&&!c.is_virtual).map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</select></article>)}</div></section>;
}

export default function AdminPanel({
  repriceSmmFedexServices,
  adminLoading,
  adminOrderQuery,
  adminOrders,
  adminTab,
  directOrderForm,
  directOrderSaving,
  directOrderMessage,
  createDirectSupplierOrder,
  servicesData,
  storeServiceCategories,
  saveStoreServiceCategory,
  deleteStoreServiceCategory,
  moveServiceToCategory,
  setDirectOrderForm,
  classifyProviderService,
  couponError,
  couponForm,
  couponSaving,
  coupons,
  createDryRunOrder,
  customerSearch,
  registeredCustomers,
  registeredCustomersLoading,
  registeredCustomersError,
  loadRegisteredCustomers,
  addCustomerWalletCredit,
  deductCustomerWalletBalance,
  deleteCoupon,
  deleteService,
  depositRequests,
  openDepositReceipt,
  drd3mBalance,
  drd3mBalanceError,
  drd3mBalanceLoading,
  drd3mMargin,
  drd3mMarginSaving,
  dryRunForm,
  dryRunMessage,
  dryRunOrder,
  editService,
  editingService,
  importSelectedProviderServices,
  loadDrD3mBalance,
  loadDrD3mOrderStatus,
  loadDrD3mServices,
  loadPricingSettings,
  loadPaymentSettings,
  savePaymentSettings,
  paymentSettings,
  setPaymentSettings,
  paymentSettingsSaving,
  paymentSettingsMessage,
  order,
  pricingLoading,
  pricingMessage,
  pricingSettings,
  providerCategory,
  providerError,
  providerImportMessage,
  providerImporting,
  providerLoading,
  providerPreflight,
  providerPreflightError,
  providerPreflightLoading,
  providerPreflightOrderId,
  providerQuery,
  providerSelected,
  providerServices,
  providerStatus,
  providerStatusError,
  providerStatusLoading,
  providerStatusOrderId,
  refreshBinancePricing,
  saveServiceMargin,
  refreshCoupons,
  reviewDeposit,
  runProviderPreflight,
  saveCoupon,
  saveDrD3mMargin,
  saveService,
  saveUsdRate,
  serviceForm,
  serviceSaving,
  smmFedexData,
  smmFedexLoading,
  smmFedexError,
  loadSmmFedexData,
  importAllSmmFedexServices,
  importMissingSmmFedexSocialServices,
  importSmmFedexCatalogService,
  setActiveView,
  setAdminOrderQuery,
  setAdminTab,
  setCouponForm,
  setCustomerSearch,
  setDrd3mMargin,
  setDryRunForm,
  setDryRunStatus,
  setEditingService,
  setOrderStatus,
  setPricingSettings,
  setProviderCategory,
  setProviderPreflightOrderId,
  setProviderQuery,
  setProviderSelected,
  setProviderStatusOrderId,
  setServiceForm,
  setUsdRateMessage,
  toggleCoupon,
  toggleService,
  usdRateMessage,
  usdRateSaving,
  visibleAdminCustomers,
  providerCategoryNames,
  isManager,staffMembers,staffLoading,staffError,staffMessage,staffEmail,staffRole,staffSaving,loadStaffMembers,saveStaffMember,removeStaffMember,setStaffEmail,setStaffRole
}) {
  const [directServiceSearch,setDirectServiceSearch]=React.useState('');
  const [walletCreditTarget,setWalletCreditTarget]=React.useState(null);
  const [walletCreditAmount,setWalletCreditAmount]=React.useState('50');
  const [walletCreditSaving,setWalletCreditSaving]=React.useState(false);
  const [walletCreditError,setWalletCreditError]=React.useState('');
  const [walletDeductTarget,setWalletDeductTarget]=React.useState(null);
  const [walletDeductAmount,setWalletDeductAmount]=React.useState('');
  const [walletDeductSaving,setWalletDeductSaving]=React.useState(false);
  const [walletDeductError,setWalletDeductError]=React.useState('');
  const directServices=servicesData.filter(item=>item.provider==='smmfedex'&&item.active&&item.provider_service_id);
  const filteredDirectServices=directServices.filter(item=>`${item.name||''} ${item.package_name||''} ${item.provider_service_id||''}`.toLowerCase().includes(directServiceSearch.trim().toLowerCase()));
  return (
    <section className="account-dashboard wrap"><div className="account-heading"><div><div className="eyebrow">لوحة تحكم HAMO STORE</div><h2>إدارة <em>المتجر</em></h2><p>إدارة الطلبات والعملاء والمدفوعات.</p></div><button className="secondary" onClick={()=>setActiveView('store')}>العودة للمتجر</button></div><div className="admin-order-summary admin-dashboard-overview"><article><strong>{registeredCustomersLoading?'…':registeredCustomers.length.toLocaleString('en-US')}</strong><span>إجمالي العملاء المسجلين</span></article><article><strong>{adminOrders.filter(x=>!['rejected','failed','cancelled','canceled'].includes(String(x.status||'').toLowerCase())).length.toLocaleString('en-US')}</strong><span>إجمالي الطلبات الفعلية</span></article><article><strong>{adminOrders.filter(x=>x.status==='completed').length.toLocaleString('en-US')}</strong><span>الطلبات المكتملة</span></article><article><button type="button" className="status-action" onClick={loadRegisteredCustomers} disabled={registeredCustomersLoading}>{registeredCustomersLoading?'جاري التحديث…':'تحديث عدد العملاء'}</button><span>تحديث البيانات</span></article></div><div className="admin-tabs"><button className={adminTab==='orders'?'active':''} onClick={()=>setAdminTab('orders')}>الطلبات</button><button className={adminTab==='customers'?'active':''} onClick={()=>setAdminTab('customers')}>العملاء</button><button className={adminTab==='smmfedex'?'active':''} onClick={()=>{setAdminTab('smmfedex');loadSmmFedexData();loadPricingSettings();}}>مورد API</button><button className={adminTab==='deposits'?'active':''} onClick={()=>setAdminTab('deposits')}>الإيداعات</button><button className={adminTab==='coupons'?'active':''} onClick={()=>{setAdminTab('coupons');refreshCoupons();}}>الكوبونات</button><button className={adminTab==='pricing'?'active':''} onClick={()=>{setAdminTab('pricing');loadPricingSettings();}}>هامش ربح العملات</button><button className={adminTab==='usd'?'active':''} onClick={()=>{setAdminTab('usd');loadPricingSettings();setUsdRateMessage('');}}>الدولار والدفع الدولي</button><button className={adminTab==='payments'?'active':''} onClick={()=>{setAdminTab('payments');loadPaymentSettings();}}>وسائل الدفع</button>{isManager&&<button className={adminTab==='staff'?'active':''} onClick={()=>{setAdminTab('staff');loadStaffMembers();}}>المديرون والمشرفون</button>}</div>{adminTab==='staff'&&isManager&&<StaffManagementPanel members={staffMembers} loading={staffLoading} error={staffError} message={staffMessage} email={staffEmail} role={staffRole} saving={staffSaving} onEmailChange={setStaffEmail} onRoleChange={setStaffRole} onLoad={loadStaffMembers} onSave={saveStaffMember} onRemove={removeStaffMember}/>}{adminTab==='smmfedex' && <SmmFedexPanel data={smmFedexData} loading={smmFedexLoading} error={smmFedexError} onRefresh={loadSmmFedexData} onImportMissingSocial={importMissingSmmFedexSocialServices} onImportCatalogService={importSmmFedexCatalogService} usdRate={pricingSettings.usd_egp_rate||pricingSettings.p2p_rate||55.25} marginPercent={pricingSettings.service_margin_percent} onSaveMargin={saveServiceMargin} onReprice={repriceSmmFedexServices}/>} {adminTab==='orders' && <><form className="service-editor" onSubmit={createDirectSupplierOrder} style={{marginBottom:18}}><h3>طلب مباشر سريع</h3><p>اختار الخدمة، حط الرابط والكمية، واضغط إرسال. العميل مش محتاج حساب.</p><label>ابحث عن الخدمة<input type="search" value={directServiceSearch} onChange={e=>setDirectServiceSearch(e.target.value)} placeholder="اكتب اسم الخدمة أو رقمها..."/></label><label>الخدمة<select required value={directOrderForm.serviceId} onChange={e=>setDirectOrderForm({...directOrderForm,serviceId:e.target.value})}><option value="">اختار الخدمة ({filteredDirectServices.length})</option>{filteredDirectServices.map(item=><option key={item.id} value={item.provider_service_id}>{item.name} · {item.package_name||item.provider_service_id} · #{item.provider_service_id}</option>)}</select></label><label>رابط العميل<input required type="url" dir="ltr" value={directOrderForm.link} onChange={e=>setDirectOrderForm({...directOrderForm,link:e.target.value})} placeholder="https://..."/></label><label>الكمية<input required type="number" min="1" step="1" value={directOrderForm.quantity} onChange={e=>setDirectOrderForm({...directOrderForm,quantity:e.target.value})}/></label><div className="direct-order-quick-quantities"><small>كمية سريعة:</small>{['100','500','1000','5000'].map(value=><button type="button" key={value} className={directOrderForm.quantity===value?'active':''} onClick={()=>setDirectOrderForm({...directOrderForm,quantity:value})}>{Number(value).toLocaleString('en-US')}</button>)}</div>{(()=>{const s=servicesData.find(item=>item.provider==='smmfedex'&&String(item.provider_service_id)===String(directOrderForm.serviceId));const rate=Number(s?.provider_rate);const qty=Number(directOrderForm.quantity);return s?<small>سعر المورد المسجل: {Number.isFinite(rate)&&rate>0?rate+' USD لكل 1000 · تكلفة تقديرية '+(rate*qty/1000).toFixed(5)+' USD':'غير متاح في الكتالوج'} · الحدود: {s.provider_min??1} إلى {s.provider_max??'—'}</small>:null;})()}{directOrderMessage&&<p className={directOrderMessage.startsWith('تم إرسال')?'coupon-success':'order-error'}>{directOrderMessage}</p>}<button className="order-submit" disabled={directOrderSaving||!directOrderForm.serviceId}>{directOrderSaving?'جاري التنفيذ...':'إنشاء وإرسال الطلب للمورد'}</button></form><div className="admin-order-summary"><article><strong>{adminOrders.filter(x=>!['rejected','failed','cancelled','canceled'].includes(String(x.status||'').toLowerCase())).length}</strong><span>كل الطلبات الحقيقية</span></article><article><strong>{adminOrders.filter(x=>x.status==='pending').length}</strong><span>قيد المراجعة</span></article><article><strong>{adminOrders.filter(x=>x.status==='processing').length}</strong><span>جاري التنفيذ</span></article><article><strong>{adminOrders.filter(x=>x.status==='completed').length}</strong><span>مكتملة</span></article></div><div className="admin-order-search"><input type="search" value={adminOrderQuery} onChange={e=>setAdminOrderQuery(e.target.value)} placeholder="ابحث برقم الطلب أو اسم العميل أو رقم الهاتف أو الخدمة..."/><span>{adminOrders.filter(item=>[item.order_number,item.id,item.customer_name,item.customer_phone,item.service,item.package_name,item.provider_service_id,item.service_code].some(value=>String(value||'').toLowerCase().includes(adminOrderQuery.trim().toLowerCase()))).length} نتيجة</span></div><div className="admin-order-list">{adminLoading?<p>جاري تحميل الطلبات...</p>:adminOrders.length===0?<p>لا توجد طلبات حتى الآن.</p>:adminOrders.filter(item=>[item.order_number,item.id,item.customer_name,item.customer_phone,item.service,item.package_name,item.provider_service_id,item.service_code].some(value=>String(value||'').toLowerCase().includes(adminOrderQuery.trim().toLowerCase()))).map(item=><article className="admin-order" key={item.id}><div className="admin-order-top"><b>{item.service} · {item.package_name}</b><strong>{item.provider==='smmfedex'?(()=>{const svc=servicesData.find(row=>row.provider==='smmfedex'&&String(row.provider_service_id)===String(item.provider_service_id));const actual=Number(item.provider_charge);const estimate=Number(svc?.provider_rate)*Number(item.quantity||0)/1000;const cost=Number.isFinite(actual)&&actual>0?actual:Number.isFinite(estimate)&&estimate>0?estimate:null;const currency=String(item.provider_currency||'USD').toUpperCase();const usdRate=Number(pricingSettings?.usd_egp_rate)||55.25;const costEgp=currency==='USD'?cost*usdRate:currency==='EGP'?cost:null;return cost===null?'تكلفة المورد غير متاحة':costEgp===null?cost.toFixed(5)+' '+currency+' (تكلفة المورد)':costEgp.toFixed(2)+' جنيه (تكلفة المورد'+(Number.isFinite(actual)&&actual>0?' الفعلية':' التقديرية')+')';})():item.price_label}</strong></div><small>رقم HAMO: {item.order_number??item.id}</small><small>العميل: {item.customer_name} · {item.customer_phone}</small><small>البيانات: {item.account_identifier}</small><small>الكمية المطلوبة: {Number(item.quantity||1).toLocaleString('en-US')}</small>{item.provider && <small>المورد: {item.provider} · خدمة المورد: {item.provider_service_id||'—'} · حالة الربط: {item.automation_status||'manual'}{item.provider_order_id && ' · رقم طلب المورد: '+item.provider_order_id}</small>}{item.notes && <small>ملاحظات: {item.notes}</small>}<div className="admin-order-actions"><span className="status-pill">{getAdminOrderStatus(item)}</span>{[['pending','قيد المراجعة'],['processing','جاري التنفيذ'],['completed','مكتمل'],['rejected','مرفوض']].map(([value,label])=><button key={value} className="status-action" onClick={()=>setOrderStatus(item.id,value)}>{label}</button>)}</div></article>)}</div></>}{adminTab==='customers' && <section className="admin-customers">
<div className="admin-order-summary admin-customer-overview"><article><strong>{registeredCustomers.length}</strong><span>إجمالي العملاء المسجلين</span></article><article><strong>{visibleAdminCustomers.length}</strong><span>العملاء النشطون (لديهم طلبات)</span></article><article><strong>{visibleAdminCustomers.reduce((total,customer)=>total+(customer.orders?.length||0),0)}</strong><span>إجمالي طلبات العملاء النشطين</span></article></div>
<h3>الحسابات المسجلة</h3><p>كل من أنشأ حسابًا في HAMO STORE، حتى بدون طلبات.</p><div className="admin-customer-toolbar"><input type="search" value={customerSearch} onChange={e=>setCustomerSearch(e.target.value)} placeholder="ابحث بالاسم أو البريد أو الهاتف..."/><span>{registeredCustomers.length} حساب</span><button type="button" className="status-action" onClick={loadRegisteredCustomers} disabled={registeredCustomersLoading}>{registeredCustomersLoading?'جاري التحديث...':'تحديث القائمة'}</button></div>
{registeredCustomersError&&<p className="order-error">{registeredCustomersError}</p>}
{registeredCustomersLoading?<p>جاري تحميل الحسابات المسجلة...</p>:registeredCustomers.length===0?<p>لا توجد حسابات مسجلة حتى الآن.</p>:registeredCustomers.filter(customer=>[customer.full_name,customer.email,customer.phone,customer.user_id].some(value=>String(value||'').toLowerCase().includes(customerSearch.trim().toLowerCase()))).map(customer=><article className="admin-customer-card" key={customer.user_id}><div className="admin-customer-head"><div><b>{customer.full_name||'عميل بدون اسم'}</b><small>{customer.email||'لا يوجد بريد إلكتروني'}</small><small>{customer.phone||'رقم الهاتف غير مضاف'}</small><small className="admin-customer-id">معرّف الحساب: {customer.user_id}</small></div><strong>مسجل</strong></div><div className="admin-customer-metrics"><span>تاريخ التسجيل: {customer.created_at?new Date(customer.created_at).toLocaleString('ar-EG'):'—'}</span><span>الحالة: حساب مسجل</span><span>الرصيد الحالي: <b>{Number(customer.wallet_balance||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</b></span><span>إجمالي ما صرفه: <b>{Number(customer.total_spent||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</b></span><span>عمليات الشراء المكتملة: <b>{Number(customer.completed_orders||0).toLocaleString('en-US')}</b></span><span>آخر عملية شراء: <b>{customer.last_purchase_at?new Date(customer.last_purchase_at).toLocaleString('ar-EG'):'لا توجد مشتريات مكتملة'}</b></span></div><div className="admin-order-actions"><button type="button" className="status-action" onClick={()=>{setWalletCreditTarget(walletCreditTarget===customer.user_id?null:customer.user_id);setWalletCreditAmount('50');setWalletCreditError('');}}>إضافة رصيد</button><button type="button" className="status-action danger" onClick={()=>{setWalletDeductTarget(walletDeductTarget===customer.user_id?null:customer.user_id);setWalletDeductAmount('');setWalletDeductError('');}}>خصم رصيد</button></div>{walletCreditTarget===customer.user_id&&<form className="service-editor" onSubmit={async e=>{e.preventDefault();const amount=Number(walletCreditAmount);if(!Number.isFinite(amount)||amount<=0){setWalletCreditError('اكتب مبلغًا صحيحًا أكبر من صفر.');return;}setWalletCreditSaving(true);setWalletCreditError('');try{const result=await addCustomerWalletCredit(customer.user_id,amount);if(result?.error){setWalletCreditError(result.error);return;}setWalletCreditTarget(null);setWalletCreditAmount('50');}catch(error){setWalletCreditError(error?.message||'تعذر إتمام العملية. حدّث الصفحة وتحقق من الرصيد قبل إعادة المحاولة.');}finally{setWalletCreditSaving(false);}}}><label>المبلغ المراد إضافته بالجنيه<input type="number" min="0.01" max="1000000" step="0.01" required value={walletCreditAmount} onChange={e=>setWalletCreditAmount(e.target.value)}/></label>{walletCreditError&&<p className="order-error" role="alert">{walletCreditError}</p>}<button className="order-submit" disabled={walletCreditSaving}>{walletCreditSaving?'جاري إضافة الرصيد...':'تأكيد إضافة الرصيد'}</button></form>}{walletDeductTarget===customer.user_id&&<form className="service-editor" onSubmit={async e=>{e.preventDefault();const amount=Number(walletDeductAmount);const balance=Number(customer.wallet_balance||0);if(!Number.isFinite(amount)||amount<=0){setWalletDeductError('اكتب مبلغًا صحيحًا أكبر من صفر.');return;}if(amount>balance){setWalletDeductError('المبلغ أكبر من رصيد العميل المتاح.');return;}if(!window.confirm('تأكيد خصم '+amount.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' جنيه من رصيد العميل؟'))return;setWalletDeductSaving(true);setWalletDeductError('');try{const result=await deductCustomerWalletBalance(customer.user_id,amount);if(result?.error){setWalletDeductError(result.error);return;}setWalletDeductTarget(null);setWalletDeductAmount('');}catch(error){setWalletDeductError(error?.message||'تعذر إتمام عملية الخصم. حدّث القائمة وتحقق من الرصيد قبل إعادة المحاولة.');}finally{setWalletDeductSaving(false);}}}><label>المبلغ المراد خصمه بالجنيه<input type="number" min="0.01" max={Number(customer.wallet_balance||0)} step="0.01" required value={walletDeductAmount} onChange={e=>setWalletDeductAmount(e.target.value)}/></label><small>الرصيد المتاح: {Number(customer.wallet_balance||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</small>{walletDeductError&&<p className="order-error" role="alert">{walletDeductError}</p>}<button className="order-submit" disabled={walletDeductSaving||Number(walletDeductAmount)<=0||Number(walletDeductAmount)>Number(customer.wallet_balance||0)}>{walletDeductSaving?'جاري خصم الرصيد...':'تأكيد خصم الرصيد'}</button></form>}</article>)}
<div className="admin-customer-toolbar" style={{marginTop:22}}><div><b>العملاء أصحاب الطلبات</b><small>سجل الطلبات والمشتريات لكل عميل</small></div><span>{visibleAdminCustomers.length} عميل</span></div>

{adminLoading?<p>جاري تحميل بيانات العملاء...</p>:visibleAdminCustomers.length===0?<p>لا توجد بيانات عملاء مطابقة للبحث.</p>:visibleAdminCustomers.map(customer=><article className="admin-customer-card" key={customer.key}><div className="admin-customer-head"><div><b>{customer.name}</b><small>{customer.phone}</small>{customer.user_id&&<small className="admin-customer-id">معرّف الحساب: {customer.user_id}</small>}</div><strong>{customer.orders.length} طلب</strong></div><div className="admin-customer-metrics"><span>مكتمل: {customer.orders.filter(x=>x.status==='completed').length}</span><span>قيد المراجعة: {customer.orders.filter(x=>x.status==='pending').length}</span><span>جاري التنفيذ: {customer.orders.filter(x=>x.status==='processing').length}</span></div><div className="admin-customer-history">{customer.orders.slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(order=><div key={order.id}><span>{order.service} · {order.package_name}<small>#{order.id} · {new Date(order.created_at).toLocaleDateString('ar-EG')}</small></span><span className="admin-customer-order-right"><b>{order.price_label}</b><small>{order.status==='pending'?'قيد المراجعة':order.status==='processing'?'جاري التنفيذ':order.status==='completed'?'مكتمل':order.status==='rejected'?'مرفوض':order.status}</small></span></div>)}</div></article>)}
</section>}{adminTab==='deposits' && <div className="admin-order-list">{depositRequests.length===0?<p>لا توجد طلبات إيداع.</p>:depositRequests.map(dep=><article className="admin-order" key={dep.id}><div className="admin-order-top"><b>{dep.amount} جنيه · {dep.payment_method}</b><strong>{dep.status==='pending'?'قيد المراجعة':dep.status==='approved'?'تم الاعتماد':'مرفوض'}</strong></div><small>صاحب الحساب: {dep.customer_name||'اسم غير متاح'}</small><small>البريد المسجل: {dep.customer_email||'غير متاح'}</small><small>معرّف الحساب: {dep.user_id}</small><small>اسم المحوّل: {dep.sender_name||'غير محدد'}</small><small>ملاحظات: {dep.customer_note||'لا يوجد'}</small>{dep.receipt_path?<button type="button" className="status-action" onClick={()=>openDepositReceipt(dep.receipt_path)}>عرض إيصال التحويل</button>:<small>لا يوجد إيصال مرفق</small>}{dep.status==='pending'&&<div className="admin-order-actions"><button className="status-action" onClick={()=>reviewDeposit(dep.id,true)}>تأكيد وإضافة الرصيد</button><button className="status-action danger" onClick={()=>reviewDeposit(dep.id,false)}>رفض</button></div>}</article>)}</div>}{adminTab==='coupons' && <div className="service-admin"><form className="service-editor" onSubmit={saveCoupon}><h3>إنشاء كوبون خصم</h3>{couponError&&<p className="order-error">{couponError}</p>}<label>كود الكوبون<input required minLength="3" maxLength="32" pattern="[A-Za-z0-9_-]+" value={couponForm.code} onChange={e=>setCouponForm({...couponForm,code:e.target.value.toUpperCase()})} placeholder="HAMO10"/></label><label>نوع الخصم<select value={couponForm.discount_type} onChange={e=>setCouponForm({...couponForm,discount_type:e.target.value})}><option value="percent">نسبة مئوية %</option><option value="fixed">مبلغ ثابت بالجنيه</option></select></label><label>قيمة الخصم<input required type="number" min="0.01" max={couponForm.discount_type==='percent'?100:undefined} step="0.01" value={couponForm.discount_value} onChange={e=>setCouponForm({...couponForm,discount_value:e.target.value})}/></label><label>الحد الأدنى للطلب بالجنيه<input type="number" min="0" step="0.01" value={couponForm.min_order} onChange={e=>setCouponForm({...couponForm,min_order:e.target.value})}/></label><label>عدد مرات الاستخدام (اتركه فارغاً بلا حد)<input type="number" min="1" step="1" value={couponForm.max_uses} onChange={e=>setCouponForm({...couponForm,max_uses:e.target.value})}/></label><label>تاريخ الانتهاء (اختياري)<input type="datetime-local" value={couponForm.expires_at} onChange={e=>setCouponForm({...couponForm,expires_at:e.target.value})}/></label><button className="order-submit" disabled={couponSaving}>{couponSaving?'جاري الحفظ...':'إنشاء الكوبون'}</button></form><div className="service-admin-list"><h3>الكوبونات ({coupons.length})</h3>{coupons.length===0?<p>لا توجد كوبونات بعد.</p>:coupons.map(item=><article className="service-admin-row" key={item.id}><div><b>{item.code} · {item.discount_type==='percent'?item.discount_value+'%':item.discount_value+' جنيه'}</b><small>الحد الأدنى: {item.min_order} جنيه · الاستخدام: {item.uses_count}{item.max_uses?' / '+item.max_uses:''}</small><small>{item.expires_at?'ينتهي '+new Date(item.expires_at).toLocaleString('ar-EG'):'بدون تاريخ انتهاء'} · {item.active?'مفعّل':'متوقف'}</small></div><div><button className="status-action" onClick={()=>toggleCoupon(item)}>{item.active?'إيقاف':'تفعيل'}</button><button className="status-action danger" onClick={()=>deleteCoupon(item)}>حذف</button></div></article>)}</div></div>}{adminTab==='pricing' && <div className="service-admin"><div className="service-editor"><h3>هامش ربح العملات</h3><p>هذا الهامش مخصص لباقات شحن العملات التي تعتمد على تكلفة USDT وسعر Binance P2P. لا يؤثر على خدمات السوشيال أو الاشتراكات.</p><label>هامش ربح العملات (%)<input type="number" min="0" max="300" step="0.1" value={pricingSettings.margin_percent} onChange={e=>setPricingSettings({...pricingSettings,margin_percent:e.target.value})}/></label><label className="pricing-toggle"><input type="checkbox" checked={Boolean(pricingSettings.enabled)} onChange={e=>setPricingSettings({...pricingSettings,enabled:e.target.checked})}/> تفعيل تحديث أسعار الباقات المعلّمة تلقائياً</label><div className="wallet-balance"><span>آخر سعر USDT/EGP</span><strong>{pricingSettings.p2p_rate?Number(pricingSettings.p2p_rate).toFixed(3)+' جنيه':'لم يتم جلب السعر بعد'}</strong><small>{pricingSettings.rate_updated_at?'آخر تحديث: '+new Date(pricingSettings.rate_updated_at).toLocaleString('ar-EG'):'لا يوجد تحديث مسجل'}</small></div>{pricingSettings.last_error&&<p className="order-error">آخر خطأ: {pricingSettings.last_error}</p>}{pricingMessage&&<p className={pricingMessage.startsWith('تم')?'coupon-success':'order-error'}>{pricingMessage}</p>}<button type="button" className="order-submit" disabled={pricingLoading} onClick={refreshBinancePricing}>{pricingLoading?'جاري جلب السعر والحساب...':'تحديث سعر Binance الآن'}</button><small>لن تتغير أي باقة إلا إذا أدخلت تكلفة USDT وفعّلت التحديث التلقائي لها من تبويب الخدمات.</small></div><div className="service-admin-list"><h3>معادلة السعر</h3><p>تكلفة الباقة بالدولار الرقمي × سعر Binance P2P × (1 + هامش الربح ÷ 100)، مع التقريب لأعلى لأقرب جنيه.</p><p>لو تعذر جلب السعر أو ظهر تغير أكبر من 20%، يوقف التحديث وتظل الأسعار السابقة كما هي.</p></div></div>}{adminTab==='payments' && <div className="service-admin"><form className="service-editor" onSubmit={e=>{e.preventDefault();savePaymentSettings();}}><h3>بيانات استقبال التحويلات</h3><p>غيّر بيانات التحويل التي تظهر للعملاء في صفحة شحن الرصيد. الحفظ يحدّث العرض وأزرار النسخ مباشرةً.</p><label>رقم فودافون كاش<input type="tel" inputMode="tel" dir="ltr" maxLength="20" required value={paymentSettings.vodafone_cash_number||''} onChange={e=>setPaymentSettings({...paymentSettings,vodafone_cash_number:e.target.value})} placeholder="01XXXXXXXXX"/></label><label>عنوان / رقم InstaPay<input type="text" dir="ltr" maxLength="120" required value={paymentSettings.instapay_address||''} onChange={e=>setPaymentSettings({...paymentSettings,instapay_address:e.target.value})} placeholder="name@instapay أو رقم الهاتف"/></label><label>رابط الدفع المباشر في InstaPay<input type="url" dir="ltr" maxLength="500" value={paymentSettings.instapay_payment_url||''} onChange={e=>setPaymentSettings({...paymentSettings,instapay_payment_url:e.target.value})} placeholder="https://ipn.eg/..."/></label>{paymentSettingsMessage&&<p className={paymentSettingsMessage.startsWith('تم')?'coupon-success':'order-error'} role="status">{paymentSettingsMessage}</p>}<button className="order-submit" disabled={paymentSettingsSaving}>{paymentSettingsSaving?'جاري الحفظ...':'حفظ بيانات الدفع'}</button></form><div className="service-admin-list"><h3>ملاحظات</h3><p>لن يتم تغيير رقم واتساب أو أي وسيلة تواصل أخرى. هذه الإعدادات تخص استقبال Vodafone Cash وInstaPay فقط.</p></div></div>}{adminTab==='usd' && <div className="service-admin"><div className="service-editor"><h3>سعر الدولار وتسعير المتجر</h3><p>حدد سعر التحويل الذي يستخدمه الموقع لعرض قيمة تقريبية بالدولار بجانب الأسعار بالجنيه. هذا الإعداد لا يغيّر أسعار الخدمات أو أرصدة العملاء.</p><label>سعر 1 دولار بالجنيه المصري<input type="number" min="1" max="500" step="0.01" value={pricingSettings.usd_egp_rate??''} onChange={e=>setPricingSettings({...pricingSettings,usd_egp_rate:e.target.value})} placeholder="مثال: 55.25"/></label><div className="wallet-balance"><span>سعر التحويل الحالي</span><strong>{Number(pricingSettings.usd_egp_rate||0).toFixed(2)} EGP / USD</strong><small>مصدر السعر: تحكم يدوي من إدارة HAMO STORE</small></div>{usdRateMessage&&<p className={usdRateMessage.startsWith('تم')?'coupon-success':'order-error'}>{usdRateMessage}</p>}<button type="button" className="order-submit" disabled={usdRateSaving} onClick={saveUsdRate}>{usdRateSaving?'جاري الحفظ...':'حفظ سعر الدولار'}</button></div><div className="service-admin-list"><h3>وسائل الدفع</h3><p>فودافون كاش وInstaPay والتحويل البنكي تظل كما هي. الدفع الدولي بالبطاقات سيظهر بعد اعتماد حساب بوابة الدفع واستلام مفاتيح الربط، ولن نعرض وسيلة دفع غير مفعّلة للعملاء.</p><p>لن يتم خصم أي رصيد أو اعتماد أي إيداع تلقائيًا قبل تفعيل بوابة دفع آمنة والتحقق من إشعار الدفع من الخادم.</p></div></div>}
    </section>
  );
}
