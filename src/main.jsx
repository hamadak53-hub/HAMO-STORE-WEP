import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
const AdminPanel = lazy(() => import('./AdminPanel.jsx'));
const AdminPushNotifications = lazy(() => import('./components/AdminPushNotifications.jsx'));
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { ShoppingBag, Gamepad2, Users, Zap, ShieldCheck, ArrowLeft, Menu, Wallet, ClipboardList, Headset, Layers, ShoppingCart, UserRound, Bell, Ticket, Gem, Camera, Play, MessageCircle, BookOpen, WandSparkles, Handshake, Lightbulb, Moon, Globe, CircleDollarSign, LogOut, PlusCircle, KeyRound, ChevronDown } from 'lucide-react';
import './style.css';
import './futuristic.css';
import './platforms.css';
const AuthModal = lazy(() => import('./components/AuthModal'));
const SupportCenter = lazy(() => import('./components/SupportCenter'));
const ResellerCenter = lazy(() => import('./components/ResellerCenter'));
const LazyFallback = () => <div className="catalog-empty" role="status">جاري التحميل...</div>;
let isSupabaseConfigured = false;
let supabase = null;
const providerPlatforms = [
 {value:'pubg-recharge',label:'شحن ببجي',logo:'pubg'},
 {value:'coins-recharge',label:'شحن عملات',logo:'tiktok'},
 {value:'subscriptions',label:'الاشتراكات',logo:'layers'},
 {value:'tiktok',label:'TikTok',logo:'tiktok'},
 {value:'instagram',label:'Instagram',logo:'instagram'},
 {value:'youtube',label:'YouTube',logo:'youtube'},
 {value:'facebook',label:'Facebook',logo:'facebook'},
 {value:'telegram',label:'Telegram',logo:'telegram'},
 {value:'x',label:'X / Twitter',logo:'x'},
 {value:'snapchat',label:'Snapchat',logo:'snapchat'},
 {value:'linkedin',label:'LinkedIn',logo:'linkedin'},
 {value:'kwai',label:'Kwai',logo:'kwai'},
 {value:'google-reviews',label:'تقييمات Google',logo:'google'},
 {value:'whatsapp',label:'WhatsApp',logo:'whatsapp'},
 {value:'discord',label:'Discord',logo:'discord'},
 {value:'reddit',label:'Reddit',logo:'reddit'},
 {value:'spotify',label:'Spotify',logo:'spotify'},
 {value:'pinterest',label:'Pinterest',logo:'pinterest'},
 {value:'twitch',label:'Twitch',logo:'twitch'},
 {value:'kick',label:'Kick',logo:'kick'},
 {value:'soundcloud',label:'SoundCloud',logo:'soundcloud'},
 {value:'tumblr',label:'Tumblr',logo:'tumblr'},
 {value:'vk',label:'VK',logo:'vk'},
 {value:'vimeo',label:'Vimeo',logo:'vimeo'},
 {value:'line',label:'LINE',logo:'line'},
 
];
const providerLogoColors={tiktok:"ffffff",instagram:"E4405F",youtube:"FF0033",facebook:"0866FF",telegram:"26A5E4",x:"ffffff",snapchat:"FFFC00",linkedin:"0A66C2",kwai:"FF6A00",google:"4285F4",whatsapp:"25D366",discord:"5865F2",reddit:"FF4500",spotify:"1DB954",pinterest:"E60023",twitch:"9146FF",kick:"53FC18",soundcloud:"FF5500",tumblr:"35465C",vk:"0077FF",vimeo:"1AB7EA",line:"00C300"};
function providerPlatformLogo(platform){
 const item=providerPlatforms.find(x=>x.value===platform);
 if(!item||!item.logo||item.logo==="layers"||item.logo==="pubg")return null;
 return `https://cdn.simpleicons.org/${item.logo}/${providerLogoColors[item.logo]||"ffffff"}`;
}
function getSubscriptionLogo(item){
 const raw=[item?.name,item?.package_name,item?.description,item?.provider_category].filter(Boolean).join(' ').toLowerCase();
 const brands=[[/canva/,'canva','00C4CC'],[/chatgpt|openai/,'openai','ffffff'],[/spotify/,'spotify','1DB954'],[/netflix/,'netflix','E50914'],[/youtube/,'youtube','FF0033'],[/microsoft|office 365/,'microsoft','5E5E5E'],[/google one/,'googleone','4285F4'],[/shahid/,'shahid','ffffff'],[/osn/,'osn','ffffff'],[/disney/,'disneyplus','113CCF'],[/crunchyroll/,'crunchyroll','F47521']];
 const found=brands.find(([pattern])=>pattern.test(raw));
 return found?'https://cdn.simpleicons.org/'+found[1]+'/'+found[2]:null;
}
function getProviderServiceDescription(item){
 const supplied=String(item?.provider_description??'').trim();
 if(supplied)return supplied;
 const id=String(item?.provider_service_id??item?.service_code??item?.id??'').trim();
 const supplierDescriptions={
  '1249':'🕒 البدء: 0-24 ساعة\n⚡ السرعة: 20 ألف/يوم\n♻️ إعادة التعبئة: بدون ضمان\n🔗 صيغة الرابط: https://www.facebook.com/USER\n\n📌 تحقق من تنسيق الرابط بعناية قبل تقديم الطلب.\n📌 يرجى التأكد من أن حسابك عام وليس خاصًا.\n📌 عندما تكون الخدمة مشغولة، تتغير سرعة بدء التشغيل.\n📌 لا تقدم طلبًا ثانيًا على نفس الرابط قبل إكمال طلبك.',
  '1743':'🕒 البدء: 0 - 12 ساعة\n\n📌 ضع الجيميل الخاص بك في الخانة الفارغة\n📌 اشتراك رسمي 100%'
 };
 return supplierDescriptions[id]||'';
}
function cleanProviderDescription(value){const raw=String(value||'');if(/مسودة مخفية|السعر غير محدد حتى تأكيد/i.test(raw))return 'خدمة رقمية مقدمة من HAMO STORE. راجع حدود الكمية والسعر قبل الطلب.';return raw.replace(/مستوردة من كتالوج/gi,'خدمة مقدمة من');}
const providerServiceGroups=[
 {value:'all',label:'كل خدمات المنصة'},
 {value:'likes-mix',label:'إعجابات / لايكات مكس'},
 {value:'likes-refill',label:'إعجابات مع تعويض'},
 {value:'likes-cancel',label:'إعجابات قابلة للإلغاء'},
 {value:'likes-country',label:'إعجابات حسب الدولة'},
 {value:'likes',label:'إعجابات ولايكات'},
 {value:'reactions',label:'تفاعلات وردود فعل'},
 {value:'followers-mix',label:'متابعين مكس'},
 {value:'followers-refill',label:'متابعين مع تعويض'},
 {value:'followers-cancel',label:'متابعين قابلين للإلغاء'},
 {value:'followers-country',label:'متابعين حسب الدولة'},
 {value:'followers-stable',label:'متابعين ثابتين / دائمين'},
 {value:'followers',label:'متابعين'},
 {value:'members',label:'أعضاء ومشتركين'},
 {value:'subscribers',label:'مشتركين القنوات'},
 {value:'views-country',label:'مشاهدات حسب الدولة'},
 {value:'views',label:'مشاهدات'},
 {value:'watchtime',label:'ساعات مشاهدة ووقت مشاهدة'},
 {value:'comments-likes',label:'إعجابات التعليقات'},
 {value:'comments',label:'تعليقات'},
 {value:'shares',label:'مشاركات وإعادة نشر'},
 {value:'saves',label:'حفظ ومفضلة'},
 {value:'stories',label:'خدمات القصص والستوري'},
 {value:'live',label:'مشاهدات البث المباشر'},
 {value:'battle',label:'نقاط PK / معارك البث'},
 {value:'votes',label:'تصويت واستطلاعات'},
 {value:'downloads',label:'تنزيلات وتثبيتات'},
 {value:'other',label:'خدمات أخرى'}
];
function getProviderServiceGroup(item){
 const t=((item?.name||'')+' '+(item?.package_name||'')+' '+(item?.description||'')).toLowerCase();
 const has=re=>re.test(t);
 const likes=has(/like|likes|لايك|اعجاب|إعجاب/);
 const followers=has(/follower|followers|متابع/);
 const refill=has(/refill|re-fill|إعادة تعبئة|زر التعويض|تعويض|ضمان|♻/);
 const cancel=has(/cancel|cancellation|إلغاء|الالغاء|زر الإلغاء|🚫/);
 const mix=has(/mix|مكس/);
 const country=has(/country|targeted|دولة|حسب الدولة|مستهدف/);
 const stable=has(/always working|stable|ثابت|دائم|permanent|no drop/);
 if(likes&&mix)return 'likes-mix';
 if(likes&&refill)return 'likes-refill';
 if(likes&&cancel)return 'likes-cancel';
 if(likes&&country)return 'likes-country';
 if(likes)return 'likes';
 if(has(/reaction|reactions|تفاعل|تفاعلات|ردود فعل/))return 'reactions';
 if(followers&&mix)return 'followers-mix';
 if(followers&&refill)return 'followers-refill';
 if(followers&&cancel)return 'followers-cancel';
 if(followers&&country)return 'followers-country';
 if(followers&&stable)return 'followers-stable';
 if(followers)return 'followers';
 if(has(/group members|channel members|members|أعضاء|اعضاء/))return 'members';
 if(has(/subscriber|subscribers|مشترك|مشتركين/))return 'subscribers';
 if(has(/comment likes|likes.*comment|إعجابات التعليقات|لايكات التعليقات/))return 'comments-likes';
 if(has(/comment|comments|تعليق|تعليقات/))return 'comments';
 if(has(/view|views|مشاهد|مشاهدة|مشاهدات/)&&has(/live|stream|بث مباشر|لايف/))return 'live';
 if(has(/battle|pk points|نقاط pk|معارك البث/))return 'battle';
 if(has(/story|stories|قصص|ستوري/))return 'stories';
 if(has(/watch.?time|watch hours|ساعات مشاهدة|وقت مشاهدة/))return 'watchtime';
 if(has(/save|saves|bookmark|حفظ الفيديو|مفضلة/))return 'saves';
 if(has(/share|shares|repost|مشاركة|مشاركات|إعادة نشر/))return 'shares';
 if(has(/view|views|مشاهد|مشاهدة|مشاهدات/)&&country)return 'views-country';
 if(has(/view|views|مشاهد|مشاهدة|مشاهدات/))return 'views';
 if(has(/vote|votes|poll|تصويت|استطلاع/))return 'votes';
 if(has(/download|install|تنزيل|تحميل|تثبيت/))return 'downloads';
 return 'other';
}
function getProviderPlatform(item){
 const raw=String(item?.category||'').toLowerCase();
 const t=((item?.name||'')+' '+(item?.package_name||'')+' '+(item?.description||'')+' '+(item?.provider_category||'')+' '+(item?.provider_description||'')).toLowerCase().replace(/[أإآ]/g,'ا');
 if(raw==='subscriptions'||/canva|chatgpt|openai|spotify|netflix|youtube\\s?premium|microsoft 365|office 365|google one|shahid|osn|disney|crunchyroll|subscription|اشتراك|اشتراكات|بريميوم|premium/.test(t))return 'subscriptions';
 if(raw==='tiktok'||/tiktok|تيك.?توك/.test(t))return 'tiktok';
 if(raw==='linkedin'||/linkedin|لينكد.{0,2}ن/.test(t))return 'linkedin';
 if(raw==='kwai'||/kwai|كواي/.test(t))return 'kwai';
 if(raw==='kick'||/\\bkick\\b|kick\\.com|كيك/.test(t))return 'kick';
 if(['google-reviews','google_reviews','google reviews'].includes(raw)||/google.{0,12}(reviews?|ratings?)|google reviews|تقييمات? جوجل|تقييمات? خرائط جوجل|خرائط جوجل.*تقييم/.test(t))return 'google-reviews';
 if(raw==='instagram'||/instagram|insta|انستجرام|انستغرام/.test(t))return 'instagram';
 if(raw==='youtube'||/youtube|يوتيوب/.test(t))return 'youtube';
 if(raw==='facebook'||/facebook|فيسبوك/.test(t))return 'facebook';
 if(raw==='telegram'||/telegram|تيليجرام|تلجرام/.test(t))return 'telegram';
 if(/twitter|\\bx\\b|تويتر/.test(t))return 'x';
 if(/snapchat|سناب شات|سناب/.test(t))return 'snapchat';
 if(/linkedin|لينكد.{0,2}ن/.test(t))return 'linkedin';
 if(/whatsapp|واتساب/.test(t))return 'whatsapp';
 if(/discord|ديسكورد/.test(t))return 'discord';
 if(/reddit|ريديت/.test(t))return 'reddit';
 if(/spotify|سبوتيفاي/.test(t))return 'spotify';
 if(/pinterest|بينترست/.test(t))return 'pinterest';
 if(/twitch|تويتش/.test(t))return 'twitch';
 if(/\\bkick\\b|kick\\.com|كيك/.test(t))return 'kick';
 if(/soundcloud|ساوند.?كلاود/.test(t))return 'soundcloud';
 if(/tumblr|تمبلر/.test(t))return 'tumblr';
 if(/vk|vkontakte/.test(t))return 'vk';
 if(/vimeo|فيميو/.test(t))return 'vimeo';
 if(/line|لاين/.test(t))return 'line';
 return 'social';
}

const HAMO_EN={"حسابي":"My Account","رصيدك المتاح":"Available balance","إضافة رصيد":"Add Funds","دليل الخدمات":"Service Guide","استكشف الباقات المتاحة":"Explore available packages","التحديثات والمساعدة":"Updates & Help","آخر المستجدات والتواصل":"News and Support","لوحة الإدارة":"Admin Panel","إدارة المتجر والطلبات":"Manage store and orders","تفضيلاتك":"Preferences","الوضع الداكن":"Dark Mode","مظهر قائمة HAMO STORE":"Store appearance","اللغة":"Language","العربية":"English","جنيه مصري · EGP":"Egyptian Pound · EGP","تسجيل الخروج":"Log Out","إنشاء حساب جديد":"Create Account","رصيدك الحالي":"Current Balance","شحن الرصيد":"Add Funds","خدمات السوشيال ميديا والشحن":"Social Media & Top-ups","سجّل دخولك لمتابعة رصيدك":"Sign in to view your balance","＋ شحن الرصيد":"+ Add Funds","الخدمات":"Services","ليه HAMO STORE؟":"Why HAMO STORE?","الدعم":"Support","طلباتي":"My Orders","المحفظة":"Wallet","الإدارة":"Admin","أهلاً بيك،":"Welcome,","تابع رصيدك وطلباتك واستمتع بخدماتك من مكان واحد.":"Manage your balance and orders in one place.","اختر طريقة الدفع":"Choose Payment Method","طريقة الدفع":"Payment Method","بيانات التحويل":"Transfer Details","المبلغ المحوّل بالجنيه":"Amount Sent (EGP)","رقم الموبايل الذي حوّلت منه":"Sender Wallet Number","ملاحظات إضافية":"Additional Notes","تأكيد الإيداع الآن":"Submit Deposit","الرصيد يُضاف بعد اعتماد التحويل فقط":"Balance is added after transfer approval","طلبات الإيداع":"Deposit Requests","حركة المحفظة":"Wallet Activity","العودة للمتجر":"Back to Store","إضافة أموال":"Add Funds","اختر وسيلة الدفع المناسبة واشحن حسابك بأمان وسرعة.":"Choose a payment method and top up securely.","كل الخدمات":"All Services","شحن ببجي":"PUBG Top-up","شحن عملات":"Coin Top-up","ابحث":"Search","بحث":"Search","الكمية":"Quantity","الرابط":"Link","السعر":"Price","الوصف":"Description","الحد الأدنى":"Minimum","الحد الأقصى":"Maximum","عرض المزيد":"Show More","عرض أقل":"Show Less","طلب جديد":"New Order","قيد المراجعة":"Under Review","جاري التنفيذ":"Processing","مكتمل":"Completed","مرفوض":"Rejected","حفظ سعر الدولار":"Save USD Rate","الدولار والدفع الدولي":"USD & International Payments","تسعير Binance":"Binance Pricing","سعر 1 دولار بالجنيه المصري":"1 USD Exchange Rate (EGP)"};
const categories = [
 {icon:Zap,title:'شحن TikTok Coins',desc:'باقات شحن متنوعة وأسعار واضحة',tag:'الأكثر طلباً'},
 {icon:Users,title:'خدمات السوشيال ميديا',desc:'متابعين ومشاهدات وتفاعل'},
 {icon:Gamepad2,title:'PUBG Mobile',desc:'شحن UC وحسابات مميزة'},
 {icon:ShoppingBag,title:'حسابات للبيع',desc:'حسابات TikTok وPUBG'}
];
class AdminPanelErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('[HAMO ADMIN PANEL ERROR]', error, info);
  }
  render() {
    if (this.state.error) {
      return <section className="account-dashboard wrap" role="alert" dir="rtl">
        <div className="account-heading">
          <div><div className="eyebrow">HAMO STORE · ADMIN</div><h2>تعذر تحميل <em>لوحة الإدارة</em></h2>
          <p>حصل خطأ داخل لوحة الإدارة. المتجر وباقي الصفحات لم تتأثر.</p></div>
          <button type="button" className="secondary" onClick={this.props.onBack}>العودة للمتجر</button>
        </div>
        <p role="alert" className="admin-panel-error-message">تعذر تحميل بعض أجزاء لوحة الإدارة. حاول إعادة التحميل، وإذا استمرت المشكلة تواصل مع الدعم الفني.</p>
        <button type="button" className="secondary" onClick={()=>this.setState({error:null})}>إعادة محاولة تحميل اللوحة</button>
      </section>;
    }
    return this.props.children;
  }
}

class AppStartupErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('[HAMO APP STARTUP ERROR]', error, info); }
  render() {
    if (this.state.error) return <main dir="rtl" style={{minHeight:'100vh',padding:'28px 18px',background:'#090908',color:'#f6f0e5',fontFamily:'Cairo, sans-serif'}}>
      <section style={{maxWidth:760,margin:'8vh auto',padding:24,border:'1px solid #d7b777',borderRadius:16,background:'#17130e'}}>
        <h2 style={{color:'#f0ce78'}}>حصل خطأ أثناء تشغيل HAMO STORE</h2>
        <p>تم إيقاف عرض الصفحة بسبب خطأ غير متوقع. يمكنك إعادة تحميل المتجر للمحاولة مرة أخرى.</p>
        <p role="alert" style={{padding:14,background:'#090909',borderRadius:10,color:'#f2d7a1',fontSize:13}}>لم نتمكن من تشغيل الصفحة بسبب خطأ غير متوقع. بيانات الخطأ سُجلت للمراجعة الفنية دون عرض تفاصيل داخلية للزوار.</p>
        <button type="button" onClick={()=>window.location.reload()} style={{padding:'11px 18px',border:0,borderRadius:9,background:'#d7b777',color:'#17130b',fontWeight:800}}>إعادة تحميل</button>
      </section>
    </main>;
    return this.props.children;
  }
}

function App(){
const [supabaseReady, setSupabaseReady] = useState(false);
useEffect(() => { window.__HAMO_APP_MOUNTED__?.(); }, []);

useEffect(() => { let active = true; import('./lib/supabase').then((module) => { if (!active) return; isSupabaseConfigured = module.isSupabaseConfigured; supabase = module.supabase; setSupabaseReady(true); }).catch((error) => { console.error('Supabase client failed to load:', error); if (active) setSupabaseReady(true); }); return () => { active = false; }; }, []);

const [authOpen, setAuthOpen] = useState(false);
const [menuOpen, setMenuOpen] = useState(false);
const [menuDarkMode,setMenuDarkMode]=useState(true);
const [storeDarkMode,setStoreDarkMode]=useState(()=>{try{return localStorage.getItem('hamo-theme')!=='light';}catch{return true;}});
const [storeLanguage,setStoreLanguage]=useState(()=>{try{return localStorage.getItem('hamo-language')||'ar';}catch{return 'ar';}});
const [languageMenuOpen,setLanguageMenuOpen]=useState(false);

useEffect(()=>{try{localStorage.setItem('hamo-theme',storeDarkMode?'dark':'light');localStorage.setItem('hamo-language',storeLanguage);}catch{}document.documentElement.lang=storeLanguage;document.documentElement.dir=storeLanguage==='ar'?'rtl':'ltr';},[storeDarkMode,storeLanguage]);
useEffect(()=>{
 const dict={
 'الخدمات':'Services','عميل مسجل':'registered customers','مجتمع HAMO STORE يكبر كل يوم':'The HAMO STORE community is growing every day','ليه HAMO STORE؟':'Why HAMO STORE?','الدعم':'Support','حسابي':'My Account','إنشاء حساب':'Create Account','إنشاء حساب جديد':'Create Account','استكشف الخدمات':'Explore Services','كل خدماتك الرقمية':'All your digital services','في مكان واحد':'In one place','اطلب خدمات السوشيال ميديا وشحن الألعاب بسهولة، وتابع تفاصيل الخدمة والسعر قبل تأكيد طلبك.':'Order social media services and game top-ups easily. Review service details and pricing before confirming.','منصة الخدمات الرقمية':'Digital Services Platform','تفاصيل واضحة':'Clear Details','طلب سهل وسريع':'Easy & Fast Ordering','دعم ومتابعة':'Support & Tracking','شحن الألعاب':'Game Top-ups','خدمات السوشيال':'Social Media Services','تجربة موثوقة':'Trusted Experience','سجّل دخولك وابدأ طلباتك':'Sign in and start ordering','حسابك ورصيدك وطلباتك في مكان واحد':'Your account, balance and orders in one place','تسجيل الدخول':'Sign In','أهلاً بعودتك':'Welcome Back','أهلاً بيك في HAMO STORE':'Welcome to HAMO STORE','اسم المستخدم':'Username','كلمة المرور':'Password','نسيت كلمة المرور؟':'Forgot Password?','تسجيل الدخول الآن':'Sign In Now','الدخول باستخدام Google':'Continue with Google','إنشاء حساب بسهولة':'Create an Account','ليس لديك حساب؟':'Don’t have an account?','لديك حساب بالفعل؟':'Already have an account?','الأكثر طلبًا 🔥':'Most Popular 🔥','اختار منصتك وابدأ':'Choose a Platform to Start','اكتشف الخدمات حسب المنصة':'Explore Services by Platform','اطلب الآن':'Order Now','متاح':'Available','السعر':'Price','الكمية':'Quantity','الرابط':'Link','الوصف':'Description','الحد الأدنى':'Minimum','الحد الأقصى':'Maximum','عرض المزيد من الخدمات':'Show More Services','عرض المزيد':'Show More','عرض أقل':'Show Less','كل الخدمات':'All Services','شحن ببجي':'PUBG Top-up','شحن عملات':'Coin Top-up','شحن عملات تيك توك':'TikTok Coins Top-up','شحن UC ببجي':'PUBG UC Top-up','طلباتي':'My Orders','المحفظة':'Wallet','تسجيل الخروج':'Log Out','أهلاً،':'Hello,','رصيدك المتاح':'Available Balance','إضافة رصيد':'Add Funds','تابع رصيدك وطلباتك واستمتع بخدماتك من مكان واحد.':'Manage your balance and orders in one place.','طلب خدمة جديدة':'New Service Order','حالة الطلب':'Order Status','قيد المراجعة':'Under Review','جاري التنفيذ':'In Progress','مكتمل':'Completed','مرفوض':'Rejected','إلغاء':'Cancel','بحث':'Search','ابحث عن خدمة':'Search for a service','اختار المنصة أولاً ثم ابحث عن الخدمة...':'Choose a platform first, then search for a service...','اختار القسم':'Choose Category','كل خدمات المنصة':'All Platform Services','اختار منصة لعرض خدماتها':'Choose a platform to view its services','تفاصيل الخدمة':'Service Details','التكلفة التقديرية الآن':'Estimated Cost','تأكيد الطلب':'Confirm Order','جاري تحميل الخدمات...':'Loading services...','لا توجد باقات متاحة حاليًا.':'No packages are currently available.','الباقات بتتجهز حالياً':'Packages are being prepared','خدمات السوشيال ميديا':'Social Media Services','تقييمات Google':'Google Reviews','خدمات Kwai':'Kwai Services','متابعين ومشاهدات وتفاعل':'Followers, views and engagement','حسابات للبيع':'Accounts for Sale','خدمات متاحة':'Available Services','اللغة / Language':'Language','الوضع الداكن':'Dark Mode','تغيير مظهر المتجر بالكامل':'Change the store appearance','العملة':'Currency','جنيه مصري · EGP':'Egyptian Pound · EGP','العودة للمتجر':'Back to Store','دليل الخدمات':'Service Guide','التحديثات والمساعدة':'Updates & Help','إدارة المتجر والطلبات':'Manage Store & Orders','لوحة الإدارة':'Admin Panel','طلب سهل وسريع':'Easy & Fast Ordering','تفاصيل واضحة':'Clear Details','دعم ومتابعة':'Support & Follow-up','الخدمات بتتجهز حالياً':'Services are being prepared','خدمات رقمية':'Digital Services','منصة SMM ذكية':'Smart SMM Platform','كل خدماتك الرقمية في مكان واحد':'All your digital services in one place','ابدأ الآن':'Get Started','التالي':'Next','السابق':'Previous','حفظ':'Save','إغلاق':'Close','إلغاء':'Cancel','إرسال':'Submit','جاري التحميل...':'Loading...','لا توجد نتائج':'No results found','اختر':'Select','السعر غير متاح':'Price unavailable','جنيه':'EGP','دعم فوري 24/7':'24/7 Support'
 };
 const apply=()=>{
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())){
   const raw=node.nodeValue;
   if(!raw||!raw.trim())continue;
   if(storeLanguage==='ar'){
    if(node.__hamoOriginalText!==undefined){node.nodeValue=node.__hamoOriginalText;delete node.__hamoOriginalText;}
    continue;
   }
   const parent=node.parentElement;
   if(!parent||['SCRIPT','STYLE','NOSCRIPT'].includes(parent.tagName))continue;
   if(node.__hamoOriginalText===undefined)node.__hamoOriginalText=raw;
   let value=node.__hamoOriginalText;
   if(dict[value.trim()])value=value.replace(value.trim(),dict[value.trim()]);
   else {
    const entries=Object.entries(dict).sort((a,b)=>b[0].length-a[0].length);
    for(const [ar,en] of entries) if(value.includes(ar))value=value.split(ar).join(en);
   }
   if(value!==raw)node.nodeValue=value;
  }
  document.querySelectorAll('input,textarea,button,[aria-label],[title]').forEach(el=>{
   for(const attr of ['placeholder','aria-label','title']){
    if(!el.hasAttribute(attr))continue;
    const key='hamoOriginal'+attr.replace(/(^|-)([a-z])/g,(_,a,b)=>b.toUpperCase());
    if(storeLanguage==='ar'){if(el.dataset[key]!==undefined){el.setAttribute(attr,el.dataset[key]);delete el.dataset[key];}continue;}
    if(el.dataset[key]===undefined)el.dataset[key]=el.getAttribute(attr);
    const original=el.dataset[key];if(dict[original])el.setAttribute(attr,dict[original]);
   }
  });
 };
 apply();
 const observer=new MutationObserver(()=>{if(storeLanguage==='en')apply();});
 observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 return()=>observer.disconnect();
},[storeLanguage]);
const [unreadSupportCount, setUnreadSupportCount] = useState(0);
const [walletNotifications,setWalletNotifications]=useState([]);
const [unreadWalletCount,setUnreadWalletCount]=useState(0);
const [walletCreditToast,setWalletCreditToast]=useState(null);
const [adminDepositToast,setAdminDepositToast]=useState(null);
const [adminOrderToast,setAdminOrderToast]=useState(null);
const [user, setUser] = useState(null);
const [authResolved,setAuthResolved]=useState(false);
const [registeredUsers,setRegisteredUsers]=useState(null);
const [publicActualOrders,setPublicActualOrders]=useState(null);
const [publicCompletedOrders,setPublicCompletedOrders]=useState(null);
useEffect(()=>{
 if(!supabaseReady||!supabase)return;
 let active=true;
 const loadPublicStats=async()=>{
  const {data,error}=await supabase.from('store_public_stats').select('registered_users,actual_orders,completed_orders').eq('id',true).single();
  if(!error&&active&&data){
   setRegisteredUsers(Number(data.registered_users)||0);
   setPublicActualOrders(Number(data.actual_orders)||0);
   setPublicCompletedOrders(Number(data.completed_orders)||0);
  }
 };
 loadPublicStats();
 const channel=supabase.channel('hamo-public-stats-live')
  .on('postgres_changes',{event:'UPDATE',schema:'public',table:'store_public_stats',filter:'id=eq.true'},payload=>{
   const users=Number(payload.new?.registered_users);
   const orders=Number(payload.new?.actual_orders);
   const completed=Number(payload.new?.completed_orders);
   if(active&&Number.isFinite(users))setRegisteredUsers(users);
   if(active&&Number.isFinite(orders))setPublicActualOrders(orders);
   if(active&&Number.isFinite(completed))setPublicCompletedOrders(completed);
  }).subscribe();
 const refreshTimer=window.setInterval(loadPublicStats,30000);
 return()=>{active=false;window.clearInterval(refreshTimer);supabase.removeChannel(channel);};
},[supabaseReady]);
const [order, setOrder] = useState(null);
const [orderSuccess,setOrderSuccess]=useState(null);
const [orderForm, setOrderForm] = useState({name:'', phone:'', accountId:'', quantity:'1', notes:''});
const [myOrders, setMyOrders] = useState([]);
const [personalOrderCount,setPersonalOrderCount]=useState(0);
const [ordersLoading, setOrdersLoading] = useState(false);
const [ordersRefresh, setOrdersRefresh] = useState(0);
const [orderStatusNotice,setOrderStatusNotice]=useState('');
const [myOrdersStatus,setMyOrdersStatus]=useState('all');
const [myOrdersQuery,setMyOrdersQuery]=useState('');
const [activeView, setActiveView] = useState('store');
const [pullRefreshing,setPullRefreshing]=useState(false);
const [walletRefresh,setWalletRefresh]=useState(0);
const [adminRefresh,setAdminRefresh]=useState(0);
const [servicesRefresh,setServicesRefresh]=useState(0);
const [orderError, setOrderError] = useState('');
const [orderSaving,setOrderSaving]=useState(false);
const [couponCode,setCouponCode]=useState('');
const [couponQuote,setCouponQuote]=useState(null);
const [couponChecking,setCouponChecking]=useState(false);
const [isAdmin, setIsAdmin] = useState(false);
const [adminRole,setAdminRole]=useState(null);
const adminRoleLabel=adminRole==='manager'?'مدير':adminRole==='deputy_manager'?'نائب مدير':adminRole==='moderator'?'مشرف':'إدارة';
const [adminOrders, setAdminOrders] = useState([]);
const [directOrderForm,setDirectOrderForm]=useState({serviceId:'',link:'',quantity:'100'});
const [directOrderSaving,setDirectOrderSaving]=useState(false);
const [directOrderMessage,setDirectOrderMessage]=useState('');
const [adminOrderQuery,setAdminOrderQuery]=useState('');
const [customerSearch,setCustomerSearch]=useState('');
const [registeredCustomers,setRegisteredCustomers]=useState([]);
const [registeredCustomersLoading,setRegisteredCustomersLoading]=useState(false);
const [registeredCustomersError,setRegisteredCustomersError]=useState('');
const [adminLoading, setAdminLoading] = useState(false);
const [servicesData, setServicesData] = useState([]);
const [storeServiceCategories,setStoreServiceCategories]=useState([]);
const [servicesLoading,setServicesLoading]=useState(true);
const [servicesError,setServicesError]=useState(false);
const [catalogQuery,setCatalogQuery]=useState('');
const [catalogCategory,setCatalogCategory]=useState('all');
const [selectedRechargeCategory,setSelectedRechargeCategory]=useState('');
const [catalogSort,setCatalogSort]=useState('default');
const [providerCatalogCategory,setProviderCatalogCategory]=useState('all');
const [providerCatalogLimit,setProviderCatalogLimit]=useState(30);
const [providerHasMore,setProviderHasMore]=useState(false);
const [providerLoadingMore,setProviderLoadingMore]=useState(false);
const [providerDetail,setProviderDetail]=useState(null);
const [providerDescriptionLoading,setProviderDescriptionLoading]=useState(false);
const [providerDescriptionError,setProviderDescriptionError]=useState('');
const [providerDetailQuantity,setProviderDetailQuantity]=useState('');
const [providerDetailLink,setProviderDetailLink]=useState('');
useEffect(()=>{
 if(!providerDetail)return;
 const serviceId=String(providerDetail.provider_service_id??providerDetail.service_code??providerDetail.id??'').trim();
 if(!/^\d+$/.test(serviceId))return;
 let active=true;
 const controller=new AbortController();
 setProviderDescriptionLoading(true);
 setProviderDescriptionError('');
 (async()=>{
  const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
  const token=sessionData?.session?.access_token;
  if(sessionError||!token)throw new Error('سجّل الدخول بحساب الإدارة لعرض وصف المورد.');
  const response=await fetch('https://hamo-store-api.onrender.com/smmfedex/service-description/'+encodeURIComponent(serviceId),{headers:{Accept:'application/json',Authorization:'Bearer '+token},signal:controller.signal});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result?.error||'تعذر جلب وصف الخدمة.');
  return result;
 })()
  .then(result=>{
   if(!active)return;
   const payload=result?.data;
   const description=typeof payload==='string'?payload:[payload?.description,payload?.data?.description,payload?.service_description,payload?.html,payload?.text,payload?.message].find(value=>typeof value==='string'&&value.trim())||'';
   if(description.trim())setProviderDetail(current=>current&&String(current.provider_service_id??current.service_code??current.id)===serviceId?{...current,provider_description:description.trim()}:current);
   else setProviderDescriptionError('المورد لم يرجع وصفًا لهذه الخدمة.');
  })
  .catch(error=>{if(active&&error.name!=='AbortError'){const message=String(error.message||'');setProviderDescriptionError(/admin access required|forbidden|unauthorized|صلاحيات الإدارة/i.test(message)?'تفاصيل إضافية غير متاحة لهذه الخدمة حاليًا.':'تعذر تحميل تفاصيل الخدمة حاليًا.');}})
  .finally(()=>{if(active)setProviderDescriptionLoading(false);});
 return ()=>{active=false;controller.abort();};
},[providerDetail?.provider_service_id,providerDetail?.service_code,providerDetail?.id]);

const [providerModalSearch,setProviderModalSearch]=useState('');
const [providerDebouncedSearch,setProviderDebouncedSearch]=useState('');
const [providerModalCategory,setProviderModalCategory]=useState('all');
const [providerPlatformsExpanded,setProviderPlatformsExpanded]=useState(false);
const [smmDropdownOpen,setSmmDropdownOpen]=useState('services-collapsed');
const [providerVisibleCount,setProviderVisibleCount]=useState(100);
const [providerSubcategory,setProviderSubcategory]=useState('__cheapest__');
const [providerOrderError,setProviderOrderError]=useState('');
const [providerOrderErrorField,setProviderOrderErrorField]=useState('');
const showProviderOrderError=(field,message)=>{setProviderOrderErrorField(field);setProviderOrderError(message);requestAnimationFrame(()=>{const alert=document.querySelector('.smm-order-validation');if(alert){alert.scrollIntoView({behavior:'smooth',block:'center'});alert.focus({preventScroll:true});}});};
useEffect(()=>{if(!providerOrderError)return;requestAnimationFrame(()=>{const alert=document.querySelector('.smm-order-validation');if(alert){alert.scrollIntoView({behavior:'smooth',block:'center'});alert.focus({preventScroll:true});}});},[providerOrderError]);
const [serviceForm, setServiceForm] = useState({category:'tiktok',name:'TikTok Coins',package_name:'',price:'',cost_usdt:'',auto_price_enabled:false,description:'',field_label:'اسم مستخدم TikTok',sort_order:'100'});
const [editingService, setEditingService] = useState(null);
const [serviceSaving, setServiceSaving] = useState(false);
const [providerServices,setProviderServices]=useState([]);
const [providerCatalogStats,setProviderCatalogStats]=useState(null);
const [providerLoading,setProviderLoading]=useState(false);
const [providerError,setProviderError]=useState('');
const [drd3mMargin,setDrd3mMargin]=useState('30');
const [drd3mMarginSaving,setDrd3mMarginSaving]=useState(false);
const [drd3mRepriceLoading,setDrd3mRepriceLoading]=useState(false);
const [drd3mRepriceResult,setDrd3mRepriceResult]=useState('');
const [providerQuery,setProviderQuery]=useState('');
const [providerCategory,setProviderCategory]=useState('all');
const [providerSelected,setProviderSelected]=useState({});
const [providerImporting,setProviderImporting]=useState(false);
const [providerImportMessage,setProviderImportMessage]=useState('');
const [drd3mBalance,setDrd3mBalance]=useState(null);
const [drd3mBalanceLoading,setDrd3mBalanceLoading]=useState(false);
const [drd3mBalanceError,setDrd3mBalanceError]=useState('');
const [providerStatusOrderId,setProviderStatusOrderId]=useState('');
const [providerStatus,setProviderStatus]=useState(null);
const [providerStatusLoading,setProviderStatusLoading]=useState(false);
const [providerStatusError,setProviderStatusError]=useState('');
const [providerPreflightOrderId,setProviderPreflightOrderId]=useState('');
const [providerPreflight,setProviderPreflight]=useState(null);
const [providerPreflightLoading,setProviderPreflightLoading]=useState(false);
const [providerPreflightError,setProviderPreflightError]=useState('');
const [dryRunForm,setDryRunForm]=useState({serviceId:'10000',serviceName:'TikTok Likes',quantity:'100',link:'https://example.com/test'});
const [dryRunOrder,setDryRunOrder]=useState(null);
const [dryRunMessage,setDryRunMessage]=useState('');
const [adminTab, setAdminTab] = useState('orders');
const [staffMembers,setStaffMembers]=useState([]);
const [staffLoading,setStaffLoading]=useState(false);
const [staffError,setStaffError]=useState('');
const [staffMessage,setStaffMessage]=useState('');
const [staffEmail,setStaffEmail]=useState('');
const [staffRole,setStaffRole]=useState('deputy_manager');
const [staffSaving,setStaffSaving]=useState(false);
const [smmFedexData,setSmmFedexData]=useState(null);
const [smmFedexLoading,setSmmFedexLoading]=useState(false);
const [smmFedexError,setSmmFedexError]=useState('');
const [resellerApplications,setResellerApplications]=useState([]);
const [resellerLoading,setResellerLoading]=useState(false);
const [resellerError,setResellerError]=useState('');
const [resellerReviewingId,setResellerReviewingId]=useState('');
const [coupons,setCoupons]=useState([]);
const [couponForm,setCouponForm]=useState({code:'',discount_type:'percent',discount_value:'10',min_order:'0',max_uses:'',expires_at:''});
const [couponSaving,setCouponSaving]=useState(false);
const [couponError,setCouponError]=useState('');
const [pricingSettings,setPricingSettings]=useState({margin_percent:'10',service_margin_percent:'10',enabled:false,p2p_rate:null,usd_egp_rate:'55.25',rate_updated_at:null,last_error:null});
const [paymentSettings,setPaymentSettings]=useState({vodafone_cash_number:'01031921290',instapay_address:'mohamedabdelmnm@instapay',instapay_payment_url:'https://ipn.eg/S/mohamedabdelmnm/instapay/9ZH842'});
const [paymentSettingsSaving,setPaymentSettingsSaving]=useState(false);
const [paymentSettingsMessage,setPaymentSettingsMessage]=useState('');
const [pricingLoading,setPricingLoading]=useState(false);
const [pricingMessage,setPricingMessage]=useState('');
const [usdRateSaving,setUsdRateSaving]=useState(false);
const [usdRateMessage,setUsdRateMessage]=useState('');

const [walletBalance,setWalletBalance]=useState(0);
const [adminSupplierBalance,setAdminSupplierBalance]=useState(null);
const [adminSupplierBalanceLoading,setAdminSupplierBalanceLoading]=useState(false);
const [adminSupplierBalanceError,setAdminSupplierBalanceError]=useState('');
const [displayCurrency,setDisplayCurrency]=useState('EGP');
const [currencyMenuOpen,setCurrencyMenuOpen]=useState(false);
const currencyMenuRef=useRef(null);
useEffect(()=>{if(!currencyMenuOpen)return;const closeOnOutside=(event)=>{if(!currencyMenuRef.current?.contains(event.target))setCurrencyMenuOpen(false);};const closeOnEscape=(event)=>{if(event.key==='Escape')setCurrencyMenuOpen(false);};document.addEventListener('pointerdown',closeOnOutside);document.addEventListener('keydown',closeOnEscape);return()=>{document.removeEventListener('pointerdown',closeOnOutside);document.removeEventListener('keydown',closeOnEscape);};},[currencyMenuOpen]);
const [currencyRates,setCurrencyRates]=useState({EGP:1});
const currencyOptions=[{code:'USD',label:'دولار أمريكي',symbol:'USD',flag:'🇺🇸'},{code:'AED',label:'درهم إماراتي',symbol:'د.إ',flag:'🇦🇪'},{code:'CZK',label:'كرونة تشيكية',symbol:'Kč',flag:'🇨🇿'},{code:'EGP',label:'جنيه مصري',symbol:'ج.م',flag:'🇪🇬'},{code:'INR',label:'روبية هندية',symbol:'₹',flag:'🇮🇳'},{code:'KWD',label:'دينار كويتي',symbol:'د.ك',flag:'🇰🇼'},{code:'QAR',label:'ريال قطري',symbol:'ر.ق',flag:'🇶🇦'},{code:'EUR',label:'يورو',symbol:'€',flag:'🇪🇺'}];
const formatDisplayMoney=(amount)=>{const rate=Number(currencyRates[displayCurrency]||0);const fallback=displayCurrency==='USD'?1/Number(pricingSettings.usd_egp_rate||55.25):0;const safeRate=rate||fallback;const option=currencyOptions.find(item=>item.code===displayCurrency)||currencyOptions[0];if(!safeRate)return Number(amount||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' EGP';return (Number(amount||0)*safeRate).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+option.code;};
useEffect(()=>{let active=true;fetch('https://open.er-api.com/v6/latest/EGP').then(response=>response.json()).then(data=>{if(active&&data?.result==='success'&&data.rates)setCurrencyRates({EGP:1,...data.rates});}).catch(()=>{});return()=>{active=false;}},[]);
const [walletTransactions,setWalletTransactions]=useState([]);
const [depositRequests,setDepositRequests]=useState([]);
const [depositForm,setDepositForm]=useState({amount:'',payment_method:'Vodafone Cash',sender_name:'',customer_note:'',phone:''});
const [depositSaving,setDepositSaving]=useState(false);
const [depositSuccess,setDepositSuccess]=useState(null);
const [depositReceiptFile,setDepositReceiptFile]=useState(null);
const [depositHistoryExpanded,setDepositHistoryExpanded]=useState(false);
const [walletNumberCopied,setWalletNumberCopied]=useState(false);
const [profileEditing,setProfileEditing]=useState(false);
const [profileSaving,setProfileSaving]=useState(false);
const [profileMessage,setProfileMessage]=useState('');
const [profileForm,setProfileForm]=useState({full_name:'',phone:''});
async function copyWalletNumber(){const number=paymentSettings.vodafone_cash_number||'01031921290';try{await navigator.clipboard.writeText(number);setWalletNumberCopied(true);window.setTimeout(()=>setWalletNumberCopied(false),2200);}catch{alert('انسخ الرقم يدويًا: '+number);}}
function startProfileEdit(){setProfileForm({full_name:customerName,phone:user?.phone||user?.user_metadata?.phone||user?.user_metadata?.phone_number||user?.user_metadata?.mobile||''});setProfileMessage('');setProfileEditing(true);}
async function saveCustomerProfile(e){e.preventDefault();if(!supabase||!user)return;setProfileSaving(true);setProfileMessage('');const metadata={...(user.user_metadata||{}),full_name:profileForm.full_name.trim(),phone:profileForm.phone.trim()};const {data,error}=await supabase.auth.updateUser({data:metadata});setProfileSaving(false);if(error){setProfileMessage('تعذر حفظ البيانات. حاول مرة أخرى.');return;}setUser(data.user);setProfileEditing(false);setProfileMessage('تم تحديث بيانات حسابك بنجاح.');}
const customerName = user ? (user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.display_name || user.email?.split('@')[0] || 'عميلنا') : '';
const completedOrdersCount=myOrders.filter(item=>item.status==='completed').length;
const totalCustomerSpend=myOrders.filter(item=>item.status==='completed').reduce((sum,item)=>sum+Number(String(item.price_label||'').replace(/[^0-9.]/g,'')),0);
const memberTiers=[{name:'عضو جديد',min:0,next:1000},{name:'برونزي',min:1000,next:5000},{name:'فضي',min:5000,next:15000},{name:'ذهبي',min:15000,next:30000},{name:'VIP',min:30000,next:null}];
const memberTier=[...memberTiers].reverse().find(tier=>totalCustomerSpend>=tier.min)||memberTiers[0];
const nextMemberTier=memberTiers[memberTiers.indexOf(memberTier)+1]||null;
const memberDiscountRate=totalCustomerSpend>=30000?2:totalCustomerSpend>=15000?1.5:totalCustomerSpend>=5000?1:totalCustomerSpend>=1000?0.5:0;
const memberProgress=nextMemberTier?Math.min(100,Math.max(0,((totalCustomerSpend-memberTier.min)/(nextMemberTier.min-memberTier.min))*100)):100;
const recentCustomerOrders=myOrders.slice(0,3);
const adminCustomers=Object.values(adminOrders.reduce((groups,row)=>{const key=String(row.user_id||row.customer_phone||row.customer_name||row.id);if(!groups[key])groups[key]={key,user_id:row.user_id,name:row.customer_name||'عميل بدون اسم',phone:row.customer_phone||'—',orders:[]};groups[key].orders.push(row);return groups;},{})).sort((a,b)=>b.orders.length-a.orders.length);
const visibleAdminCustomers=adminCustomers.filter(customer=>[customer.name,customer.phone,customer.user_id].some(value=>String(value||'').toLowerCase().includes(customerSearch.trim().toLowerCase())));
const HAMO_PRIORITY_SERVICE_ID='1606';
const HAMO_PRIORITY_CATEGORY='متابعين فيسبوك [ بدون نقص ]  رخيصة جدا🔥';
const manualPlatformServices=useMemo(()=>servicesData.filter(x=>!x.provider&&x.active&&providerModalCategory!=='all'&&getProviderPlatform(x)===providerModalCategory&&!(providerModalCategory==='tiktok'&&/coin|عملة|عملات|كوينز|شحن عملات/i.test([x.name,x.package_name,x.description].filter(Boolean).join(' ')))).sort((a,b)=>Number(a.sort_order||0)-Number(b.sort_order||0)),[servicesData,providerModalCategory]);
const cheapestSupplierCategory=useMemo(()=>{const byCategory=new Map();servicesData.filter(x=>x.provider==='smmfedex'&&x.active&&Number(x.price)>0&&(providerModalCategory==='all'||getProviderPlatform(x)===providerModalCategory)&&!(providerModalCategory==='tiktok'&&/coin|عملة|عملات|كوينز|شحن عملات/i.test([x.name,x.package_name,x.category,x.provider_category].filter(Boolean).join(' ')))).forEach(x=>{const name=String(x.provider_category||'').trim();if(!name)return;const price=Number(x.price);if(!byCategory.has(name)||price<byCategory.get(name))byCategory.set(name,price);});return [...byCategory.entries()].sort((a,b)=>a[1]-b[1])[0]?.[0]||'';},[servicesData,providerModalCategory]);
const filteredProviderServices=useMemo(()=>{const terms=providerDebouncedSearch.trim().toLocaleLowerCase().split(/\\s+/).filter(Boolean);let items=servicesData.filter(x=>x.provider==='smmfedex'&&x.active&&Number(x.price)>0).filter(x=>{const t=[x.name,x.package_name,x.category,x.provider_category,x.description,x.service_code,x.provider_service_id,x.id].filter(Boolean).join(' ').toLocaleLowerCase();return (providerModalCategory==='all'||(Boolean(providerModalCategory)&&getProviderPlatform(x)===providerModalCategory))&&!(providerModalCategory==='tiktok'&&/coin|عملة|عملات|كوينز|شحن عملات/i.test(t))&&(providerSubcategory==='all'||providerSubcategory==='__offers__'||(providerSubcategory==='__cheapest__'?String(x.provider_category||'').trim()===cheapestSupplierCategory:String(x.provider_category||'').trim()===providerSubcategory))&&terms.every(term=>t.includes(term));});items.sort((a,b)=>Number(String(b.provider_service_id||'')==='1606')-Number(String(a.provider_service_id||'')==='1606'));if(providerSubcategory==='__offers__'||providerSubcategory==='__cheapest__')items=items.sort((a,b)=>Number(a.price)-Number(b.price));if(providerSubcategory==='__offers__')items=items.slice(0,30);return items;},[servicesData,providerModalCategory,providerSubcategory,providerDebouncedSearch]);
const providerSupplierCategories=useMemo(()=>{const names=new Set();servicesData.filter(x=>x.provider==='smmfedex'&&x.active&&Number(x.price)>0&&(providerModalCategory==='all'||getProviderPlatform(x)===providerModalCategory)&&!(providerModalCategory==='tiktok'&&/coin|عملة|عملات|كوينز|شحن عملات/i.test([x.name,x.package_name,x.category,x.provider_category].filter(Boolean).join(' ')))).forEach(x=>{const name=String(x.provider_category||'').trim();if(name)names.add(name);});return [...names].sort((a,b)=>a.localeCompare(b,'ar'));},[servicesData,providerModalCategory]);

useEffect(()=>{if((providerSubcategory==='__offers__'||providerSubcategory==='__cheapest__')&&!providerDetail&&filteredProviderServices.length){const cheapest=filteredProviderServices[0];setProviderDetail(cheapest);setProviderDetailQuantity(String(cheapest.provider_min||1));setProviderDetailLink('');}},[providerSubcategory,providerModalCategory,filteredProviderServices,providerDetail]);
useEffect(()=>{const timer=window.setTimeout(()=>setProviderDebouncedSearch(providerModalSearch),180);return()=>window.clearTimeout(timer);},[providerModalSearch]);
useEffect(()=>{const query=providerDebouncedSearch.trim();if(!/^[0-9]+$/.test(query)||!filteredProviderServices.length)return;const exact=filteredProviderServices.filter(item=>[item.service_code,item.provider_service_id,item.id].some(value=>String(value??'').trim()===query));if(exact.length!==1)return;const match=exact[0];const platform=getProviderPlatform(match);if(platform&&platform!==providerModalCategory){setProviderModalCategory(platform);setProviderSubcategory('all');}if(String(providerDetail?.id??'')===String(match.id))return;setProviderDetail(match);setProviderDetailQuantity(String(match.provider_min||1));setProviderDetailLink('');setSmmDropdownOpen('services-collapsed');},[providerDebouncedSearch,providerModalCategory,filteredProviderServices,providerDetail?.id]);

useEffect(() => {
  if (!supabaseReady) return;
  if (!isSupabaseConfigured || !supabase) { setAuthResolved(true); return; }
  let active=true;
  const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
    if(!active)return;
    // INITIAL_SESSION is emitted after Supabase has restored storage and processed
    // any OAuth callback URL. Treat it as the single source of truth on page load.
    if(event==='INITIAL_SESSION'||event==='SIGNED_IN'||event==='TOKEN_REFRESHED'||event==='USER_UPDATED'||event==='PASSWORD_RECOVERY'){
      setUser(session?.user ?? null);
      setAuthResolved(true);
    } else if(event==='SIGNED_OUT'){
      setUser(null);
      setAuthResolved(true);
    }
  });
  return () => { active=false; listener.subscription.unsubscribe(); };
}, [supabaseReady]);

useEffect(() => { if (!user || !supabase) { setMyOrders([]); setIsAdmin(false); setAdminRole(null); return; } let active=true; setOrdersLoading(true); supabase.from('store_orders').select('id,order_number,service,package_name,price_label,status,created_at,quantity,provider,provider_service_id,provider_order_id,provider_status,provider_charge,provider_currency,provider_remains,provider_start_count,provider_checked_at,provider_submitted_at,automation_status,account_identifier,refill_action_status,cancel_action_status,refill_action_message,cancel_action_message').eq('user_id',user.id).or('provider.is.null,provider.neq.drd3m').order('created_at',{ascending:false}).limit(50).then(({data,error})=>{ if(active){ if(!error) setMyOrders(data||[]); else console.error('Customer orders load failed:',error); setOrdersLoading(false); }}); supabase.from('store_orders').select('id',{count:'exact',head:true}).eq('user_id',user.id).or('provider.is.null,provider.neq.drd3m').then(({count,error})=>{if(active&&!error)setPersonalOrderCount(Number(count)||0);}); supabase.from('store_admins').select('user_id,role').eq('user_id',user.id).maybeSingle().then(({data,error})=>{if(active){setIsAdmin(!error&&Boolean(data));setAdminRole(!error&&data?data.role:null);}}); return ()=>{active=false}; },[user,ordersRefresh,supabaseReady]);
useEffect(()=>{if(!isAdmin||!supabase)return;let active=true;setAdminLoading(true);supabase.from('store_orders').select('*').or('provider.is.null,provider.neq.drd3m').order('created_at',{ascending:false}).limit(200).then(({data,error})=>{if(active){if(!error)setAdminOrders(data||[]);setAdminLoading(false);}});return()=>{active=false};},[isAdmin,activeView,supabaseReady,adminRefresh]);
useEffect(()=>{if(!isAdmin||!supabase)return;let active=true,busy=false;const syncAdminSupplierOrders=async()=>{if(busy)return;busy=true;try{const {data:sessionData}=await supabase.auth.getSession();const token=sessionData?.session?.access_token;if(!token)return;const response=await fetch('https://hamo-store-api.onrender.com/smmfedex/admin-status',{method:'POST',headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json'},body:'{}'});if(!response.ok){const result=await response.json().catch(()=>({}));throw new Error(result?.error||'تعذر مزامنة حالات المورد');}if(active)setAdminRefresh(value=>value+1);}catch(error){console.warn('Admin supplier status sync failed:',error.message);}finally{busy=false;}};syncAdminSupplierOrders();const timer=window.setInterval(syncAdminSupplierOrders,45000);return()=>{active=false;window.clearInterval(timer);};},[isAdmin,supabaseReady]);
useEffect(()=>{if(isAdmin&&(activeView==='account'||activeView==='store')&&supabaseReady)loadAdminSupplierBalance();},[isAdmin,activeView,supabaseReady,user]);
const PROVIDER_PAGE_SIZE=100;
async function fetchInitialStoreServices(){const {data:storeRows,error:storeError}=await supabase.from('store_services').select('*').or('provider.is.null,provider.neq.drd3m').order('sort_order',{ascending:true});if(storeError)throw storeError;return {rows:storeRows||[],firstProviderCount:0};}
async function fetchRemainingProviderServices(onBatch){const pageSize=1000;let from=1000;while(from<20000){const starts=[from,from+pageSize,from+pageSize*2,from+pageSize*3];const pages=await Promise.all(starts.map(start=>supabase.rpc('get_public_smm_services_v2').range(start,start+pageSize-1)));let done=false;for(let i=0;i<pages.length;i++){const {data,error}=pages[i];if(error)throw error;const page=data||[];if(page.length)onBatch(page);if(page.length<pageSize){done=true;break;}}if(done)break;from+=pageSize*4;}}
async function loadMoreProviderServices(){setProviderHasMore(false);}
async function loadStoreServices(){if(!supabase){setServicesLoading(false);setServicesError(true);return;}setServicesLoading(true);setServicesError(false);try{const result=await fetchInitialStoreServices();setServicesData(result.rows);setProviderHasMore(result.hasMore);}catch(error){setServicesError(true);}finally{setServicesLoading(false);}}
useEffect(()=>{let active=true;if(!supabaseReady)return;if(!supabase){setServicesLoading(false);setServicesError(true);return;}setServicesLoading(true);setServicesError(false);setServicesData([]);fetchInitialStoreServices().then(result=>{if(!active)return;setServicesData(result.rows);setProviderHasMore(false);setServicesLoading(false);}).catch(error=>{console.error('Store catalogue initial load failed:',error);if(active){setServicesError(true);setServicesLoading(false);}});return()=>{active=false};},[supabaseReady,servicesRefresh]);

useEffect(()=>{if(!user||!supabase){setUnreadSupportCount(0);return;}let active=true;supabase.from('store_support_notifications').select('id',{count:'exact',head:true}).is('read_at',null).then(({count,error})=>{if(active&&!error)setUnreadSupportCount(count||0);});return()=>{active=false};},[user,activeView,supabaseReady]);
useEffect(()=>{
 if(!user||!isAdmin||!supabase){setAdminDepositToast(null);return;}
 let active=true;
 const channel=supabase.channel('hamo-admin-deposit-alerts-'+user.id)
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'store_admin_deposit_notifications'},payload=>{
   if(!active)return;
   setAdminDepositToast(payload.new||{});
   if(activeView==='admin'&&adminTab==='deposits')loadAdminDepositRequests();
  }).subscribe();
 return()=>{active=false;supabase.removeChannel(channel);};
},[user,isAdmin,activeView,adminTab,supabaseReady]);
useEffect(()=>{
 if(!user||!isAdmin||!supabase){setAdminOrderToast(null);return;}
 let active=true;
 const channel=supabase.channel('hamo-admin-order-alerts-'+user.id)
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'store_admin_order_notifications'},payload=>{
   if(!active)return;
   setAdminOrderToast(payload.new||{});
   if(activeView==='admin')setAdminRefresh(value=>value+1);
  }).subscribe();
 return()=>{active=false;supabase.removeChannel(channel);};
},[user,isAdmin,activeView,supabaseReady]);
useEffect(()=>{
 if(!user||!supabase){setWalletNotifications([]);setUnreadWalletCount(0);setWalletCreditToast(null);return;}
 let active=true;
 const loadWalletNotifications=async()=>{const {data,error}=await supabase.from('store_wallet_notifications').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30);if(active&&!error){setWalletNotifications(data||[]);setUnreadWalletCount((data||[]).filter(item=>!item.read_at).length);}};
 loadWalletNotifications();
 const channel=supabase.channel('hamo-wallet-notifications-'+user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'store_wallet_notifications',filter:'user_id=eq.'+user.id},payload=>{
  if(!active)return;
  const item=payload.new;setWalletNotifications(rows=>[item,...rows.filter(row=>row.id!==item.id)].slice(0,30));setUnreadWalletCount(count=>count+1);setWalletCreditToast(item);
  supabase.from('store_wallet_transactions').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100).then(({data,error})=>{if(active&&!error){setWalletTransactions(data||[]);setWalletBalance((data||[]).reduce((sum,row)=>sum+Number(row.amount),0));}});
 }).subscribe();
 return()=>{active=false;supabase.removeChannel(channel);};
},[user,supabaseReady]);
useEffect(()=>{if(!user||!supabase||activeView!=='wallet'||!unreadWalletCount)return;const unread=walletNotifications.filter(item=>!item.read_at).map(item=>item.id);if(!unread.length)return;supabase.from('store_wallet_notifications').update({read_at:new Date().toISOString()}).in('id',unread).then(({error})=>{if(!error){setWalletNotifications(rows=>rows.map(item=>unread.includes(item.id)?{...item,read_at:new Date().toISOString()}:item));setUnreadWalletCount(0);}});},[user,activeView,walletNotifications.length,supabaseReady]);

useEffect(()=>{if(!user||!supabase){setWalletBalance(0);setWalletTransactions([]);setDepositRequests([]);return;}let active=true;
Promise.all([supabase.from('store_wallet_transactions').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100),supabase.from('store_deposits').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100)]).then(([ledger,deposits])=>{if(!active)return;if(!ledger.error){setWalletTransactions(ledger.data||[]);setWalletBalance((ledger.data||[]).reduce((sum,row)=>sum+Number(row.amount),0));}if(!deposits.error)setDepositRequests(deposits.data||[]);});
return()=>{active=false};},[user,supabaseReady]);

function printWalletInvoice(tx){const linkedDeposit=depositRequests.find(dep=>String(dep.id)===String(tx.reference_id)||String(dep.id)===String(tx.deposit_id));const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));const invoiceId=String(tx.reference_id||tx.id||'').slice(-8).toUpperCase();const date=new Date(tx.created_at||Date.now()).toLocaleString('ar-EG');const amount=Number(tx.amount||0).toFixed(2);const method=linkedDeposit?.payment_method||tx.payment_method||'تحويل رصيد';const customer=customerName||user?.email||'عميل HAMO STORE';const win=window.open('','_blank','width=760,height=900');if(!win){alert('اسمح بفتح النوافذ المنبثقة لتحميل الفاتورة.');return;}win.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>فاتورة HAMO STORE - ${escapeHtml(invoiceId)}</title><style>*{box-sizing:border-box}body{margin:0;padding:32px;background:#f4f1e9;color:#211d15;font-family:Tahoma,Arial,sans-serif}.invoice{max-width:680px;margin:20px auto;background:#fff;padding:36px;border:1px solid #d8c28f;border-radius:18px}.brand{font-size:26px;font-weight:900;color:#9b7228;letter-spacing:1px}.subtitle{color:#777;margin:8px 0 28px}.title{font-size:22px;margin:0 0 8px}.status{display:inline-block;padding:7px 13px;background:#e9f8ef;color:#16834d;border-radius:20px;font-size:13px;font-weight:bold;margin:10px 0 24px}.row{display:flex;justify-content:space-between;gap:16px;padding:16px 0;border-bottom:1px solid #eee}.row span{color:#777}.row strong{max-width:60%;text-align:left;overflow-wrap:anywhere}.total{margin-top:22px;padding:20px;background:#fbf4e4;border:1px solid #e5cf98;border-radius:12px;display:flex;justify-content:space-between;align-items:center}.total strong{font-size:24px;color:#91651c}.foot{margin-top:30px;text-align:center;color:#888;font-size:12px;line-height:1.8}.actions{text-align:center;margin:18px}.actions button{border:0;border-radius:10px;padding:13px 24px;background:#b88732;color:#fff;font-weight:bold;font-size:15px}@media print{body{padding:0;background:#fff}.invoice{margin:0 auto;border:0;border-radius:0}.actions{display:none}}</style></head><body><main class="invoice"><div class="brand">HAMO STORE</div><div class="subtitle">YOUR DIGITAL MARKET · إيصال إضافة رصيد</div><h1 class="title">فاتورة شحن المحفظة</h1><div class="status">تم اعتماد الإيداع وإضافة الرصيد</div><div class="row"><span>رقم العملية</span><strong>#${escapeHtml(invoiceId)}</strong></div><div class="row"><span>التاريخ</span><strong>${escapeHtml(date)}</strong></div><div class="row"><span>اسم العميل</span><strong>${escapeHtml(customer)}</strong></div><div class="row"><span>طريقة الدفع</span><strong>${escapeHtml(method)}</strong></div><div class="total"><span>المبلغ المضاف</span><strong>${escapeHtml(amount)} جنيه مصري</strong></div><div class="foot">هذه الفاتورة صادرة إلكترونيًا من HAMO STORE<br>شكرًا لثقتك بنا · www.hamo-store.com</div></main><div class="actions"><button onclick="window.print()">تحميل / حفظ PDF</button></div><script>window.onload=()=>setTimeout(()=>window.print(),350)</script></body></html>`);win.document.close();}
async function startPaymobCheckout(e){e.preventDefault();if(!user||!supabase)return;const amount=Number(depositForm.amount);if(!Number.isFinite(amount)||amount<10){alert('الحد الأدنى للدفع عبر Paymob هو 10 جنيه.');return;}setDepositSaving(true);const phone=depositForm.phone||user.phone||user.user_metadata?.phone||user.user_metadata?.phone_number||user.user_metadata?.mobile||'';const {data,error}=await supabase.functions.invoke('paymob-create-intention',{body:{amount,phone}});setDepositSaving(false);if(error||!data?.success||!data?.checkout_url){alert(data?.error||error?.message||'تعذر بدء الدفع عبر Paymob. حاول مرة أخرى.');return;}window.location.assign(data.checkout_url);}
async function submitDeposit(e){
e.preventDefault();
if(!user||!supabase)return;
const requiresReceipt=depositForm.payment_method!=='Vodafone Cash';
if(requiresReceipt&&!depositReceiptFile){alert('ارفع صورة أو PDF لإيصال التحويل أولاً.');return;}
if(requiresReceipt&&depositReceiptFile.size>5*1024*1024){alert('حجم الإيصال يجب ألا يتجاوز 5 ميجابايت.');return;}
const allowed=['image/jpeg','image/png','image/webp','application/pdf'];
if(requiresReceipt&&depositReceiptFile&&!allowed.includes(depositReceiptFile.type)){alert('الملفات المسموحة: JPG أو PNG أو WEBP أو PDF.');return;}
setDepositSaving(true);
let receiptPath=null;
if(requiresReceipt&&depositReceiptFile){
  const ext=depositReceiptFile.type==='application/pdf'?'pdf':depositReceiptFile.type==='image/png'?'png':depositReceiptFile.type==='image/webp'?'webp':'jpg';
  receiptPath=user.id+'/'+crypto.randomUUID()+'.'+ext;
  const {error:uploadError}=await supabase.storage.from('wallet-receipts').upload(receiptPath,depositReceiptFile,{contentType:depositReceiptFile.type,upsert:false});
  if(uploadError){setDepositSaving(false);alert('تعذر رفع الإيصال: '+uploadError.message);return;}
}
const {data:createdDeposit,error}=await supabase.from('store_deposits').insert({...depositForm,user_id:user.id,amount:Number(depositForm.amount),receipt_path:receiptPath}).select('id,amount,payment_method,created_at,status').single();
if(error){
  if(receiptPath)await supabase.storage.from('wallet-receipts').remove([receiptPath]);
  setDepositSaving(false);
  alert('تعذر إرسال طلب الإيداع: '+error.message);
  return;
}
setDepositSaving(false);
setDepositReceiptFile(null);
setDepositForm({amount:'',payment_method:'Vodafone Cash',sender_name:'',customer_note:'',phone:''});
setDepositSuccess(createdDeposit);
setDepositRequests(rows=>[createdDeposit,...rows]);
setActiveView('wallet');
window.setTimeout(()=>document.querySelector('.wallet-deposit-success')?.scrollIntoView({behavior:'smooth',block:'center'}),120);
}
async function openDepositReceipt(path){if(!isAdmin||!path||!supabase)return;const {data,error}=await supabase.storage.from('wallet-receipts').createSignedUrl(path,300);if(error||!data?.signedUrl){alert('تعذر فتح إيصال التحويل: '+(error?.message||'رابط غير متاح'));return;}window.open(data.signedUrl,'_blank','noopener,noreferrer');}
async function loadAdminDepositRequests(){if(!isAdmin||!supabase)return;const {data,error}=await supabase.rpc('admin_list_store_deposits');if(error){alert('تعذر تحميل طلبات الإيداع: '+error.message);return;}setDepositRequests(data||[]);}
useEffect(()=>{if(isAdmin&&activeView==='admin'&&adminTab==='deposits')loadAdminDepositRequests();},[isAdmin,activeView,adminTab,supabaseReady]);
async function reviewDeposit(id,approve){
const {error}=await supabase.rpc('review_store_deposit',{p_deposit_id:id,p_approve:approve,p_admin_note:null});if(error){alert('تعذر مراجعة الإيداع: '+error.message);return;}await loadAdminDepositRequests();}
async function loadRegisteredCustomers(){
  if(!isAdmin||!supabase)return;
  setRegisteredCustomersLoading(true);
  setRegisteredCustomersError('');
  try{
    const [
      {data,error},
      {data:balanceRows,error:balanceError},
      {data:spendingRows,error:spendingError}
    ]=await Promise.all([
      supabase.rpc('admin_list_registered_customers'),
      supabase.rpc('admin_list_customer_wallet_balances'),
      supabase.rpc('admin_list_customer_spending')
    ]);
    if(error)throw error;
    if(balanceError)throw balanceError;
    if(spendingError)throw spendingError;
    const balances=new Map((balanceRows||[]).map(row=>[row.user_id,Number(row.balance)||0]));
    const spending=new Map((spendingRows||[]).map(row=>[row.user_id,{
      total_spent:Number(row.total_spent)||0,
      completed_orders:Number(row.completed_orders)||0,
      last_purchase_at:row.last_purchase_at||null
    }]));
    setRegisteredCustomers((Array.isArray(data)?data:[]).map(customer=>({
      ...customer,
      wallet_balance:balances.get(customer.user_id)||0,
      ...(spending.get(customer.user_id)||{total_spent:0,completed_orders:0,last_purchase_at:null})
    })));
  }catch(error){
    setRegisteredCustomersError('تعذر تحديث بيانات العملاء والأرصدة: '+(error?.message||'خطأ غير معروف'));
  }finally{
    setRegisteredCustomersLoading(false);
  }
}
async function addCustomerWalletCredit(userId,amount){
  if(!isAdmin||!supabase)return {error:'يجب تسجيل الدخول بحساب الإدارة.'};
  const {error}=await supabase.rpc('admin_add_store_wallet_credit',{p_user_id:userId,p_amount:amount,p_description:'إضافة رصيد يدوية من لوحة الإدارة'});
  if(error)return {error:'تعذرت إضافة الرصيد: '+error.message};
  await loadRegisteredCustomers();
  return {error:null};
}
async function deductCustomerWalletBalance(userId,amount){
  if(!isAdmin||!supabase)return {error:'يجب تسجيل الدخول بحساب الإدارة.'};
  const {error}=await supabase.rpc('admin_deduct_store_wallet_balance',{p_user_id:userId,p_amount:amount,p_description:'خصم رصيد يدوي من لوحة الإدارة'});
  if(error)return {error:'تعذر خصم الرصيد: '+error.message};
  await loadRegisteredCustomers();
  return {error:null};
}

useEffect(()=>{if(isAdmin&&activeView==='admin')loadRegisteredCustomers();},[isAdmin,activeView,supabaseReady]);
async function loadResellerApplications(){if(!isAdmin||!supabase)return;setResellerLoading(true);setResellerError('');const {data,error}=await supabase.functions.invoke('reseller-management',{body:{action:'admin_list'}});setResellerLoading(false);if(error||data?.error){setResellerError(data?.error||error?.message||'تعذر تحميل طلبات الموزعين.');return;}setResellerApplications(data?.applications||[]);}
async function reviewResellerApplication(item,status){if(!isAdmin||!item?.id||!['approved','rejected'].includes(status))return;const actionLabel=status==='approved'?'اعتماد':'رفض';if(!window.confirm(`تأكيد ${actionLabel} طلب الموزع ${item.display_name}؟`))return;setResellerReviewingId(item.id);setResellerError('');const {data,error}=await supabase.functions.invoke('reseller-management',{body:{action:'admin_review',reseller_id:item.id,status}});setResellerReviewingId('');if(error||data?.error){setResellerError(data?.error||error?.message||'تعذرت مراجعة الطلب.');return;}await loadResellerApplications();}
useEffect(()=>{if(isAdmin&&activeView==='admin'&&adminTab==='resellers')loadResellerApplications();},[isAdmin,activeView,adminTab,supabaseReady]);
async function refreshCoupons(){const {data,error}=await supabase.from('store_coupons').select('*').order('created_at',{ascending:false});if(error){setCouponError('شغّل تحديث قاعدة البيانات 007 أولاً.');return;}setCoupons(data||[]);setCouponError('');}
async function saveCoupon(e){e.preventDefault();if(!isAdmin)return;setCouponSaving(true);setCouponError('');const payload={code:couponForm.code.trim().toUpperCase(),discount_type:couponForm.discount_type,discount_value:Number(couponForm.discount_value),min_order:Number(couponForm.min_order||0),max_uses:couponForm.max_uses?Number(couponForm.max_uses):null,expires_at:couponForm.expires_at?new Date(couponForm.expires_at).toISOString():null};const {error}=await supabase.from('store_coupons').insert(payload);setCouponSaving(false);if(error){setCouponError(error.message.includes('store_coupons')?'شغّل تحديث قاعدة البيانات 007 أولاً.':'تعذر إنشاء الكوبون: '+error.message);return;}setCouponForm({code:'',discount_type:'percent',discount_value:'10',min_order:'0',max_uses:'',expires_at:''});await refreshCoupons();}
async function toggleCoupon(item){const {error}=await supabase.from('store_coupons').update({active:!item.active}).eq('id',item.id);if(error){setCouponError('تعذر تغيير حالة الكوبون: '+error.message);return;}await refreshCoupons();}
async function deleteCoupon(item){if(!confirm('متأكد من حذف الكوبون؟'))return;const {error}=await supabase.from('store_coupons').delete().eq('id',item.id);if(error){setCouponError('تعذر حذف الكوبون: '+error.message);return;}await refreshCoupons();}
useEffect(()=>{if(activeView!=='wallet'||!supabase)return;let active=true;Promise.all([supabase.from('store_pricing_settings').select('usd_egp_rate,p2p_rate').eq('id',true).maybeSingle(),supabase.from('store_payment_settings').select('vodafone_cash_number,instapay_address,instapay_payment_url').eq('id',true).maybeSingle()]).then(([pricing,payments])=>{if(!active)return;if(!pricing.error&&pricing.data)setPricingSettings(prev=>({...prev,usd_egp_rate:String(pricing.data.usd_egp_rate??pricing.data.p2p_rate??prev.usd_egp_rate)}));if(!payments.error&&payments.data)setPaymentSettings(prev=>({...prev,...payments.data}));});return()=>{active=false};},[activeView,supabaseReady]);
async function loadPricingSettings(){const {data,error}=await supabase.from('store_pricing_settings').select('*').eq('id',true).maybeSingle();if(!error&&data){setPricingSettings({...data,margin_percent:String(data.margin_percent),service_margin_percent:String(data.service_margin_percent??10),usd_egp_rate:String(data.usd_egp_rate??data.p2p_rate??55.25)});}}
async function loadPaymentSettings(){if(!supabase)return;setPaymentSettingsMessage('');const {data,error}=await supabase.from('store_payment_settings').select('vodafone_cash_number,instapay_address,instapay_payment_url').eq('id',true).maybeSingle();if(error){setPaymentSettingsMessage('تعذر تحميل بيانات الدفع: '+error.message);return;}if(data)setPaymentSettings(prev=>({...prev,...data}));}
async function savePaymentSettings(){if(!supabase||!isAdmin)return;const vodafone=String(paymentSettings.vodafone_cash_number||'').trim();const insta=String(paymentSettings.instapay_address||'').trim();const url=String(paymentSettings.instapay_payment_url||'').trim();if(vodafone.length<8||vodafone.length>20){setPaymentSettingsMessage('اكتب رقم فودافون كاش صحيحًا.');return;}if(insta.length<3||insta.length>120){setPaymentSettingsMessage('اكتب عنوان InstaPay صحيحًا.');return;}if(url&&!/^https:\/\//i.test(url)){setPaymentSettingsMessage('رابط InstaPay يجب أن يبدأ بـ https://');return;}setPaymentSettingsSaving(true);setPaymentSettingsMessage('');const {error}=await supabase.from('store_payment_settings').update({vodafone_cash_number:vodafone,instapay_address:insta,instapay_payment_url:url,updated_at:new Date().toISOString()}).eq('id',true);setPaymentSettingsSaving(false);if(error){setPaymentSettingsMessage('تعذر حفظ بيانات الدفع: '+error.message);return;}setPaymentSettingsMessage('تم حفظ بيانات الدفع بنجاح.');}
async function callStaffManager(payload){
 const {data,error}=await supabase.functions.invoke('manage-store-staff',{body:payload});
 if(error)throw new Error(error.message||'تعذر الاتصال بخدمة إدارة المشرفين.');
 if(data?.error)throw new Error(data.error);
 return data;
}
async function loadStaffMembers(){
 if(!supabase||adminRole!=='manager')return;
 setStaffLoading(true);setStaffError('');setStaffMessage('');
 try{const data=await callStaffManager({action:'list'});setStaffMembers(data.members||[]);}
 catch(error){setStaffError(error.message||'تعذر تحميل فريق الإدارة.');}
 finally{setStaffLoading(false);}
}
async function saveStaffMember(event){
 event?.preventDefault?.();
 if(!supabase||adminRole!=='manager')return;
 setStaffSaving(true);setStaffError('');setStaffMessage('');
 try{const data=await callStaffManager({action:'add',email:staffEmail,role:staffRole});setStaffMessage(data.message||'تم حفظ الصلاحية.');setStaffEmail('');await loadStaffMembers();}
 catch(error){setStaffError(error.message||'تعذر حفظ الصلاحية.');}
 finally{setStaffSaving(false);}
}
async function removeStaffMember(userId){
 if(!supabase||adminRole!=='manager'||!userId)return;
 if(!window.confirm('هل تريد إزالة صلاحية الإدارة من هذا الحساب؟'))return;
 setStaffSaving(true);setStaffError('');setStaffMessage('');
 try{const data=await callStaffManager({action:'remove',userId});setStaffMessage(data.message||'تمت إزالة الصلاحية.');await loadStaffMembers();}
 catch(error){setStaffError(error.message||'تعذر إزالة الصلاحية.');}
 finally{setStaffSaving(false);}
}
async function loadAdminSupplierBalance(){
 if(!supabase||!user||!isAdmin)return;
 setAdminSupplierBalanceLoading(true);setAdminSupplierBalanceError('');
 try{
  const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
  const token=sessionData?.session?.access_token;
  if(sessionError||!token)throw new Error('انتهت جلسة الإدارة. سجّل الدخول مرة أخرى.');
  const [response,settingsResult]=await Promise.all([
   fetch('https://hamo-store-api.onrender.com/balance',{headers:{Authorization:'Bearer '+token,Accept:'application/json'}}),
   supabase.from('store_pricing_settings').select('usd_egp_rate,p2p_rate').eq('id',true).maybeSingle()
  ]);
  const data=await response.json();
  if(!response.ok||data?.error||data?.balance==null||!Number.isFinite(Number(data.balance)))throw new Error(data?.error||'تعذر قراءة رصيد المورد حالياً.');
  if(settingsResult.error)throw new Error('تم جلب رصيد المورد، لكن تعذر قراءة سعر التحويل من إعدادات المتجر.');
  const currency=String(data.currency||'USD').toUpperCase();
  const rate=Number(settingsResult.data?.usd_egp_rate??settingsResult.data?.p2p_rate??pricingSettings.usd_egp_rate??pricingSettings.p2p_rate??55.25);
  if(currency==='USD'&&(!Number.isFinite(rate)||rate<=0))throw new Error('سعر تحويل الدولار إلى الجنيه غير مضبوط.');
  const amount=Number(data.balance);
  setAdminSupplierBalance({sourceAmount:amount,currency,exchangeRate:rate,amountEgp:currency==='USD'?amount*rate:amount,checkedAt:new Date().toISOString()});
 }catch(error){setAdminSupplierBalanceError(error?.message||'تعذر تحديث رصيد المورد.');}
 finally{setAdminSupplierBalanceLoading(false);}
}
async function repriceSmmFedexServices(){if(!supabase||!isAdmin)return;const usdRate=Number(pricingSettings.usd_egp_rate||pricingSettings.p2p_rate||55.25);const margin=Math.max(0,Math.min(500,Number(pricingSettings.service_margin_percent)||0));if(!Number.isFinite(usdRate)||usdRate<1||usdRate>500){setUsdRateMessage('أدخل سعر دولار صحيحاً واحفظه أولاً.');return;}setSmmFedexLoading(true);setSmmFedexError('');try{const {data,error}=await supabase.from('store_services').select('id,provider_rate').eq('provider','smmfedex').eq('active',true);if(error)throw error;const rows=(data||[]).filter(x=>Number.isFinite(Number(x.provider_rate))&&Number(x.provider_rate)>0);if(!rows.length)throw new Error('لا توجد خدمات منشورة بسعر مورد محفوظ لإعادة تسعيرها.');for(let i=0;i<rows.length;i+=100){const batch=rows.slice(i,i+100);const updates=await Promise.all(batch.map(x=>supabase.from('store_services').update({price:Number((Number(x.provider_rate)*usdRate*(1+margin/100)).toFixed(2))}).eq('id',x.id)));const failed=updates.find(x=>x.error);if(failed)throw failed.error;}setSmmFedexError('');alert('تم تحديث أسعار '+rows.length+' خدمة بالجنيه. سعر الدولار '+usdRate+' · هامش الربح '+margin+'%.');await refreshServices();}catch(error){setSmmFedexError('تعذرت إعادة التسعير: '+(error?.message||'خطأ غير معروف'));}finally{setSmmFedexLoading(false);}}
async function saveServiceMargin(value){const margin=Number(value);if(!Number.isFinite(margin)||margin<0||margin>500){setSmmFedexError('هامش ربح الخدمات يجب أن يكون بين 0 و500%.');return;}setSmmFedexLoading(true);setSmmFedexError('');const {error}=await supabase.from('store_pricing_settings').update({service_margin_percent:margin,updated_at:new Date().toISOString()}).eq('id',true);setSmmFedexLoading(false);if(error){setSmmFedexError('تعذر حفظ هامش ربح الخدمات: '+error.message);return;}setPricingSettings(prev=>({...prev,service_margin_percent:String(margin)}));setSmmFedexError('');alert('تم حفظ هامش ربح الخدمات بنجاح.');}
async function saveUsdRate(){const rate=Number(pricingSettings.usd_egp_rate);if(!Number.isFinite(rate)||rate<1||rate>500){setUsdRateMessage('أدخل سعر دولار صحيح بين 1 و500 جنيه.');return;}setUsdRateSaving(true);setUsdRateMessage('');const {error}=await supabase.from('store_pricing_settings').update({usd_egp_rate:rate,updated_at:new Date().toISOString()}).eq('id',true);setUsdRateSaving(false);if(error){setUsdRateMessage('تعذر حفظ سعر الدولار: '+error.message);return;}setPricingSettings(prev=>({...prev,usd_egp_rate:String(rate)}));setUsdRateMessage('تم حفظ سعر الدولار. استخدم زر إعادة تسعير خدمات السوشيال لتطبيق السعر الجديد.');}
async function repriceDrD3mCatalog(){setDrd3mRepriceResult('تم إيقاف تكامل المورد القديم نهائيًا.');}
async function saveDrD3mMargin(){setProviderImportMessage('تم إيقاف تكامل المورد القديم نهائيًا.');}
async function refreshBinancePricing(){if(!isAdmin||pricingLoading)return;setPricingLoading(true);setPricingMessage('');const margin=Number(pricingSettings.margin_percent);if(!Number.isFinite(margin)||margin<0||margin>300){setPricingMessage('هامش الربح لازم يكون بين 0 و300%.');setPricingLoading(false);return;}const {error:saveError}=await supabase.from('store_pricing_settings').update({margin_percent:margin,enabled:pricingSettings.enabled}).eq('id',true);if(saveError){setPricingMessage('شغّل تحديث قاعدة البيانات 011 أولاً: '+saveError.message);setPricingLoading(false);return;}const {data,error}=await supabase.functions.invoke('update-binance-p2p',{body:{}});setPricingLoading(false);if(error||data?.error){setPricingMessage('فشل تحديث سعر Binance: '+(data?.error||error?.message||'خطأ غير معروف'));await loadPricingSettings();return;}setPricingMessage('تم تحديث سعر USDT/EGP بنجاح، وتحديث '+(data.updated_services||0)+' باقة مفعّلة.');await loadPricingSettings();await refreshServices();}
async function refreshServices(){if(!supabase)return;let allRows=[],from=0;while(true){const {data,error}=await supabase.from('store_services').select('*').order('sort_order',{ascending:true}).range(from,from+999);if(error){console.error('HAMO STORE services load failed:',error);setServicesError(true);return;}const batch=data||[];allRows=allRows.concat(batch);if(batch.length<1000)break;from+=1000;}setServicesError(false);setServicesData(allRows);}
useEffect(()=>{if(supabaseReady&&isAdmin)refreshStoreServiceCategories();},[supabaseReady,isAdmin]);
async function refreshStoreServiceCategories(){if(!supabase)return;const {data,error}=await supabase.from('store_service_categories').select('*').order('sort_order',{ascending:true});if(!error)setStoreServiceCategories(data||[]);else console.error(error);}
async function saveStoreServiceCategory(payload){if(!supabase||!isAdmin)return {error:{message:'غير مصرح'}};const result=await supabase.from('store_service_categories').upsert({...payload,updated_at:new Date().toISOString()});if(!result.error)await refreshStoreServiceCategories();return result;}
async function deleteStoreServiceCategory(category){if(!supabase||!isAdmin)return {error:{message:'غير مصرح'}};if(category.is_virtual){const result=await supabase.from('store_service_categories').update({active:false}).eq('id',category.id);if(!result.error)await refreshStoreServiceCategories();return result;}const moved=await supabase.from('store_services').update({provider_category:null}).eq('provider','smmfedex').eq('provider_category',category.name);if(moved.error)return moved;const result=await supabase.from('store_service_categories').delete().eq('id',category.id);if(!result.error){await refreshStoreServiceCategories();await refreshServices();}return result;}
async function moveServiceToCategory(service,name){if(!supabase||!isAdmin)return {error:{message:'غير مصرح'}};const {error}=await supabase.from('store_services').update({provider_category:name||null}).eq('id',service.id);if(!error)await refreshServices();return {error};}

function classifyProviderService(item){const value=String(item.name||'')+' '+String(item.category||'')+' '+String(item.type||'');if(/tiktok|تيك.?توك/i.test(value))return 'tiktok';if(/instagram|insta|انستجرام|إنستجرام/i.test(value))return 'instagram';if(/facebook|فيسبوك|fb/i.test(value))return 'facebook';if(/youtube|يوتيوب/i.test(value))return 'youtube';if(/telegram|تيليجرام|تلجرام/i.test(value))return 'telegram';if(/pubg|ببجي|uc\b/i.test(value))return 'gaming';return 'other';}
const providerCategoryNames={all:'كل الأقسام',tiktok:'تيك توك',instagram:'إنستجرام',facebook:'فيسبوك',youtube:'يوتيوب',telegram:'تيليجرام',gaming:'الألعاب',other:'أخرى'};
async function loadSmmFedexData(){if(!supabase){setSmmFedexError('اتصال قاعدة البيانات غير جاهز.');return;}setSmmFedexLoading(true);setSmmFedexError('');try{const {data:sessionData,error:sessionError}=await supabase.auth.getSession();const token=sessionData?.session?.access_token;if(sessionError||!token)throw new Error('سجّل الدخول بحساب الإدارة أولاً.');const headers={Authorization:'Bearer '+token,Accept:'application/json'};const [socialResponse,allResponse,dbResponse]=await Promise.all([fetch('https://hamo-store-api.onrender.com/social-services',{headers}),fetch('https://hamo-store-api.onrender.com/all-services',{headers}),supabase.from('store_services').select('provider_service_id,name,active,provider_category,description,category').eq('provider','smmfedex')]);const services=await socialResponse.json();if(!socialResponse.ok)throw new Error(services?.error||'تعذر جلب كتالوج السوشيال.');const all=await allResponse.json();if(!allResponse.ok)throw new Error(all?.error||'تعذر جلب كتالوج المورد الكامل.');if(dbResponse.error)throw new Error('تم جلب المورد، لكن تعذرت قراءة خدمات HAMO STORE: '+dbResponse.error.message);const providerRows=dbResponse.data||[];const storedIds=new Set(providerRows.map(row=>String(row.provider_service_id||'')).filter(Boolean));const sourceServices=Array.isArray(all.services)?all.services:[];const socialServices=Array.isArray(services.services)?services.services:[];const sourceById=new Map(sourceServices.map(item=>[String(item.id??item.service??item.service_id??item.serviceId??item.ID??'').trim(),item]).filter(([id])=>id));const legacyFlagUpdates=providerRows.map(row=>({id:String(row.provider_service_id||'').trim(),source:sourceById.get(String(row.provider_service_id||'').trim())})).filter(x=>x.id&&x.source&&(typeof x.source.refill==='boolean'||typeof x.source.cancel==='boolean'));if(legacyFlagUpdates.length){await Promise.all(legacyFlagUpdates.map(async item=>{const patch={};if(typeof item.source.refill==='boolean')patch.provider_refill=item.source.refill;if(typeof item.source.cancel==='boolean')patch.provider_cancel=item.source.cancel;if(!Object.keys(patch).length)return;const result=await supabase.from('store_services').update(patch).eq('provider','smmfedex').eq('provider_service_id',item.id);if(result.error)throw result.error;}));await refreshServices();}const normalizeId=item=>String(item.id??item.service??item.service_id??item.serviceId??item.ID??'').trim();const socialIds=new Set(socialServices.map(normalizeId).filter(Boolean));const missing=sourceServices.filter(item=>{const id=normalizeId(item);return id&&!storedIds.has(id);}).map(item=>({...item,id:normalizeId(item),name:item.name||item.category||'خدمة بدون اسم',rate:item.rate??item.price??item.cost??item.amount??null}));const missingSocial=missing.filter(item=>socialIds.has(normalizeId(item)));const sourceIds=new Set(sourceServices.map(normalizeId).filter(Boolean));const dbOnly=providerRows.filter(row=>row.provider_service_id&&!sourceIds.has(String(row.provider_service_id)));let balance=null;try{const response=await fetch('https://hamo-store-api.onrender.com/balance',{headers});if(response.ok)balance=await response.json();}catch{}setSmmFedexData({balance,services:{services:socialServices},allServices:sourceServices,comparison:{supplierTotal:sourceServices.length,supplierWithIds:sourceIds.size,storedTotal:providerRows.length,missing,missingSocial,missingSocialIds:missingSocial.map(item=>normalizeId(item)),storedIds:[...storedIds],dbOnly:dbOnly.map(row=>({id:String(row.provider_service_id),name:row.name,active:row.active,category:row.provider_category||row.category,description:row.description})),matched:providerRows.filter(row=>row.provider_service_id&&sourceIds.has(String(row.provider_service_id))).length},socialTotal:services.total,socialCount:services.socialCount,checkedAt:new Date().toISOString()});}catch(error){setSmmFedexError(error?.message||'حدث خطأ أثناء الاتصال بالمورد.');}finally{setSmmFedexLoading(false);}}
async function importAllSmmFedexServices(marginPercent=Number(pricingSettings.service_margin_percent??10)){if(!supabase||!smmFedexData?.services?.services?.length){setSmmFedexError('حدّث كتالوج المورد أولاً.');return;}setSmmFedexLoading(true);setSmmFedexError('');try{const margin=Math.max(0,Math.min(500,Number(marginPercent)||0));const usdRate=Number(pricingSettings.usd_egp_rate||pricingSettings.p2p_rate||55.25);if(!Number.isFinite(usdRate)||usdRate<1||usdRate>500)throw new Error('احفظ سعر الدولار الصحيح أولاً من تبويب الدولار والدفع الدولي.');const socialPattern=/tiktok|instagram|facebook|youtube|telegram|twitter|\bx\b|snapchat|linkedin|whatsapp|discord|reddit|pinterest|twitch|soundcloud|tumblr|vkontakte|\bvk\b|threads|تيك.?توك|انستجرام|انستغرام|فيسبوك|يوتيوب|تيليجرام|تلجرام|تويتر|سناب|فيس بوك/i;const excludedPattern=/pubg|ببجي|free\s?fire|فري\s?فاير|cod\s?mobile|call\s?of\s?duty|gaming|game\s?top.?up|top.?up|recharge|coins?|coin\b|عملة|عملات|كوينز|يوسي|\buc\b|diamond|الماس|شحن\s?(العاب|يوسي|جواهر)|اشتراك|subscription|membership|premium\s?(account|plan)|netflix|canva\s?pro|spotify\s?premium|youtube\s?premium|chatgpt\s?plus|telegram\s?stars|e.?sim/i;const source=smmFedexData.services.services.map(x=>({...x,id:x.id??x.service??x.service_id??x.serviceId??x.ID,rate:x.rate??x.price??x.cost??x.amount??x.price_per_1000??x.rate_per_1000,min:x.min??x.minimum??x.min_quantity,max:x.max??x.maximum??x.max_quantity})).filter(x=>{const raw=[x.name,x.category,x.platform,x.type,x.description,x.service_type].filter(Boolean).join(' ').toLowerCase();return x.id!=null&&String(x.id).trim()!==''&&!/smmfedex/i.test(String(x.name||''))&&socialPattern.test(raw)&&!excludedPattern.test(raw)&&Number.isFinite(Number(x.rate))&&Number(x.rate)>0;});if(!source.length)throw new Error('لم يتم العثور على خدمات سوشيال بأسعار صحيحة في كتالوج المورد.');const rows=source.map((x,index)=>{const label=String(x.name||('خدمة '+x.id));const raw=label+' '+String(x.category||x.platform||'')+' '+String(x.type||'');const rate=Number(x.rate);return {category:/tiktok|تيك.?توك/i.test(raw)?'tiktok':'social',name:label,package_name:label,price:Number((rate*usdRate*(1+margin/100)).toFixed(2)),currency:'EGP',description:x.description||('خدمة سوشيال ميديا · التكلفة بالدولار × '+usdRate+' جنيه · هامش '+margin+'%'),field_label:'الرابط',active:true,sort_order:90000+index,cost_usdt:null,auto_price_enabled:false,provider:'smmfedex',provider_service_id:String(x.id),provider_rate:rate,provider_min:Number.isFinite(Number(x.min))?Number(x.min):1,provider_max:Number.isFinite(Number(x.max))?Number(x.max):null,provider_type:x.type||'Default',provider_refill:typeof x.refill==='boolean'?x.refill:null,provider_cancel:typeof x.cancel==='boolean'?x.cancel:null,provider_category:x.category||x.platform||null,provider_dripfeed:typeof x.dripfeed==='boolean'?x.dripfeed:null,provider_description:x.description||null};});const {error}=await supabase.from('store_services').upsert(rows,{onConflict:'provider,provider_service_id'});if(error)throw error;setSmmFedexError('');alert('تم نشر '+rows.length+' خدمة سوشيال ميديا. تم التحويل بسعر '+usdRate+' جنيه للدولار وإضافة هامش '+margin+'%.');await refreshServices();}catch(error){setSmmFedexError('تعذر مزامنة الخدمات: '+(error?.message||'خطأ غير معروف'));}finally{setSmmFedexLoading(false);}}
async function importMissingSmmFedexSocialServices(marginPercent=Number(pricingSettings.service_margin_percent??10)){if(!supabase||!Array.isArray(smmFedexData?.allServices)||!smmFedexData?.comparison){setSmmFedexError('حدّث كتالوج المورد أولاً.');return;}const missingIds=new Set((smmFedexData.comparison.missingSocialIds||[]).map(String));const socialPattern=/.*/;const excludedPattern=/pubg|ببجي|free\\s?fire|فري\\s?فاير|cod\\s?mobile|call\\s?of\\s?duty|gaming|game\\s?top.?up|top.?up|recharge|coins?|coin\\b|عملة|عملات|كوينز|يوسي|\\buc\\b|diamond|الماس|شحن|شحن\\s?(العاب|يوسي|جواهر)|اشتراك|subscription|membership|premium\\s?(account|plan)|netflix|canva\\s?pro|spotify\\s?premium|youtube\\s?premium|chatgpt\\s?plus|telegram\\s?stars|e.?sim/i;const rateOf=x=>x.rate??x.price??x.cost??x.amount??x.price_per_1000??x.rate_per_1000;const idOf=x=>String(x.id??x.service??x.service_id??x.serviceId??x.ID??'').trim();const source=smmFedexData.allServices.filter(x=>{const id=idOf(x);const raw=[x.name,x.category,x.platform,x.description,x.type,x.service_type].filter(Boolean).join(' ').toLowerCase();return id&&missingIds.has(id)&&!excludedPattern.test(raw)&&Number.isFinite(Number(rateOf(x)))&&Number(rateOf(x))>0;});if(!source.length){setSmmFedexError('لم أجد خدمات سوشيال ناقصة بأسعار صالحة.');return;}const margin=Math.max(0,Math.min(500,Number(marginPercent)||0));const usdRate=Number(pricingSettings.usd_egp_rate||55.25);if(!Number.isFinite(usdRate)||usdRate<1||usdRate>500){setSmmFedexError('سعر الدولار غير صحيح.');return;}setSmmFedexLoading(true);setSmmFedexError('');try{const rows=source.map((x,index)=>{const id=idOf(x),rate=Number(rateOf(x)),label=String(x.name||('خدمة '+id));return{category:/tiktok|تيك.?توك/i.test([label,x.category,x.platform].join(' '))?'tiktok':'social',name:label,package_name:label,price:Number((rate*usdRate*(1+margin/100)).toFixed(2)),currency:'EGP',description:x.description||('خدمة سوشيال ميديا · تكلفة المورد بالدولار × '+usdRate+' جنيه · هامش '+margin+'%'),field_label:'الرابط',active:true,sort_order:90000+index,cost_usdt:null,auto_price_enabled:false,provider:'smmfedex',provider_service_id:id,provider_rate:rate,provider_min:Number.isFinite(Number(x.min??x.minimum))?Number(x.min??x.minimum):1,provider_max:Number.isFinite(Number(x.max??x.maximum))?Number(x.max??x.maximum):null,provider_type:x.type||'Default',provider_refill:typeof x.refill==='boolean'?x.refill:null,provider_cancel:typeof x.cancel==='boolean'?x.cancel:null,provider_category:x.category||x.platform||null,provider_dripfeed:typeof x.dripfeed==='boolean'?x.dripfeed:null,provider_description:x.description||null};});const{error}=await supabase.from('store_services').upsert(rows,{onConflict:'provider,provider_service_id'});if(error)throw error;await refreshServices();await loadSmmFedexData();alert('تمت إضافة '+rows.length+' خدمة سوشيال جديدة. الأسعار بالجنيه على أساس '+usdRate+' جنيه للدولار وهامش '+margin+'%.');}catch(error){setSmmFedexError('تعذر إضافة الخدمات: '+(error?.message||'خطأ غير معروف'));}finally{setSmmFedexLoading(false);}}
async function importSmmFedexCatalogService(item,category,marginPercent=Number(pricingSettings.service_margin_percent??10)){
 if(!supabase||!item){setSmmFedexError('كتالوج المورد غير جاهز.');return;}
 const id=String(item.id??item.service??item.service_id??item.serviceId??item.ID??'').trim();
 const rate=Number(item.rate??item.price??item.cost??item.amount??item.price_per_1000??item.rate_per_1000);
 if(!id||!Number.isFinite(rate)||rate<=0){setSmmFedexError('الخدمة لا تحتوي على رقم أو سعر مورد صالح.');return;}
 const usdRate=Number(pricingSettings.usd_egp_rate||pricingSettings.p2p_rate||55.25);
 if(!Number.isFinite(usdRate)||usdRate<1||usdRate>500){setSmmFedexError('احفظ سعر الدولار الصحيح أولاً من تبويب الدولار والدفع الدولي.');return;}
 const margin=Math.max(0,Math.min(500,Number(marginPercent)||0));
 const name=String(item.name||item.category||('خدمة '+id));
 const labels={tiktok:'اسم مستخدم TikTok',pubg:'Player ID',gaming:'Player ID',linkedin:'رابط الحساب أو المنشور',kwai:'رابط الحساب أو الفيديو','google-reviews':'رابط النشاط التجاري',subscriptions:'بيانات الاشتراك',instagram:'رابط الحساب أو المنشور',facebook:'رابط الحساب أو المنشور',youtube:'رابط القناة أو الفيديو',telegram:'رابط القناة أو المنشور',x:'رابط الحساب أو المنشور',snapchat:'رابط الحساب أو المنشور',whatsapp:'رابط الحساب أو المنشور',discord:'رابط الحساب أو السيرفر',other:'الرابط'};
 const payload={category:String(category||'other'),name,package_name:name,price:Number((rate*usdRate*(1+margin/100)).toFixed(2)),currency:'EGP',description:String(item.description||('مسودة من مورد SMMFedex · سعر المورد '+rate+' USD · تحويل '+usdRate+' جنيه · هامش '+margin+'%')),field_label:labels[category]||'الرابط',active:false,sort_order:90000,provider:'smmfedex',provider_service_id:id,provider_rate:rate,provider_min:Number.isFinite(Number(item.min??item.minimum))?Number(item.min??item.minimum):1,provider_max:Number.isFinite(Number(item.max??item.maximum))?Number(item.max??item.maximum):null,provider_type:item.type||'Default',provider_refill:typeof item.refill==='boolean'?item.refill:null,provider_cancel:typeof item.cancel==='boolean'?item.cancel:null,provider_category:item.category||item.platform||null,provider_dripfeed:typeof item.dripfeed==='boolean'?item.dripfeed:null,provider_description:item.description||null};
 payload.active=category==='subscriptions';
 setSmmFedexLoading(true);setSmmFedexError('');
 try{const {error}=await supabase.from('store_services').upsert(payload,{onConflict:'provider,provider_service_id'});if(error)throw error;await refreshServices();await loadSmmFedexData();setSmmFedexError('');}
 catch(error){setSmmFedexError('تعذر إضافة الخدمة: '+(error?.message||'خطأ غير معروف'));}
 finally{setSmmFedexLoading(false);}
}
async function loadDrD3mBalance(){setDrd3mBalanceError('تم إيقاف تكامل المورد القديم نهائيًا.');}
function createDryRunOrder(e){e.preventDefault();const quantity=Number(dryRunForm.quantity);if(!Number.isInteger(quantity)||quantity<1||quantity>10000000){setDryRunMessage('أدخل كمية صحيحة للمحاكاة.');return;}let parsed;try{parsed=new URL(dryRunForm.link.trim());if(!['http:','https:'].includes(parsed.protocol))throw new Error('invalid');}catch{setDryRunMessage('أدخل رابطًا تجريبيًا صحيحًا يبدأ بـ https://');return;}const now=Date.now();setDryRunOrder({id:'DRY-'+String(now).slice(-8),providerOrderId:'DRY-'+String(now).slice(-6),serviceId:dryRunForm.serviceId,serviceName:dryRunForm.serviceName,quantity,link:parsed.toString(),status:'pending',charge:'—',currency:'USD',remains:quantity,startCount:'—',createdAt:new Date().toISOString(),events:[{status:'pending',at:new Date().toISOString(),note:'تم إنشاء طلب تجريبي محليًا فقط.'}]});setDryRunMessage('تم إنشاء طلب تجريبي. لم يتم الاتصال بالمورد ولم يتم حفظ طلب في قاعدة البيانات.');}
function setDryRunStatus(status){if(!dryRunOrder)return;const labels={pending:'في الانتظار',processing:'جاري التنفيذ',completed:'مكتمل',partial:'تنفيذ جزئي',canceled:'ملغي'};const remains=status==='completed'?0:status==='partial'?Math.max(1,Math.floor(dryRunOrder.quantity/3)):status==='canceled'?dryRunOrder.quantity:dryRunOrder.remains;setDryRunOrder({...dryRunOrder,status,remains,events:[...dryRunOrder.events,{status,at:new Date().toISOString(),note:'تغيير حالة محاكى داخل لوحة الإدارة.'}]});setDryRunMessage('تم تحديث الحالة في المحاكاة فقط.');}
async function runProviderPreflight(){setProviderPreflightError('فحص المورد القديم متوقف.');}
async function loadDrD3mOrderStatus(){setProviderStatusError('متابعة المورد القديم متوقفة.');}
async function loadDrD3mServices(){setProviderError('تم إيقاف تكامل المورد القديم نهائيًا.');}
async function importSelectedProviderServices(){setProviderImportMessage('تم إيقاف استيراد خدمات المورد القديم.');}
async function saveService(e){e.preventDefault();setServiceSaving(true);const payload={...serviceForm,price:Number(serviceForm.price),cost_usdt:serviceForm.cost_usdt===''?null:Number(serviceForm.cost_usdt),auto_price_enabled:Boolean(serviceForm.auto_price_enabled),sort_order:Number(serviceForm.sort_order||0)};const result=editingService?await supabase.from('store_services').update(payload).eq('id',editingService):await supabase.from('store_services').insert(payload);setServiceSaving(false);if(result.error){alert('تعذر حفظ الخدمة: '+result.error.message);return;}setEditingService(null);setServiceForm({category:'tiktok',name:'TikTok Coins',package_name:'',price:'',cost_usdt:'',auto_price_enabled:false,description:'',field_label:'اسم مستخدم TikTok',sort_order:'100'});await refreshServices();}
function editService(item){setEditingService(item.id);setServiceForm({category:item.category,name:item.name,package_name:item.package_name,price:String(item.price),cost_usdt:item.cost_usdt==null?'':String(item.cost_usdt),auto_price_enabled:Boolean(item.auto_price_enabled),description:item.description||'',field_label:item.field_label,sort_order:String(item.sort_order)});}
async function toggleService(item){const {error}=await supabase.from('store_services').update({active:!item.active}).eq('id',item.id);if(error){alert('تعذر تحديث الخدمة');return;}await refreshServices();}
async function deleteService(item){if(!confirm('متأكد إنك عايز تحذف الباقة دي؟'))return;const {error}=await supabase.from('store_services').delete().eq('id',item.id);if(error){alert('تعذر حذف الباقة');return;}await refreshServices();}
async function createDirectSupplierOrder(e){
  e.preventDefault();
  if(!isAdmin||!supabase||directOrderSaving)return;
  const service=servicesData.find(item=>item.provider==='smmfedex'&&String(item.provider_service_id)===String(directOrderForm.serviceId)&&item.active);
  const quantity=Number(directOrderForm.quantity);
  const link=directOrderForm.link.trim();
  if(!service){setDirectOrderMessage('اختر خدمة مورد مفعّلة من القائمة.');return;}
  if(!Number.isInteger(quantity)||quantity<Number(service.provider_min||1)||quantity>Number(service.provider_max||10000000)){setDirectOrderMessage('الكمية خارج حدود الخدمة المحددة.');return;}
  try{const parsed=new URL(link);if(!['http:','https:'].includes(parsed.protocol))throw new Error();}catch{setDirectOrderMessage('أدخل رابطًا صحيحًا يبدأ بـ https:// أو http://.');return;}
  setDirectOrderSaving(true);setDirectOrderMessage('جاري إنشاء الطلب وإرساله للمورد...');
  try{
    const {data,error}=await supabase.rpc('create_admin_direct_smmfedex_order',{p_provider_service_id:String(service.provider_service_id),p_link:link,p_quantity:quantity});
    const saved=Array.isArray(data)?data[0]:data;
    if(error||!saved?.order_id)throw new Error(error?.message||'تعذر إنشاء الطلب.');
    const {data:sessionData}=await supabase.auth.getSession();
    const token=sessionData?.session?.access_token;
    if(!token)throw new Error('انتهت جلسة الإدارة. تم حفظ الطلب دون إرساله؛ راجع الطلب قبل أي محاولة أخرى.');
    const response=await fetch('https://hamo-store-api.onrender.com/smmfedex/admin-order',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({order_id:saved.order_id})});
    const result=await response.json();
    if(!response.ok&&!result?.uncertain&&!result?.unconfirmed)setDirectOrderMessage(result?.error||'تم حفظ الطلب لكن المورد لم يقبله.');
    else if(result?.uncertain||result?.unconfirmed)setDirectOrderMessage('تم تسجيل الطلب، لكن استجابة المورد غير مؤكدة. راجع حالته قبل إعادة أي إرسال.');
    else setDirectOrderMessage('تم إرسال الطلب للمورد بنجاح · رقم HAMO: '+(saved.order_number??saved.order_id)+' · رقم المورد: '+result.order_id+(result.charge!=null?' · التكلفة: '+result.charge+' USD':''));
    const {data:rows,error:loadError}=await supabase.from('store_orders').select('*').or('provider.is.null,provider.neq.drd3m').order('created_at',{ascending:false}).limit(200);
    if(!loadError)setAdminOrders(rows||[]);
    setDirectOrderForm(prev=>({...prev,link:'',quantity:'100'}));
  }catch(error){
    setDirectOrderMessage(error?.message||'حدث خطأ أثناء إنشاء الطلب.');
    const {data:rows,error:loadError}=await supabase.from('store_orders').select('*').or('provider.is.null,provider.neq.drd3m').order('created_at',{ascending:false}).limit(200);
    if(!loadError)setAdminOrders(rows||[]);
  }finally{setDirectOrderSaving(false);}
}
async function setOrderStatus(id,status){const {error}=await supabase.from('store_orders').update({status}).eq('id',id);if(error){alert('تعذر تحديث حالة الطلب');return;}setAdminOrders(rows=>rows.map(row=>row.id===id?{...row,status}:row));setMyOrders(rows=>rows.map(row=>row.id===id?{...row,status}:row));}
async function signOut(){ if (supabase) await supabase.auth.signOut(); setUser(null); }
async function refreshUnreadSupportCount(){if(!user||!supabase)return;const {count,error}=await supabase.from('store_support_notifications').select('id',{count:'exact',head:true}).is('read_at',null);if(!error)setUnreadSupportCount(count||0);}
function openOrder(service, packageName, price, fieldLabel, serviceItem=null){ setOrderError(''); setCouponCode(''); setCouponQuote(null); setOrder({service, packageName, price, fieldLabel, provider:serviceItem?.provider||null, providerServiceId:serviceItem?.provider_service_id||null, providerType:serviceItem?.provider_type||null, providerMin:serviceItem?.provider_min??null, providerMax:serviceItem?.provider_max??null, basePrice:Number(String(price).replace(/[^0-9.]/g,''))}); setOrderForm({name:customerName || '', phone:'', accountId:'', quantity:'1', notes:''}); }
async function checkOrderCoupon(){if(!order||!couponCode.trim())return;setCouponChecking(true);setOrderError('');const {data,error}=await supabase.rpc('preview_store_coupon',{p_code:couponCode.trim(),p_service:order.service,p_package_name:order.packageName,p_quantity:Number(orderForm.quantity||1)});setCouponChecking(false);if(error||!data||!data.length){setCouponQuote(null);setOrderError(error?.message?.includes('function')?'شغّل تحديث قاعدة البيانات 010 لتفعيل الكوبونات.':'الكوبون غير صالح أو منتهي أو لا ينطبق على هذه الباقة.');return;}setCouponQuote(data[0]);}
async function submitOrder(e, orderOverride=null, formOverride=null, couponOverride=undefined){
  const activeOrder=orderOverride||order;
  const activeForm=formOverride||orderForm;
  const activeCouponQuote=couponOverride===undefined?couponQuote:couponOverride;
  e.preventDefault();
  if(!activeOrder || orderSaving) return;
  setOrderError('');
  if(!user){
    setOrderError('سجّل الدخول أولاً، وهنحتفظ ببيانات طلبك مفتوحة لحد ما ترجع.');
    setAuthOpen(true);
    return;
  }
  if(!supabase){setOrderError('خدمة الطلبات غير متاحة حالياً. حاول مرة أخرى بعد قليل.');return;}
  const quantity=Number(activeForm.quantity||1);
  const minQuantity=Number(activeOrder.providerMin||1);
  const maxQuantity=Number(activeOrder.providerMax||10000000);
  if(!Number.isInteger(quantity)||quantity<minQuantity||quantity>maxQuantity){setOrderError('الكمية لازم تكون من '+minQuantity.toLocaleString('en-US')+' إلى '+maxQuantity.toLocaleString('en-US')+'.');return;}
  if(/رابط|link|url/i.test(activeOrder.fieldLabel||'')){try{const parsed=new URL(activeForm.accountId.trim());if(!['http:','https:'].includes(parsed.protocol))throw new Error('invalid');}catch{setOrderError('من فضلك أدخل رابطًا صحيحًا يبدأ بـ https:// أو http://.');return;}}
  if(!activeForm.name.trim()||!activeForm.accountId.trim()){
    setOrderError('من فضلك أكمل الاسم وبيانات الحساب المطلوبة.');
    return;
  }
  setOrderSaving(true);
  // Admin SMMFedex orders use the supplier-funded admin flow, never a customer wallet.
  if(isAdmin&&activeOrder.provider==='smmfedex'){
    try{
      if(!activeOrder.providerServiceId)throw new Error('معرّف خدمة المورد غير متاح. حدّث قائمة الخدمات وحاول مرة أخرى.');
      const {data:adminRows,error:adminSaveError}=await supabase.rpc('create_admin_direct_smmfedex_order',{p_provider_service_id:String(activeOrder.providerServiceId),p_link:activeForm.accountId.trim(),p_quantity:quantity});
      const adminSaved=Array.isArray(adminRows)?adminRows[0]:adminRows;
      if(adminSaveError||!adminSaved?.order_id)throw new Error(adminSaveError?.message||'تعذر إنشاء طلب الإدارة.');
      const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
      const token=sessionData?.session?.access_token;
      if(sessionError||!token)throw new Error('انتهت جلسة الإدارة. تم حفظ الطلب دون إرساله؛ راجع الطلب قبل أي محاولة أخرى.');
      const response=await fetch('https://hamo-store-api.onrender.com/smmfedex/admin-order',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({order_id:adminSaved.order_id})});
      const result=await response.json();
      if(!response.ok&&!result?.uncertain&&!result?.unconfirmed)throw new Error(result?.error||'تم حفظ الطلب لكن المورد لم يقبله.');
      if(result?.uncertain||result?.unconfirmed)throw new Error('تم تسجيل الطلب، لكن استجابة المورد غير مؤكدة. راجع حالته قبل إعادة أي إرسال.');
      setOrderSaving(false);
      setOrder(null);setCouponCode('');setCouponQuote(null);
      setOrderSuccess({id:adminSaved.order_number??adminSaved.order_id,service:activeOrder.service,quantity,price:'تنفيذ مباشر من رصيد المورد',balance:0,link:activeForm.accountId.trim(),supplier:true});
      await loadAdminSupplierBalance();
      const {data:adminOrderRows,error:adminOrdersError}=await supabase.from('store_orders').select('*').or('provider.is.null,provider.neq.drd3m').order('created_at',{ascending:false}).limit(200);
      if(!adminOrdersError)setAdminOrders(adminOrderRows||[]);
      return;
    }catch(error){
      setOrderSaving(false);
      setOrderError(error?.message||'تعذر تنفيذ طلب الإدارة من رصيد المورد.');
      return;
    }
  }
  const {data:savedRows,error}=await supabase.rpc('create_store_order_with_coupon',{p_customer_name:activeForm.name.trim(),p_customer_phone:null,p_service:activeOrder.service,p_package_name:activeOrder.packageName,p_account_identifier:activeForm.accountId.trim(),p_notes:activeForm.notes.trim()||null,p_coupon_code:activeCouponQuote?couponCode.trim():null,p_quantity:quantity});
  const saved=savedRows?.[0];
  let publicOrderNumber=null;
  if(saved?.order_id){const {data:numberRow,error:numberError}=await supabase.from('store_orders').select('order_number').eq('id',saved.order_id).single();if(numberError)console.error('Public order number lookup failed:',numberError);else publicOrderNumber=numberRow?.order_number??null;}
  if(error||!saved){setOrderSaving(false);console.error('HAMO STORE order save failed:',error);const errorMessage=String(error?.message||'');const balanceMatch=errorMessage.match(/insufficient wallet balance:\s*required\s*([0-9.]+),\s*available\s*([0-9.]+)/i);if(balanceMatch){const required=Number(balanceMatch[1]);const available=Number(balanceMatch[2]);const missing=Math.max(0,required-available);showProviderOrderError('balance',`الرصيد غير كافٍ — رصيدك الحالي ${available.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه، تكلفة الطلب ${required.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه، والمبلغ الناقص ${missing.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه. اشحن رصيدك ثم حاول مرة أخرى.`);return;}setOrderError(errorMessage.includes('function')?'شغّل تحديث قاعدة البيانات 010 لتفعيل حفظ الطلبات والكوبونات.':errorMessage||'تعذر حفظ الطلب. حاول مرة أخرى.');return;}
  let providerSubmission=null;
  if(activeOrder.provider==='smmfedex'){
    try{
      const {data:sessionData}=await supabase.auth.getSession();
      const token=sessionData?.session?.access_token;
      if(!token)throw new Error('انتهت جلسة الدخول. سجّل الدخول وحاول مرة أخرى.');
      const response=await fetch('https://hamo-store-api.onrender.com/smmfedex/order',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({order_id:saved.order_id})});
      const result=await response.json();
      if(result?.refunded){
        setOrderSaving(false);
        setWalletBalance(prev=>Number((prev+Number(saved.final_total)).toFixed(2)));
        setWalletTransactions(prev=>[{id:'refund-'+saved.order_id,user_id:user.id,amount:Number(saved.final_total),transaction_type:'refund',reference_id:saved.order_id,description:'استرداد تلقائي لطلب لم يقبله المورد',created_at:new Date().toISOString()},...prev]);
        setOrderError(result.error||'تعذر قبول الطلب وتم رد المبلغ إلى محفظتك.');
        return;
      }
      if(!response.ok&&!result?.uncertain&&!result?.unconfirmed)throw new Error(result?.error||'تعذر إرسال الطلب للمورد.');
      providerSubmission=result;
    }catch(error){
      await supabase.rpc('mark_smmfedex_order_unknown',{p_order_id:saved.order_id,p_error:'تعذر تأكيد الإرسال من واجهة المتجر؛ يلزم فحص الطلب قبل إعادة المحاولة.'}).catch(()=>{});
      providerSubmission={uncertain:true};
    }
  }
  setOrderSaving(false);
  const finalPrice=Number(saved.final_total).toLocaleString('en-US')+' جنيه';
  const orderPrice=finalPrice;
  const chargedAmount=Number(saved.final_total);
  setWalletBalance(prev=>Math.max(0,Number((prev-chargedAmount).toFixed(2))));
  setWalletTransactions(prev=>[{id:'purchase-'+saved.order_id,user_id:user.id,amount:-chargedAmount,transaction_type:'purchase',reference_id:saved.order_id,description:'شراء خدمة '+activeOrder.service+' - طلب '+saved.order_id,created_at:new Date().toISOString()},...prev]);
  const membershipDiscount=Math.max(0,Number(saved.discount_amount)-Number(activeCouponQuote?.discount_amount||0));
  setMyOrders(prev=>[{id:saved.order_id,service:activeOrder.service,package_name:activeOrder.packageName,price_label:orderPrice,status:'pending',created_at:new Date().toISOString()},...prev]);
  setOrder(null);setCouponCode('');setCouponQuote(null);
  setOrderSuccess({id:publicOrderNumber??saved.order_number??'قيد التحديث',service:activeOrder.service,quantity,price:orderPrice,balance:Math.max(0,Number((walletBalance-chargedAmount).toFixed(2))),link:activeForm.accountId.trim()});
}
function repeatCustomerOrder(item){
  const quantity=Math.max(1,Number(item.quantity||1));
  const total=Number(String(item.price_label||'0').replace(/[^0-9.]/g,''))||0;
  const unitPrice=total;
  const serviceItem={provider:item.provider||null,provider_service_id:item.provider_service_id||null,provider_type:item.provider?'Default':null,provider_min:1,provider_max:10000000};
  openOrder(item.service||'خدمة سوشيال ميديا',item.package_name||'طلب مكرر',unitPrice.toFixed(4)+' جنيه', 'الرابط',serviceItem);
  setOrderForm(current=>({...current,name:customerName||current.name,accountId:item.account_identifier||'',quantity:String(quantity),notes:'تكرار للطلب رقم '+(item.order_number??item.id)}));
}
async function refreshMyOrders(){
  if(!supabase||!user)return;
  setOrdersRefresh(v=>v+1);
}
async function requestCustomerSupplierAction(item,action){
 if(!item?.id||item.provider!=='smmfedex'||!item.provider_order_id)return;
 const service=servicesData.find(row=>row.provider==='smmfedex'&&String(row.provider_service_id)===String(item.provider_service_id));
 const supported=action==='refill'?service?.provider_refill===true:service?.provider_cancel===true;
 if(!supported)return;
 const current=action==='refill'?item.refill_action_status:item.cancel_action_status;
 if(['processing','submitted','success'].includes(String(current||'')))return;
 const label=action==='refill'?'التعويض':'الإلغاء';
 if(!window.confirm('هل تريد إرسال طلب '+label+' للطلب رقم '+(item.order_number??item.id)+' إلى المورد؟'))return;
 setMyOrders(rows=>rows.map(row=>row.id===item.id?{...row,[action+'_action_status']:'processing'}:row));
 try{
  const {data:sessionData}=await supabase.auth.getSession();
  const token=sessionData?.session?.access_token;
  if(!token)throw new Error('انتهت جلسة الدخول. سجّل الدخول مرة أخرى.');
  const response=await fetch('https://hamo-store-api.onrender.com/smmfedex/customer-action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({order_id:item.id,action})});
  const result=await response.json();
  if(!response.ok)throw new Error(result?.error||'تعذر إرسال الطلب للمورد.');
  setMyOrders(rows=>rows.map(row=>row.id===item.id?{...row,[action+'_action_status']:action==='refill'?'submitted':'success',[action+'_action_message']:result.message}:row));
  setOrderStatusNotice(result.message||'تم إرسال طلبك للمورد.');
  await refreshMyOrders();
 }catch(error){
  setMyOrders(rows=>rows.map(row=>row.id===item.id?{...row,[action+'_action_status']:'failed',[action+'_action_message']:error.message}:row));
  setOrderStatusNotice(error.message||'تعذر تنفيذ العملية.');
 }
}
async function syncProviderOrder(item){
  if(!item?.id||item.provider!=='smmfedex'||!item.provider_order_id||!user)return null;
  const {data:sessionData}=await supabase.auth.getSession();
  const token=sessionData?.session?.access_token;
  if(!token)return null;
  const response=await fetch('https://hamo-store-api.onrender.com/smmfedex/status',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({order_id:item.id})});
  const result=await response.json();
  if(!response.ok)throw new Error(result?.error||'تعذر تحديث حالة المورد');
  setMyOrders(current=>current.map(row=>row.id===item.id?{...row,status:result.order_status||row.status,provider_status:result.status,provider_charge:result.charge==null?row.provider_charge:Number(result.charge),provider_currency:result.currency||row.provider_currency,provider_remains:result.remains==null?row.provider_remains:Number(result.remains),provider_start_count:result.start_count==null?row.provider_start_count:Number(result.start_count),provider_refunded_amount:result.refunded_total??row.provider_refunded_amount,provider_refunded_quantity:result.refunded_quantity??row.provider_refunded_quantity,provider_checked_at:result.checked_at}:row));
  if(Number(result.refunded_delta)>0){
    const refund=Number(result.refunded_delta);
    setWalletBalance(prev=>Number((Number(prev)+refund).toFixed(2)));
    setWalletTransactions(prev=>[{id:'refund-'+item.id+'-'+Date.now(),user_id:user.id,amount:refund,transaction_type:'refund',reference_id:item.id,description:'استرداد تلقائي للكمية غير المنفذة من طلب المورد',created_at:result.checked_at||new Date().toISOString()},...prev]);
    setOrderStatusNotice('تم رد '+refund.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' جنيه إلى محفظتك تلقائيًا.');
  }else if(result.order_status==='cancelled'){
    setOrderStatusNotice('تم تحديث حالة الطلب إلى ملغي. لا يوجد مبلغ إضافي مستحق للاسترداد.');
  }
  return result;
}
useEffect(()=>{
  if(!orderSuccess)return;
  const scrollSuccessToTop=()=>{
    window.scrollTo({top:0,left:0,behavior:'smooth'});
    document.documentElement.scrollTo({top:0,left:0,behavior:'smooth'});
    document.body.scrollTo({top:0,left:0,behavior:'smooth'});
  };
  const frame=requestAnimationFrame(scrollSuccessToTop);
  return()=>cancelAnimationFrame(frame);
},[orderSuccess]);
useEffect(()=>{
  if(!user||activeView!=='orders'||!supabase)return;
  let active=true;
  const timer=window.setTimeout(()=>{if(active)refreshMyOrders();},250);
  return()=>{active=false;window.clearTimeout(timer);};
},[user,activeView,supabaseReady]);
useEffect(()=>{
  if(!user||activeView!=='orders'||!supabase)return;
  let active=true;
  const syncPending=async()=>{
    const pending=myOrders.filter(item=>item.provider==='smmfedex'&&item.provider_order_id);
    for(const item of pending){if(!active)break;try{await syncProviderOrder(item);}catch(error){console.warn('Supplier status refresh failed:',error.message);}}
  };
  syncPending();
  const timer=window.setInterval(syncPending,45000);
  return()=>{active=false;window.clearInterval(timer);};
},[user,activeView,supabaseReady,myOrders.length]);
useEffect(()=>{
  if(!user||!supabase||activeView!=='orders')return;
  const channel=supabase.channel('hamo-customer-orders-'+user.id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'store_orders',filter:'user_id=eq.'+user.id},payload=>{
    const changed=payload.new;
    setMyOrders(current=>current.map(row=>row.id===changed.id?{...row,...changed}:row));
    const labels={pending:'قيد الانتظار',processing:'جاري التنفيذ',completed:'مكتمل',partial:'تنفيذ جزئي',cancelled:'ملغي',rejected:'مرفوض'};
    setOrderStatusNotice('تم تحديث حالة الطلب '+(changed.order_number??changed.id)+' إلى '+(labels[getCustomerOrderStatus(changed)]||changed.status||'حالة جديدة'));
  }).subscribe();
  return()=>{supabase.removeChannel(channel);};
},[user,activeView,supabaseReady]);
function getCustomerOrderStatus(item){
  const normalize=value=>String(value||'').trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\\s+/g,' ');
  const mapStatus=raw=>{
    if(['completed','complete','success','finished'].includes(raw))return 'completed';
    if(['processing','in progress','inprogress','running'].includes(raw))return 'processing';
    if(['partial','partially completed'].includes(raw))return 'partial';
    if(['cancelled','canceled','cancel'].includes(raw))return 'cancelled';
    if(['rejected','failed','failure','error'].includes(raw))return 'rejected';
    if(['pending','awaiting','queued','in queue','pending payment review','awaiting payment'].includes(raw))return 'pending';
    return null;
  };
  const providerStatus=mapStatus(normalize(item?.provider_status));
  const orderStatus=mapStatus(normalize(item?.status));
  // The supplier's initial "Pending" value must not override a more advanced
  // internal state such as "processing" before the first status sync arrives.
  if(providerStatus==='pending'&&orderStatus&&orderStatus!=='pending')return orderStatus;
  return providerStatus||orderStatus||'pending';
}
useEffect(()=>{
  let startY=0,startX=0,tracking=false,triggered=false;
  const canScrollUp=(target)=>{
    let node=target instanceof Element?target:null;
    while(node&&node!==document.body){
      const style=window.getComputedStyle(node);
      const scrollable=/(auto|scroll)/.test(style.overflowY);
      if(scrollable&&node.scrollTop>0)return true;
      node=node.parentElement;
    }
    return false;
  };
  const onStart=(event)=>{
    if(event.touches.length!==1||window.scrollY>2||pullRefreshing||canScrollUp(event.target)){tracking=false;return;}
    startY=event.touches[0].clientY;startX=event.touches[0].clientX;tracking=true;triggered=false;
  };
  const onMove=(event)=>{
    if(!tracking||event.touches.length!==1)return;
    const dy=event.touches[0].clientY-startY;
    const dx=event.touches[0].clientX-startX;
    if(dy>8&&dy>Math.abs(dx)&&window.scrollY<=2){
      event.preventDefault();
      if(dy>85)triggered=true;
    }else if(Math.abs(dx)>Math.abs(dy))tracking=false;
  };
  const onEnd=async()=>{
    if(!tracking)return;
    tracking=false;
    if(!triggered||pullRefreshing)return;
    setPullRefreshing(true);
    try{
      setOrdersRefresh(v=>v+1);
      setWalletRefresh(v=>v+1);
      setAdminRefresh(v=>v+1);
      setServicesRefresh(v=>v+1);
      await Promise.allSettled([refreshMyOrders(),refreshUnreadSupportCount()]);
    }finally{window.setTimeout(()=>setPullRefreshing(false),350);}
  };
  const onCancel=()=>{tracking=false;};
  document.addEventListener('touchstart',onStart,{passive:true});
  document.addEventListener('touchmove',onMove,{passive:false});
  document.addEventListener('touchend',onEnd,{passive:true});
  document.addEventListener('touchcancel',onCancel,{passive:true});
  return()=>{
    document.removeEventListener('touchstart',onStart);
    document.removeEventListener('touchmove',onMove);
    document.removeEventListener('touchend',onEnd);
    document.removeEventListener('touchcancel',onCancel);
  };
},[pullRefreshing,user,supabaseReady]);
const visibleMyOrders=myOrders.filter(item=>{
  const q=myOrdersQuery.trim().toLowerCase();
  const matchesQuery=!q||[item.order_number,item.id,item.provider_order_id,item.service,item.package_name,item.account_identifier].some(v=>String(v||'').toLowerCase().includes(q));
  const status=getCustomerOrderStatus(item);
  const matchesStatus=myOrdersStatus==='all'||(myOrdersStatus==='cancelled'?['cancelled','rejected'].includes(status):status===myOrdersStatus);
  return matchesQuery&&matchesStatus;
});

if (!supabaseReady) return <div className="auth-entry-loading" dir="rtl"><div className="auth-entry-loader">H</div><p>جاري تجهيز HAMO STORE...</p></div>;
return <div className={`app ${storeDarkMode?'theme-dark':'theme-light'}`} lang={storeLanguage} dir={storeLanguage==='ar'?'rtl':'ltr'}>


<header className="nav wrap"><a className="brand" href="/" onClick={e=>{e.preventDefault();setMenuOpen(false);window.location.assign("/");}} aria-label="HAMO STORE - العودة للمتجر"><span className="brand-mark" aria-label="HAMO STORE monogram">H</span><span className="brand-wordmark">HAMO <b>STORE</b><small>YOUR DIGITAL MARKET</small></span></a><nav><a href="#services">الخدمات</a><a href="#why">ليه HAMO STORE؟</a><a href="#support">الدعم</a></nav><div className="nav-actions"><div className="nav-display-controls"><div className="language-control-wrap"><button type="button" className={`nav-tool language-trigger ${languageMenuOpen?'is-open':''}`} onClick={()=>setLanguageMenuOpen(v=>!v)} aria-label={storeLanguage==='ar'?'تغيير لغة المتجر':'Change store language'} aria-haspopup="menu" aria-expanded={languageMenuOpen}><Globe size={17}/><span className="language-trigger-name">{storeLanguage==='ar'?'العربية':'English'}</span><b className="language-trigger-code">{storeLanguage==='ar'?'AR':'EN'}</b><ChevronDown className="language-trigger-chevron" size={13}/></button>{languageMenuOpen&&<div className="language-menu" role="menu" aria-label={storeLanguage==='ar'?'اختيار لغة المتجر':'Choose store language'}><button type="button" role="menuitemradio" aria-checked={storeLanguage==='ar'} className={storeLanguage==='ar'?'active':''} onClick={()=>{setStoreLanguage('ar');setLanguageMenuOpen(false);}}><span className="language-option-copy"><strong>العربية</strong><small>Arabic</small></span><b className="language-option-code">AR</b>{storeLanguage==='ar'&&<span className="language-option-check">✓</span>}</button><button type="button" role="menuitemradio" aria-checked={storeLanguage==='en'} className={storeLanguage==='en'?'active':''} onClick={()=>{setStoreLanguage('en');setLanguageMenuOpen(false);}}><span className="language-option-copy"><strong>English</strong><small>الإنجليزية</small></span><b className="language-option-code">EN</b>{storeLanguage==='en'&&<span className="language-option-check">✓</span>}</button></div>}</div><div className="header-currency-wrap" ref={currencyMenuRef}><button type="button" className={`nav-tool header-currency-trigger ${currencyMenuOpen?'is-open':''}`} onClick={()=>setCurrencyMenuOpen(v=>!v)} aria-haspopup="listbox" aria-expanded={currencyMenuOpen}><span className="header-currency-symbol">{currencyOptions.find(option=>option.code===displayCurrency)?.flag} {currencyOptions.find(option=>option.code===displayCurrency)?.symbol||'£'}</span><b>{displayCurrency}</b><ChevronDown size={13}/></button>{currencyMenuOpen&&<div className="header-currency-menu" role="listbox" aria-label="اختيار عملة عرض الأسعار">{currencyOptions.map(option=><button type="button" role="option" aria-selected={displayCurrency===option.code} className={displayCurrency===option.code?'active':''} key={option.code} disabled={!currencyRates[option.code]&&option.code!=='EGP'} onClick={()=>{setDisplayCurrency(option.code);setCurrencyMenuOpen(false);}}><span className="currency-country-flag">{option.flag}</span><span className="currency-option-symbol">{option.symbol}</span><b>{option.code}</b><small>{option.label}</small>{displayCurrency===option.code&&<i>✓</i>}</button>)}</div>}</div><button type="button" className="nav-tool" onClick={()=>setStoreDarkMode(v=>!v)} aria-label="Toggle theme"><Moon size={16}/><span>{storeDarkMode?(storeLanguage==='ar'?'فاتح':'Light'):(storeLanguage==='ar'?'داكن':'Dark')}</span></button></div>{user && <button className="login nav-logout" onClick={signOut}>تسجيل الخروج</button>}{user && <><span className="customer-name">أهلاً، {customerName}</span><button className="login" onClick={()=>setActiveView(activeView==='orders'?'store':'orders')}>طلباتي</button><button className="login" onClick={()=>setActiveView(activeView==='wallet'?'store':'wallet')}>المحفظة</button><button className="login" onClick={()=>setActiveView(activeView==='support'?'store':'support')}>الدعم</button>{isAdmin&&<button className="login" onClick={()=>setActiveView(activeView==='admin'?'store':'admin')}>الإدارة</button>}</>}<button className="menu" aria-label="فتح القائمة" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?'×':<Menu/>}</button></div>{menuOpen && createPortal(<><button type="button" className="mobile-menu-backdrop" aria-label="إغلاق القائمة" onClick={()=>setMenuOpen(false)}></button><aside className={`mobile-menu premium-sidebar hamo-more-sheet ${menuDarkMode?'':'menu-light'}`} dir="rtl"><div className="more-sheet-handle"></div><div className="more-sheet-head"><div><small>HAMO STORE · YOUR SPACE</small><h2>حسابي</h2></div><button className="sidebar-close" onClick={()=>setMenuOpen(false)} aria-label="إغلاق القائمة">×</button></div>{user?<div className="more-account-card"><div className="more-account-main"><span className="more-avatar">{(customerName||'H').trim().charAt(0).toUpperCase()}</span><div className="more-account-copy"><strong>{customerName}</strong><small>{isAdmin?adminRoleLabel:(memberTier?.name||'عضو HAMO STORE')}</small><span className="more-account-id">{user.email||'حساب HAMO STORE'}</span></div><span className="more-account-spark">✦</span></div><div className="more-balance-row"><div><small>{isAdmin?'رصيد مورد HAMO STORE · SMMFedex':'رصيدك المتاح'}</small><strong>{isAdmin?(adminSupplierBalance?adminSupplierBalance.amountEgp.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' جنيه':(adminSupplierBalanceLoading?'جاري التحديث...':'غير متاح حالياً')):formatDisplayMoney(walletBalance)}</strong>{isAdmin&&adminSupplierBalance&&<small>الأصل: {adminSupplierBalance.sourceAmount.toLocaleString('en-US',{maximumFractionDigits:5})} {adminSupplierBalance.currency}</small>}</div>{isAdmin?<button type="button" onClick={loadAdminSupplierBalance} disabled={adminSupplierBalanceLoading}>{adminSupplierBalanceLoading?'جاري التحديث...':'تحديث الرصيد'}</button>:<button onClick={()=>{setActiveView('wallet');window.setTimeout(()=>document.querySelector('.wallet-top-balance')?.scrollIntoView({behavior:'smooth',block:'start'}),120);setMenuOpen(false);}}><PlusCircle size={17}/> إضافة رصيد</button>}</div></div>:<div className="more-guest-card"><div><strong>أهلاً بيك في HAMO STORE</strong><small>سجّل دخولك لإدارة رصيدك وطلباتك</small></div><button onClick={()=>{setMenuOpen(false);setAuthOpen(true);}}>تسجيل الدخول <ArrowLeft size={16}/></button></div>}<div className="more-sheet-scroll"><section className="more-section"><div className="more-section-title">حسابك وخدماتك <span>ACCOUNT</span></div><div className="more-shortcut-grid"><button onClick={()=>{setMenuOpen(false);if(!user){setAuthOpen(true);return;}setActiveView('account');window.scrollTo({top:0,behavior:'smooth'});}}><span><Users/></span><b>حسابي</b></button><button onClick={()=>{setMenuOpen(false);if(!user){setAuthOpen(true);return;}setActiveView('support');}}><span><Ticket/></span><b>التذاكر</b></button><button onClick={()=>{setMenuOpen(false);if(!user){setAuthOpen(true);return;}setActiveView('store');window.setTimeout(()=>document.querySelector('.member-progress-card')?.scrollIntoView({behavior:'smooth',block:'center'}),80);}}><span><Gem/></span><b>العضوية</b></button><button onClick={()=>{setMenuOpen(false);if(!user){setAuthOpen(true);return;}setActiveView('wallet');window.setTimeout(()=>document.querySelector('.wallet-notifications')?.scrollIntoView({behavior:'smooth',block:'center'}),120);}}><span><Bell/></span><b>الإشعارات</b>{unreadWalletCount>0&&<em>{unreadWalletCount>9?'9+':unreadWalletCount}</em>}</button></div></section><section className="more-section"><div className="more-section-title">الطلبات والخدمات <span>STORE</span></div><div className="more-shortcut-grid"><button onClick={()=>{setMenuOpen(false);setActiveView('store');document.getElementById('services')?.scrollIntoView({behavior:'smooth'});}}><span><WandSparkles/></span><b>طلب جديد</b></button><button onClick={()=>{setMenuOpen(false);setActiveView('orders');if(!user)setAuthOpen(true);}}><span><ClipboardList/></span><b>الطلبات</b></button><button onClick={()=>{setMenuOpen(false);setActiveView('store');document.getElementById('services')?.scrollIntoView({behavior:'smooth'});}}><span><Gem/></span><b>الخدمات</b></button>{!isAdmin&&<button onClick={()=>{setMenuOpen(false);setActiveView('wallet');window.setTimeout(()=>document.querySelector('.wallet-top-balance')?.scrollIntoView({behavior:'smooth',block:'start'}),120);if(!user)setAuthOpen(true);}}><span><CircleDollarSign/></span><b>الرصيد</b></button>}</div></section><section className="more-section"><div className="more-section-title">الربح والنمو <span>GROW</span></div><div className="more-feature-list"><a href="https://wa.me/201031921290?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20HAMO%20STORE%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%A7%D9%84%D8%AA%D8%B3%D9%88%D9%8A%D9%82%20%D8%A8%D8%A7%D9%84%D8%B9%D9%85%D9%88%D9%84%D8%A9" target="_blank" rel="noreferrer" onClick={()=>setMenuOpen(false)}><Handshake/><span><b>التسويق بالعمولة</b><small>اسألنا عن نظام الشراكة</small></span><ArrowLeft/></a><button onClick={()=>{setMenuOpen(false);setActiveView('store');document.getElementById('services')?.scrollIntoView({behavior:'smooth'});}}><BookOpen/><span><b>دليل الخدمات</b><small>استكشف الباقات المتاحة</small></span><ArrowLeft/></button><a href="https://wa.me/201031921290?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20HAMO%20STORE%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA%20%D9%88%D8%A7%D9%84%D8%AA%D8%AD%D8%AF%D9%8A%D8%AB%D8%A7%D8%AA" target="_blank" rel="noreferrer" onClick={()=>setMenuOpen(false)}><Lightbulb/><span><b>التحديثات والمساعدة</b><small>آخر المستجدات والتواصل</small></span><ArrowLeft/></a>{isAdmin&&<button onClick={()=>{setMenuOpen(false);setActiveView('admin');}}><ShieldCheck/><span><b>لوحة الإدارة</b><small>إدارة المتجر والطلبات</small></span><ArrowLeft/></button>}</div></section><section className="more-section more-settings"><div className="more-section-title">تفضيلاتك <span>PREFERENCES</span></div><div className="more-preference-row"><div><Moon/><span><b>الوضع الداكن</b><small>تغيير مظهر المتجر بالكامل</small></span></div><button className={storeDarkMode?'more-switch on':'more-switch'} onClick={()=>setStoreDarkMode(v=>!v)} aria-label="تبديل الوضع الداكن"><i/></button></div><div className="more-preference-pair"><button type="button" className="more-preference-choice" onClick={()=>setStoreLanguage(v=>v==='ar'?'en':'ar')}><Globe/><span><small>اللغة / Language</small><b>{storeLanguage==='ar'?'العربية · AR':'English · EN'}</b></span></button><div><CircleDollarSign/><span><small>العملة</small><b>جنيه مصري · EGP</b></span></div></div></section></div><div className="more-sheet-footer">{user?<button className="more-logout" onClick={()=>{setMenuOpen(false);signOut();}}><LogOut/> تسجيل الخروج</button>:<button className="more-logout" onClick={()=>{setMenuOpen(false);setAuthOpen(true);}}>إنشاء حساب جديد</button>}<small>HAMO STORE © 2026 · YOUR DIGITAL MARKET</small></div></aside></>, document.body)}</header>{adminOrderToast&&isAdmin&&<div role="alert" style={{position:'fixed',top:18,left:16,right:16,zIndex:99999,display:'flex',alignItems:'center',gap:12,justifyContent:'space-between',padding:'16px',border:'1px solid #d6b66c',borderRadius:14,background:'#19150e',color:'#f5e8c8',boxShadow:'0 12px 36px #0009'}}><div><strong style={{display:'block',marginBottom:5}}>طلب خدمة جديد في HAMO STORE</strong><span>{adminOrderToast.customer_name||'عميل'} · {adminOrderToast.service||'خدمة'} · {adminOrderToast.package_name||''} · {Number(adminOrderToast.quantity||1).toLocaleString('en-US')} · {adminOrderToast.price_label||''}</span><small style={{display:'block',opacity:.75,marginTop:4}}>رقم الطلب: {adminOrderToast.order_number||'قيد التحديث'} · {adminOrderToast.customer_email||''}</small></div><button type="button" onClick={()=>{setAdminOrderToast(null);setActiveView('admin');setAdminTab('orders');}} style={{background:'#d6b66c',color:'#17120a',border:0,borderRadius:9,padding:'9px 12px',fontWeight:700}}>عرض الطلب</button><button type="button" aria-label="إغلاق الإشعار" onClick={()=>setAdminOrderToast(null)} style={{background:'transparent',color:'#f5e8c8',border:0,fontSize:22}}>×</button></div>}{adminDepositToast&&isAdmin&&<div role="alert" style={{position:'fixed',top:18,left:16,right:16,zIndex:99999,display:'flex',alignItems:'center',gap:12,justifyContent:'space-between',padding:'16px',border:'1px solid #d6b66c',borderRadius:14,background:'#19150e',color:'#f5e8c8',boxShadow:'0 12px 36px #0009'}}><div><strong style={{display:'block',marginBottom:5}}>إيداع جديد في HAMO STORE</strong><span>{adminDepositToast.customer_name||'عميل'} · {Number(adminDepositToast.amount||0).toFixed(2)} جنيه · {adminDepositToast.payment_method||'طريقة الدفع غير محددة'}</span></div><button type="button" onClick={()=>{setAdminDepositToast(null);setActiveView('admin');setAdminTab('deposits');}} style={{background:'#d6b66c',color:'#17120a',border:0,borderRadius:9,padding:'9px 12px',fontWeight:700}}>عرض</button><button type="button" aria-label="إغلاق الإشعار" onClick={()=>setAdminDepositToast(null)} style={{background:'transparent',color:'#f5e8c8',border:0,fontSize:22}}>×</button></div>}{walletCreditToast&&<div className="wallet-credit-toast" role="status"><div><strong>{walletCreditToast.title}</strong><span>{walletCreditToast.message}</span></div><button type="button" onClick={()=>{setWalletCreditToast(null);setActiveView('wallet');window.setTimeout(()=>document.querySelector('.wallet-notifications')?.scrollIntoView({behavior:'smooth',block:'center'}),120);}}>عرض</button><button type="button" aria-label="إغلاق الإشعار" onClick={()=>setWalletCreditToast(null)}>×</button></div>}<main>{user && activeView==='store' && <section className="client-dashboard wrap"><div className="client-dashboard-head"><div><span className="client-dashboard-kicker">HAMO STORE · CUSTOMER CENTER</span><h2>أهلاً بيك، <em>{customerName}</em></h2><p>تابع رصيدك وطلباتك واستمتع بخدماتك من مكان واحد.</p></div></div></section>}{activeView==='store' && (!authResolved ? <div className="auth-entry-loading" role="status">جارٍ استعادة جلستك بأمان...</div> : !user ? <section className="guest-home wrap" aria-label="واجهة HAMO STORE للزوار"><div className="guest-home-hero"><div className="guest-home-copy"><span className="guest-eyebrow"><i/> منصة الخدمات الرقمية</span><h1>كل خدماتك الرقمية<br/><em>في مكان واحد</em></h1><p>اطلب خدمات السوشيال ميديا وشحن الألعاب بسهولة، وتابع تفاصيل الخدمة والسعر قبل تأكيد طلبك.</p><div className="guest-home-actions"><button type="button" className="guest-primary" onClick={()=>document.getElementById('services')?.scrollIntoView({behavior:'smooth'})}>استكشف الخدمات <ArrowLeft size={18}/></button><button type="button" className="guest-secondary" onClick={()=>setAuthOpen(true)}>إنشاء حساب <UserRound size={17}/></button></div><div className="guest-trust-line"><span><ShieldCheck size={15}/> تفاصيل واضحة</span><span><Zap size={15}/> طلب سهل وسريع</span><span><Headset size={15}/> دعم ومتابعة</span></div></div><div className="guest-hero-visual" aria-hidden="true"><div className="guest-visual-glow"/><div className="guest-orbit guest-orbit-a"/><div className="guest-orbit guest-orbit-b"/><div className="guest-visual-card"><div className="guest-visual-top"><span className="guest-mini-brand"><b>H</b> HAMO STORE</span><span className="guest-live"><i/> ONLINE</span></div><div className="guest-visual-emblem">H<span>✦</span></div><strong>YOUR DIGITAL MARKET</strong><small>Social · Gaming · Digital</small><div className="guest-visual-bottom"><span><ShieldCheck size={15}/> تجربة موثوقة</span><b>01 / 04</b></div></div><span className="guest-float-chip guest-chip-one"><Zap size={17}/> شحن الألعاب</span><span className="guest-float-chip guest-chip-two"><Users size={17}/> خدمات السوشيال</span></div></div>{(registeredUsers!==null||publicActualOrders!==null)&&<div className="guest-public-stats">{registeredUsers!==null&&<div className="guest-member-count" aria-live="polite"><span className="guest-member-count-icon"><Users size={22}/></span><div className="guest-member-count-copy"><small>HAMO STORE · COMMUNITY</small><strong><b>{registeredUsers.toLocaleString('en-US')}</b> عميل مسجل</strong><p>مجتمع HAMO STORE يكبر كل يوم</p></div><span className="guest-member-count-live"><i/> LIVE</span></div>}{publicActualOrders!==null&&<div className="guest-member-count guest-order-count" aria-live="polite"><span className="guest-member-count-icon"><ClipboardList size={22}/></span><div className="guest-member-count-copy"><small>HAMO STORE · ORDERS</small><strong><b>{publicActualOrders.toLocaleString('en-US')}</b> طلب فعلي</strong><p>إجمالي الطلبات الحقيقية على المتجر</p></div><span className="guest-member-count-live"><i/> LIVE</span></div>}</div>}{!user && <div className="guest-login-inline"><div className="guest-login-intro"><small>HAMO STORE · MEMBER ACCESS</small><h2>سجّل دخولك وابدأ طلباتك</h2><p>حسابك ورصيدك وطلباتك في مكان واحد</p></div><Suspense fallback={<div className="auth-entry-loading">جاري تحميل تسجيل الدخول...</div>}><AuthModal fullPage onClose={()=>{}} onSignedIn={(nextUser)=>setUser(nextUser)}/></Suspense></div>}<div className="guest-platform-strip"><div><small>اكتشف الخدمات حسب المنصة</small><strong>اختار منصتك وابدأ</strong></div><div className="guest-platform-pills">{[{label:'TikTok',icon:'♪'},{label:'Instagram',icon:'◎'},{label:'YouTube',icon:'▶'},{label:'Facebook',icon:'f'},{label:'PUBG UC',icon:'◈'}].map(item=><button type="button" key={item.label} onClick={()=>document.getElementById('services')?.scrollIntoView({behavior:'smooth'})}><b>{item.icon}</b>{item.label}</button>)}</div></div><div className="guest-feature-row"><article><span><ShieldCheck size={20}/></span><div><b>تفاصيل قبل الطلب</b><small>السعر والكمية والحدود بوضوح</small></div></article><article><span><Zap size={20}/></span><div><b>خطوات بسيطة</b><small>اختار الخدمة وأدخل البيانات</small></div></article><article><span><Headset size={20}/></span><div><b>مساعدة وقت ما تحتاج</b><small>فريق HAMO STORE معاك</small></div></article></div><div className="guest-popular-head"><div><small>HAMO STORE · SERVICES</small><h2>ابدأ من <em>الخدمات الأكثر طلبًا</em></h2></div><button type="button" onClick={()=>document.getElementById('services')?.scrollIntoView({behavior:'smooth'})}>عرض كل الخدمات <ArrowLeft size={16}/></button></div><div className="guest-popular-grid">{servicesData.filter(item=>{const text=[item.name,item.package_name,item.description,item.category].filter(Boolean).join(' ').toLowerCase();const category=String(item.category||'').toLowerCase();const isCoins=category==='coins-recharge'||/tiktok\\s*coins|تيك.?توك\\s*كوينز|شحن.{0,12}عملات|عملات.{0,12}تيك.?توك/.test(text);const isUC=category==='pubg'||category==='pubg-recharge'||/\\buc\\b|يوسي|شحن.{0,12}ببجي|ببجي.{0,12}شحن/.test(text);return item.active&&item.provider!=='drd3m'&&(isCoins||isUC);}).map(item=><article key={item.id}><span className="guest-popular-icon">{item.category==='tiktok'?<Zap size={20}/>:item.category==='pubg'?<Gamepad2 size={20}/>:<Users size={20}/>}</span><div><b>{item.name}</b><small>{item.package_name}</small></div><strong>{formatDisplayMoney(item.price)}</strong><button type="button" onClick={()=>openOrder(item.name,item.package_name,Number(item.price).toLocaleString('en-US')+' جنيه',item.field_label,item)}>التفاصيل والطلب <ArrowLeft size={15}/></button></article>)}</div></section> : <section className="home-redesign wrap" aria-label="واجهة HAMO STORE">



{user&&<section className="member-dashboard member-dashboard-home">
<div className="member-metrics-grid">
<article className="member-metric-card balance"><span className="member-metric-icon">{isAdmin?'＄':'◈'}</span><small>{isAdmin?'رصيد مورد HAMO STORE · SMMFedex':'الرصيد المتاح'}</small>{isAdmin?<>{adminSupplierBalance?<><strong style={{color:'#f0cf83'}}>{adminSupplierBalance.amountEgp.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</strong><span>الرصيد الأصلي: {adminSupplierBalance.sourceAmount.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:5})} {adminSupplierBalance.currency}</span><span>سعر التحويل: {adminSupplierBalance.exchangeRate.toLocaleString('en-US')} جنيه/دولار</span><span>آخر تحديث: {new Date(adminSupplierBalance.checkedAt).toLocaleString('ar-EG')}</span></>:<strong>{adminSupplierBalanceLoading?'جاري جلب الرصيد...':'الرصيد غير متاح حالياً'}</strong>}{adminSupplierBalanceError&&<span role="alert">{adminSupplierBalanceError}</span>}<button type="button" onClick={loadAdminSupplierBalance} disabled={adminSupplierBalanceLoading}>{adminSupplierBalanceLoading?'جاري التحديث...':'تحديث رصيد المورد'}</button></>:<><strong>{formatDisplayMoney(walletBalance)}</strong><span>جاهز للاستخدام الفوري</span><button type="button" onClick={()=>setActiveView('wallet')}>＋ شحن الرصيد</button></>}</article>
<article className="member-metric-card spent"><span className="member-metric-icon">↗</span><small>إجمالي الإنفاق</small><strong>{Number(totalCustomerSpend||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</strong><span>سجل المشتريات التراكمي</span></article>
<article className="member-metric-card member-level"><span className="member-metric-icon">♛</span><small>مستوى الحساب</small><strong>{memberTier?.name||'عضو جديد'} · خصم {memberDiscountRate}%</strong><div className="member-level-track"><span style={{width:memberProgress+'%'}}/></div><span>{nextMemberTier?'المستوى التالي: '+nextMemberTier.name+' · باقي '+(nextMemberTier.min-totalCustomerSpend).toLocaleString('en-US')+' جنيه للترقية':'وصلت لأعلى مستوى عضوية'}</span></article>
<article className="member-metric-card completed"><span className="member-metric-icon">✓</span><small>الطلبات المنفذة</small><strong>{publicActualOrders===null?'—':publicActualOrders.toLocaleString('en-US')}</strong><span>معالجة آلية 100% ⚡</span></article>
<article className="member-metric-card community"><span className="member-metric-icon"><Users size={19}/></span><small>العملاء المسجلون</small><strong>{registeredUsers===null?'—':registeredUsers.toLocaleString('en-US')}</strong><span>عدد الحسابات المسجلة فعليًا</span></article>
</div>
<div className="member-recent-orders"><div className="member-recent-heading"><div><small>YOUR ACTIVITY</small><h3>آخر الطلبات</h3></div><button type="button" onClick={()=>setActiveView('orders')}>عرض الكل ←</button></div>{ordersLoading?<p className="member-empty">جاري تحميل الطلبات...</p>:recentCustomerOrders.length===0?<p className="member-empty">لسه مفيش طلبات مسجلة.</p>:recentCustomerOrders.map(item=><article className="member-recent-order" key={item.id}><div><strong>{item.service||'طلب خدمة'} · {item.package_name||''}</strong><small>#{item.order_number??String(item.id).slice(-8)} · {new Date(item.created_at).toLocaleDateString('ar-EG')}</small></div><div><b>{item.price_label||'—'}</b><span className={'member-order-status status-'+getCustomerOrderStatus(item)}>{({pending:'قيد الانتظار',processing:'جاري التنفيذ',completed:'مكتمل',partial:'تنفيذ جزئي',cancelled:'ملغي',rejected:'مرفوض'})[getCustomerOrderStatus(item)]||'قيد المراجعة'}</span></div></article>)}</div>
</section>}
<button type="button" className="home-social-banner" onClick={()=>{setCatalogCategory('all');document.getElementById('services')?.scrollIntoView({behavior:'smooth'});}}><div><b>خدمات السوشيال ميديا</b><span>زيادة متابعين · مشاهدات · لايكات · تعليقات</span><small>كل الخدمات في مكان واحد</small></div><div className="home-social-orbit" aria-hidden="true"><span className="social-icon-tiktok"><img src="https://cdn.simpleicons.org/tiktok/ffffff" alt="" loading="lazy"/></span><span className="social-icon-instagram"><img src="https://cdn.simpleicons.org/instagram/E4405F" alt="" loading="lazy"/></span><span className="social-icon-youtube"><img src="https://cdn.simpleicons.org/youtube/FF0033" alt="" loading="lazy"/></span><span className="social-icon-facebook"><img src="https://cdn.simpleicons.org/facebook/0866FF" alt="" loading="lazy"/></span></div></button>{orderSuccess&&<div className="order-success-page" style={{position:"relative",zIndex:2,width:"min(720px,calc(100% - 24px))",margin:"16px auto 24px"}}><section role="region" aria-label="تم إرسال الطلب بنجاح" style={{position:'relative',width:'min(720px,100%)',minHeight:'auto',maxHeight:'none',overflow:'visible',background:'linear-gradient(135deg,#211a0e,#121212 65%)',border:'1px solid #d9b36c',borderRadius:16,padding:'24px 18px',color:'#fff',boxShadow:'0 12px 35px #0008',textAlign:'right',fontFamily:'inherit',margin:'0 auto'}}><button type="button" aria-label="إغلاق" onClick={()=>setOrderSuccess(null)} style={{position:'absolute',top:12,left:14,border:0,background:'transparent',color:'#d9b36c',fontSize:30,lineHeight:1,cursor:'pointer'}}>×</button><div style={{display:'flex',alignItems:'center',gap:12,marginBottom:18}}><span style={{width:48,height:48,borderRadius:14,display:'grid',placeItems:'center',background:'#1d9b55',fontSize:27}}>✓</span><div><strong style={{fontSize:22,color:'#f4c879'}}>تم إرسال طلبك بنجاح</strong><div style={{color:'#b7b7b7',fontSize:13}}>تم استلام طلبك وإرساله للتنفيذ</div></div></div><div style={{display:'grid',gap:12,background:'#ffffff0b',borderRadius:15,padding:16,fontSize:17,lineHeight:1.7}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,border:'1px solid #d9a44166',borderRadius:12,padding:'12px 14px',background:'linear-gradient(90deg,#d9a44112,#ffffff08)'}}><span style={{color:'#d9b36c'}}>رقم طلب HAMO STORE</span><b dir="ltr" style={{fontSize:21,color:'#f4c879',letterSpacing:1}}>#{orderSuccess.id}</b></div><div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'flex-start'}}><span style={{color:'#aaa',flexShrink:0}}>الخدمة</span><b>{orderSuccess.service}</b></div><div style={{display:'flex',justifyContent:'space-between',gap:12}}><span style={{color:'#aaa'}}>الكمية</span><b>{Number(orderSuccess.quantity).toLocaleString('en-US')}</b></div><div style={{display:'flex',justifyContent:'space-between',gap:12}}><span style={{color:'#aaa'}}>السعر النهائي</span><b>{orderSuccess.price}</b></div>{orderSuccess.supplier?<div style={{display:'flex',justifyContent:'space-between',gap:12}}><span style={{color:'#aaa'}}>مصدر التنفيذ</span><b>رصيد مورد SMMFedex</b></div>:<div style={{display:'flex',justifyContent:'space-between',gap:12}}><span style={{color:'#aaa'}}>الرصيد المتبقي</span><b>{Number(orderSuccess.balance).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</b></div>}<div style={{display:'grid',gap:5}}><span style={{color:'#aaa'}}>الرابط</span><b dir="ltr" style={{fontSize:13,overflowWrap:'anywhere',textAlign:'left'}}>{orderSuccess.link}</b></div></div><p style={{color:'#c9c1b5',fontSize:13,lineHeight:1.8,margin:'16px 0'}}>تقدر تتابع حالة التنفيذ من صفحة «طلباتي».</p><button type="button" className="order-submit" style={{width:'100%'}} onClick={()=>{setOrderSuccess(null);setActiveView('orders');}}>عرض طلباتي</button><button type="button" style={{width:'100%',marginTop:10,padding:12,borderRadius:12,border:'1px solid #ffffff25',background:'transparent',color:'#ddd'}} onClick={()=>setOrderSuccess(null)}>العودة للمتجر</button></section></div>}
<div className="home-benefits"><article><b>♧</b><strong>أسعار تنافسية</strong></article><article><b>ϟ</b><strong>سرعة التنفيذ</strong></article><article><b>✓</b><strong>ضمان التنفيذ</strong></article><article><b>♧</b><strong>دعم فوري 24/7</strong></article></div>
<div className="home-section-heading home-popular-heading"><h2>الأكثر طلبًا 🔥</h2></div>
<div className="home-popular-grid">{servicesData.filter(item=>{const text=[item.name,item.package_name,item.description,item.category].filter(Boolean).join(' ').toLowerCase();const category=String(item.category||'').toLowerCase();const isCoins=category==='coins-recharge'||/tiktok\\s*coins|تيك.?توك\\s*كوينز|شحن.{0,12}عملات|عملات.{0,12}تيك.?توك/.test(text);const isUC=category==='pubg'||category==='pubg-recharge'||/\\buc\\b|يوسي|شحن.{0,12}ببجي|ببجي.{0,12}شحن/.test(text);return item.active&&item.provider!=='drd3m'&&(isCoins||isUC);}).map(item=><article key={item.id}><span>{item.category==='tiktok'?'♪':item.category==='pubg'?'🎮':'✦'}</span><b>{item.package_name}</b><small>{item.name}</small><button type="button" onClick={()=>openOrder(item.name,item.package_name,Number(item.price).toLocaleString('en-US')+' جنيه',item.field_label,item)}>ابدأ من {formatDisplayMoney(item.price)}</button></article>)}</div>
</section>)}{user && activeView==='support' && <Suspense fallback={<LazyFallback/>}><SupportCenter user={user} isAdmin={isAdmin} onNotificationsRead={refreshUnreadSupportCount} onBack={()=>setActiveView('store')} /></Suspense>}{false && user && activeView==='orders' && <section className="account-dashboard wrap customer-orders-page"><div className="account-heading"><div><div className="eyebrow">HAMO STORE · ORDER CENTER</div><h2>طلباتي <em>ومتابعة التنفيذ</em></h2><p>تابع كل طلباتك وتفاصيلها وحالة التنفيذ من مكان واحد.</p></div><button className="secondary" onClick={()=>setActiveView('store')}>طلب خدمة جديدة</button></div><div className="admin-order-summary"><article><strong>{myOrders.length}</strong><span>كل الطلبات</span></article><article><strong>{myOrders.filter(x=>['pending','awaiting','pending_payment_review'].includes(String(x.status||'').toLowerCase())).length}</strong><span>قيد المراجعة</span></article><article><strong>{myOrders.filter(x=>['processing','in progress','partial'].includes(String(x.provider_status||x.status||'').toLowerCase())).length}</strong><span>جاري التنفيذ</span></article><article><strong>{myOrders.filter(x=>['completed','complete'].includes(String(x.provider_status||x.status||'').toLowerCase())).length}</strong><span>مكتملة</span></article></div><div className="admin-order-search"><input type="search" value={myOrdersQuery} onChange={e=>setMyOrdersQuery(e.target.value)} placeholder="ابحث برقم الطلب أو الخدمة أو الرابط..."/><span>{visibleMyOrders.length} طلب</span></div><div className="admin-tabs customer-order-filters">{[['all','الكل'],['pending','قيد المراجعة'],['processing','جاري التنفيذ'],['completed','مكتمل'],['partial','جزئي'],['cancelled','ملغي'],['rejected','مرفوض']].map(([value,label])=><button type="button" className={myOrdersStatus===value?'active':''} key={value} onClick={()=>setMyOrdersStatus(value)}>{label}</button>)}</div><div className="admin-order-list">{ordersLoading?<p>جاري تحميل طلباتك...</p>:visibleMyOrders.length===0?<p>مفيش طلبات مطابقة حاليًا. اختار خدمة وابدأ أول طلب ليك.</p>:visibleMyOrders.map(item=>{const raw=String(item.provider_status||item.status||'pending').toLowerCase();const labels={pending:'قيد الانتظار',awaiting:'قيد الانتظار',queued:'قيد الانتظار','in queue':'قيد الانتظار',pending_payment_review:'قيد مراجعة الدفع',processing:'جاري التنفيذ','in progress':'جاري التنفيذ',inprogress:'جاري التنفيذ',running:'جاري التنفيذ',completed:'مكتمل',complete:'مكتمل',success:'مكتمل',finished:'مكتمل',partial:'مكتمل جزئيًا','partially completed':'مكتمل جزئيًا',cancelled:'ملغي',canceled:'ملغي',cancel:'ملغي',rejected:'مرفوض',failed:'فشل التنفيذ',failure:'فشل التنفيذ',error:'فشل التنفيذ'};return <article className="admin-order customer-order-card" key={item.id}><div className="admin-order-top"><b>{item.service} · {item.package_name}</b><strong>{item.price_label}</strong></div><small>رقم الطلب: {item.order_number??item.id}</small><small>تاريخ الطلب: {item.created_at?new Date(item.created_at).toLocaleString('ar-EG'):'—'}</small><small>الكمية: {Number(item.quantity||1).toLocaleString('en-US')}</small>{item.account_identifier&&<small>الرابط / البيانات: <b dir="ltr">{item.account_identifier}</b></small>}{item.provider_order_id&&<small>رقم طلب التنفيذ: {item.provider_order_id}</small>}{item.provider_remains!==null&&item.provider_remains!==undefined&&<small>الكمية المتبقية: {Number(item.provider_remains).toLocaleString('en-US')}</small>}<div className="admin-order-actions"><span className="status-pill">{labels[raw]||raw}</span>{item.provider_start_count!==null&&item.provider_start_count!==undefined&&<small>بداية العداد: {item.provider_start_count}</small>}</div>{item.provider==='smmfedex'&&item.provider_order_id&&(()=>{const svc=servicesData.find(row=>row.provider==='smmfedex'&&String(row.provider_service_id)===String(item.provider_service_id));const refill=svc?.provider_refill===true;const cancel=svc?.provider_cancel===true;const terminal=['completed','complete','cancelled','canceled','rejected','failed','refunded'].includes(String(item.provider_status||item.status||'').toLowerCase());return (refill||cancel)&&<div className="admin-order-actions customer-provider-actions">{refill&&!terminal&&<button type="button" className="status-action" disabled={['processing','submitted','success'].includes(String(item.refill_action_status||''))} onClick={()=>requestCustomerSupplierAction(item,'refill')}>{item.refill_action_status==='processing'?'جاري إرسال التعويض':item.refill_action_status==='submitted'?'تم إرسال التعويض':'طلب تعويض'}</button>}{cancel&&!terminal&&<button type="button" className="status-action" disabled={['processing','submitted','success'].includes(String(item.cancel_action_status||''))} onClick={()=>requestCustomerSupplierAction(item,'cancel')}>{item.cancel_action_status==='processing'?'جاري إرسال الإلغاء':item.cancel_action_status==='success'?'تم إرسال الإلغاء':'طلب إلغاء'}</button>}{(item.refill_action_message||item.cancel_action_message)&&<small>{item.refill_action_message||item.cancel_action_message}</small>}</div>;})()}</article>})}</div><button type="button" className="secondary" onClick={()=>setOrdersRefresh(v=>v+1)} disabled={ordersLoading}>تحديث الطلبات</button></section>}{user && activeView==='reseller' && <Suspense fallback={<LazyFallback/>}><ResellerCenter user={user} isAdmin={isAdmin} onBack={()=>setActiveView('store')} /></Suspense>}{activeView==='admin' && <div id="hamo-admin-root" dir="rtl" style={{display:'block',visibility:'visible',opacity:1,position:'relative',zIndex:50,isolation:'isolate',width:'100%',minHeight:'100vh',padding:'18px 0 90px',background:'#0b0b0c',color:'#f3ead8'}}>

{!authResolved ? <section className="account-dashboard wrap" role="status"><p>جارٍ استعادة جلسة الإدارة...</p></section> : !user ? <section className="account-dashboard wrap" style={{display:'block',color:'#f3ead8',background:'#15130f',padding:24,border:'1px solid #b9954b',borderRadius:14}}><h2>تسجيل الدخول مطلوب</h2><p>سجّل الدخول بحساب الإدارة لفتح لوحة HAMO STORE.</p><button type="button" className="primary" onClick={()=>setAuthOpen(true)}>تسجيل الدخول</button></section> : !isAdmin ? <section className="account-dashboard wrap" style={{display:'block',color:'#f3ead8',background:'#15130f',padding:24,border:'1px solid #b9954b',borderRadius:14}}><h2>لا توجد صلاحية إدارة</h2><p>الحساب الحالي غير مضاف إلى مديري المتجر.</p><button type="button" className="secondary" onClick={()=>setActiveView('store')}>العودة للمتجر</button></section> : <><Suspense fallback={<LazyFallback/>}><AdminPushNotifications supabase={supabase} user={user} /></Suspense><Suspense fallback={<LazyFallback/>}><AdminPanelErrorBoundary onBack={()=>setActiveView('store')}><AdminPanel {...{isManager:adminRole==='manager',staffMembers,staffLoading,staffError,staffMessage,staffEmail,staffRole,staffSaving,loadStaffMembers,saveStaffMember,removeStaffMember,setStaffEmail,setStaffRole,adminLoading,adminOrderQuery,adminOrders,adminTab,directOrderForm,directOrderSaving,directOrderMessage,createDirectSupplierOrder,servicesData,setDirectOrderForm,classifyProviderService,couponError,couponForm,couponSaving,coupons,createDryRunOrder,customerSearch,registeredCustomers,registeredCustomersLoading,registeredCustomersError,loadRegisteredCustomers,addCustomerWalletCredit,deductCustomerWalletBalance,deleteCoupon,deleteService,depositRequests,openDepositReceipt,drd3mBalance,drd3mBalanceError,drd3mBalanceLoading,drd3mMargin,drd3mMarginSaving,dryRunForm,dryRunMessage,dryRunOrder,editService,editingService,importSelectedProviderServices,loadDrD3mBalance,loadDrD3mOrderStatus,loadDrD3mServices,loadPricingSettings,loadPaymentSettings,savePaymentSettings,paymentSettings,setPaymentSettings,paymentSettingsSaving,paymentSettingsMessage,saveServiceMargin,order,pricingLoading,pricingMessage,pricingSettings,providerCategory,providerError,providerImportMessage,providerImporting,providerLoading,providerPreflight,providerPreflightError,providerPreflightLoading,providerPreflightOrderId,providerQuery,providerSelected,providerServices,providerStatus,providerStatusError,providerStatusLoading,providerStatusOrderId,refreshBinancePricing,repriceSmmFedexServices,refreshCoupons,reviewDeposit,runProviderPreflight,saveCoupon,saveDrD3mMargin,saveService,saveUsdRate,serviceForm,serviceSaving,servicesData,storeServiceCategories,saveStoreServiceCategory,deleteStoreServiceCategory,moveServiceToCategory,smmFedexData,smmFedexLoading,smmFedexError,loadSmmFedexData,importAllSmmFedexServices,importMissingSmmFedexSocialServices,importSmmFedexCatalogService,setActiveView,setAdminOrderQuery,setAdminTab,setCouponForm,setCustomerSearch,resellerApplications,resellerLoading,resellerError,resellerReviewingId,loadResellerApplications,reviewResellerApplication,setDrd3mMargin,setDryRunForm,setDryRunStatus,setEditingService,setOrderStatus,setPricingSettings,setProviderCategory,setProviderPreflightOrderId,setProviderQuery,setProviderSelected,setProviderStatusOrderId,setServiceForm,setUsdRateMessage,toggleCoupon,toggleService,usdRateMessage,usdRateSaving,visibleAdminCustomers,providerCategoryNames}} /></AdminPanelErrorBoundary></Suspense></>}
</div>}{user && activeView==='account' && <section className="account-dashboard wrap customer-profile-page"><div className="account-heading"><div><div className="eyebrow">HAMO STORE · MY ACCOUNT</div><h2>بيانات <em>حسابي</em></h2><p>كل بيانات حسابك وعضويتك ورصيدك في مكان واحد.</p></div><button className="secondary" onClick={()=>setActiveView('store')}>العودة للمتجر</button></div><div className="profile-identity-card"><span className="profile-avatar">{(customerName||'H').trim().charAt(0).toUpperCase()}</span><div><small>{isAdmin?'حساب إدارة HAMO STORE':'حساب عميل HAMO STORE'}</small><h3>{customerName}</h3><span>{user.email||'لا يوجد بريد إلكتروني مسجل'}</span></div><b className="profile-member-pill">{isAdmin?adminRoleLabel:(memberTier?.name||'عضو جديد')}</b></div><div className="profile-edit-toolbar"><button type="button" className="secondary" onClick={startProfileEdit}>تعديل البيانات الشخصية</button>{profileMessage&&<small role="status">{profileMessage}</small>}</div>{profileEditing&&<form className="profile-edit-form" onSubmit={saveCustomerProfile}><label>الاسم الكامل<input required maxLength="80" value={profileForm.full_name} onChange={e=>setProfileForm({...profileForm,full_name:e.target.value})} placeholder="اكتب اسمك"/></label><label>رقم الهاتف<input type="tel" maxLength="20" value={profileForm.phone} onChange={e=>setProfileForm({...profileForm,phone:e.target.value})} placeholder="01xxxxxxxxx"/></label><div><button className="primary" disabled={profileSaving}>{profileSaving?'جاري الحفظ...':'حفظ التغييرات'}</button><button type="button" className="secondary" onClick={()=>setProfileEditing(false)}>إلغاء</button></div></form>}<div className="profile-info-grid"><article><small>الاسم</small><strong>{customerName||'—'}</strong></article><article><small>البريد الإلكتروني</small><strong>{user.email||'غير مسجل'}</strong></article><article><small>رقم الهاتف</small><strong>{user.phone||user.user_metadata?.phone||user.user_metadata?.phone_number||user.user_metadata?.mobile||'غير مضاف'}</strong></article><article><small>تاريخ إنشاء الحساب</small><strong>{user.created_at?new Date(user.created_at).toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'}):'—'}</strong></article><article className="profile-id-card"><small>معرّف الحساب</small><strong>{user.id}</strong></article></div><section className="member-dashboard">
<div className="member-dashboard-heading"><div><small>HAMO STORE · MEMBER DASHBOARD</small><h3>لوحة <em>حسابك</em></h3><p>ملخص رصيدك ومشترياتك ونشاطك في المتجر</p></div><span className="member-tier-badge">✦ {isAdmin?adminRoleLabel:(memberTier?.name||'عضو جديد')}</span></div>
<div className="member-metrics-grid">
<article className="member-metric-card balance"><span className="member-metric-icon">{isAdmin?'＄':'◈'}</span><small>{isAdmin?'رصيد مورد HAMO STORE · SMMFedex':'الرصيد المتاح'}</small>{isAdmin?<>{adminSupplierBalance?<><strong style={{color:'#f0cf83'}}>{adminSupplierBalance.amountEgp.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</strong><span>الرصيد الأصلي: {adminSupplierBalance.sourceAmount.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:5})} {adminSupplierBalance.currency}</span><span>سعر التحويل: {adminSupplierBalance.exchangeRate.toLocaleString('en-US')} جنيه/دولار</span><span>آخر تحديث: {new Date(adminSupplierBalance.checkedAt).toLocaleString('ar-EG')}</span></>:<strong>{adminSupplierBalanceLoading?'جاري جلب الرصيد...':'الرصيد غير متاح حالياً'}</strong>}{adminSupplierBalanceError&&<span role="alert">{adminSupplierBalanceError}</span>}<button type="button" onClick={loadAdminSupplierBalance} disabled={adminSupplierBalanceLoading}>{adminSupplierBalanceLoading?'جاري التحديث...':'تحديث رصيد المورد'}</button></>:<><strong>{formatDisplayMoney(walletBalance)}</strong><button type="button" onClick={()=>setActiveView('wallet')}>＋ شحن الرصيد</button></>}</article>
<article className="member-metric-card spent"><span className="member-metric-icon">↗</span><small>إجمالي المشتريات المكتملة</small><strong>{Number(totalCustomerSpend||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</strong><span>قيمة الطلبات المكتملة فقط</span></article>
<article className="member-metric-card orders"><span className="member-metric-icon">▤</span><small>إجمالي الطلبات</small><strong>{myOrders.length.toLocaleString('en-US')}</strong><button type="button" onClick={()=>setActiveView('orders')}>عرض كل الطلبات</button></article>
<article className="member-metric-card completed"><span className="member-metric-icon">✓</span><small>الطلبات المنفذة</small><strong>{completedOrdersCount.toLocaleString('en-US')}</strong><span>من إجمالي {myOrders.length.toLocaleString('en-US')} طلب</span></article>
</div>
<div className="member-progress-card"><div className="member-progress-top"><div><small>{isAdmin?'صلاحية الحساب':'مستوى العضوية'}</small><strong>{isAdmin?adminRoleLabel:(memberTier?.name||'عضو جديد')}</strong></div><b>{isAdmin?'حساب إدارة HAMO STORE':`خصمك الحالي ${memberDiscountRate}%`}</b></div><div className="member-progress-track"><span style={{width:memberProgress+'%'}}/></div><div className="member-progress-bottom">{isAdmin?<><span>صلاحيات الإدارة حسب دور الحساب</span><strong>{adminRoleLabel}</strong></>:nextMemberTier?<><span>تقدمك نحو {nextMemberTier.name}</span><strong>متبقي {(nextMemberTier.min-totalCustomerSpend).toLocaleString('en-US')} جنيه</strong></>:<><span>وصلت لأعلى مستوى عضوية</span><strong>VIP ✦</strong></>}</div></div>
<div className="member-recent-orders"><div className="member-recent-heading"><div><small>YOUR ACTIVITY</small><h3>آخر الطلبات</h3></div><button type="button" onClick={()=>setActiveView('orders')}>عرض الكل ←</button></div>{ordersLoading?<p className="member-empty">جاري تحميل الطلبات...</p>:recentCustomerOrders.length===0?<p className="member-empty">لسه مفيش طلبات. ابدأ أول طلب ليك من خدمات HAMO STORE.</p>:recentCustomerOrders.map(item=><article className="member-recent-order" key={item.id}><div><strong>{item.service||'طلب خدمة'} · {item.package_name||''}</strong><small>#{item.order_number??String(item.id).slice(-8)} · {new Date(item.created_at).toLocaleDateString('ar-EG')}</small></div><div><b>{item.price_label||'—'}</b><span className={'member-order-status status-'+getCustomerOrderStatus(item)}>{({pending:'قيد الانتظار',processing:'جاري التنفيذ',completed:'مكتمل',partial:'تنفيذ جزئي',cancelled:'ملغي',rejected:'مرفوض'})[getCustomerOrderStatus(item)]||'قيد المراجعة'}</span></div></article>)}</div>
</section><div className="profile-actions"><button className="primary" onClick={()=>setActiveView('orders')}>متابعة طلباتي</button><button className="secondary" onClick={()=>setActiveView('support')}>التواصل مع الدعم</button></div></section>}{user && activeView==='wallet' && <section className="account-dashboard wrap" id="wallet-page"><div className="account-heading"><div><div className="eyebrow">HAMO STORE WALLET</div><h2>إضافة <em>أموال</em></h2><p>اختر وسيلة الدفع المناسبة واشحن حسابك بأمان وسرعة.</p></div><button className="secondary" onClick={()=>setActiveView('store')}>العودة للمتجر</button></div><section className="wallet-notifications service-admin-list"><div className="wallet-notifications-head"><h3>إشعارات المحفظة</h3><span>{unreadWalletCount?unreadWalletCount+' غير مقروء':'محدّث'}</span></div>{walletNotifications.length===0?<p>لا توجد إشعارات جديدة.</p>:walletNotifications.map(item=><article className="service-admin-row" key={item.id}><div><b>{item.title}</b><small>{item.message}</small><small>{new Date(item.created_at).toLocaleString('ar-EG')}</small></div></article>)}</section><div className="wallet-overview wallet-top-balance"><article className="wallet-overview-card wallet-overview-primary"><span>رصيدك الحالي</span><strong>{formatDisplayMoney(walletBalance)}</strong><small>القيمة المعروضة بعملة {displayCurrency} · الرصيد الأصلي محفوظ بالجنيه المصري، ويُضاف بعد اعتماد التحويل فقط</small></article></div>{depositSuccess&&<section className="wallet-deposit-success" role="status"><div className="wallet-success-icon">✓</div><div className="wallet-success-kicker">HAMO STORE · PAYMENT REQUEST</div><h3>تم استلام طلب الإيداع بنجاح</h3><p>إيصال التحويل وصلنا، وطلبك دلوقتي قيد المراجعة. الرصيد هيتضاف تلقائيًا بعد التأكد من التحويل.</p><div className="wallet-success-details"><div><span>رقم الطلب</span><strong dir="ltr">#{String(depositSuccess.id).slice(-8).toUpperCase()}</strong></div><div><span>المبلغ</span><strong>{Number(depositSuccess.amount).toLocaleString("ar-EG")} جنيه</strong></div><div><span>وسيلة الدفع</span><strong>{depositSuccess.payment_method}</strong></div><div><span>الحالة</span><strong className="wallet-success-pending">قيد المراجعة</strong></div><div><span>تاريخ الطلب</span><strong>{new Date(depositSuccess.created_at).toLocaleString("ar-EG")}</strong></div></div><div className="wallet-success-actions"><button type="button" onClick={()=>setDepositSuccess(null)}>حسنًا</button><button type="button" onClick={()=>{setDepositSuccess(null);document.querySelector('.wallet-ledger')?.scrollIntoView({behavior:'smooth',block:'start'});}}>سجل العمليات</button></div></section>}<div className="wallet-layout"><form className="service-editor wallet-deposit-form" onSubmit={depositForm.payment_method==="Paymob"?startPaymobCheckout:submitDeposit}><div className="wallet-payment-heading"><div className="eyebrow">HAMO STORE · SECURE CHECKOUT</div><h3>طرق الدفع <span>✦</span></h3><p>اختر وسيلة الدفع المناسبة لإضافة الرصيد</p></div><div className="wallet-usd-rate-card"><div><span className="wallet-rate-icon">$</span><div><b>سعر الدولار اليوم</b><small>سعر التحويل المعتمد في HAMO STORE</small></div></div><strong>1 USD = {Number(pricingSettings.usd_egp_rate||pricingSettings.p2p_rate||55.25).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} جنيه</strong></div><div className="wallet-step-title"><i>1</i><h3>اختر وسيلة الدفع</h3></div><div className="wallet-method-grid" role="group" aria-label="طرق الدفع">
<button type="button" className={"wallet-method-card "+(depositForm.payment_method==="Vodafone Cash"?"active":"")} onClick={()=>{setDepositForm({...depositForm,payment_method:"Vodafone Cash"});setDepositReceiptFile(null);}}><span className="wallet-method-icon pay-vodafone" aria-hidden="true"><img src="https://cdn.simpleicons.org/vodafone/E60000" alt="Vodafone" loading="lazy"/></span><b>Vodafone Cash</b><small>محفظة فودافون</small></button>
<button type="button" className={"wallet-method-card "+(depositForm.payment_method==="Orange Cash"?"active":"")} disabled aria-disabled="true"><span className="wallet-method-icon pay-orange" aria-hidden="true"><span className="orange-logo">orange</span></span><b>Orange Cash</b><small>قريبًا · بانتظار تفعيل الاستلام</small></button>
<button type="button" className={"wallet-method-card "+(depositForm.payment_method==="WE Cash"?"active":"")} disabled aria-disabled="true"><span className="wallet-method-icon pay-we" aria-hidden="true"><span className="we-logo">WE</span></span><b>WE Cash</b><small>قريبًا · بانتظار تفعيل الاستلام</small></button>
<button type="button" className={"wallet-method-card "+(depositForm.payment_method==="InstaPay"?"active":"")} onClick={()=>setDepositForm({...depositForm,payment_method:"InstaPay"})}><span className="wallet-method-icon instapay-mark" aria-hidden="true"><span className="instapay-logo"><img src="https://upload.wikimedia.org/wikipedia/commons/2/20/InstaPay_Logo.png" alt="InstaPay" loading="lazy"/></span></span><b>InstaPay</b><small>تحويل فوري</small></button>
<button type="button" className={"wallet-method-card "+(depositForm.payment_method==="Bank Transfer"?"active":"")} onClick={()=>setDepositForm({...depositForm,payment_method:"Bank Transfer"})}><span className="wallet-method-icon wallet-bank-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M5 17 24 6l19 11v4H5zm4 5h5v16H9zm12 0h6v16h-6zm13 0h5v16h-5zM5 41h38v3H5z" fill="#f0cf87"/></svg></span><b>تحويل بنكي</b><small>بنك الإسكندرية</small></button>
<button type="button" className={"wallet-method-card "+(depositForm.payment_method==="Paymob"?"active":"")} onClick={()=>setDepositForm({...depositForm,payment_method:"Paymob"})}><span className="wallet-card-brands" aria-hidden="true"><img src="https://cdn.simpleicons.org/visa/1A1F71" alt="Visa" loading="lazy"/><img src="https://cdn.simpleicons.org/mastercard/EB001B" alt="Mastercard" loading="lazy"/></span><b>البطاقات البنكية</b><small>Visa · Mastercard</small><em>دفع آمن عبر Paymob · وضع الاختبار</em></button>
</div>{depositForm.payment_method==='Bank Transfer'?<div className="wallet-payment-details"><div className="wallet-rate-note"><b>التحويل البنكي · بنك الإسكندرية</b><span>حوّل المبلغ إلى الحساب التالي، ثم أرسل بيانات التحويل للمراجعة.</span></div><div className="wallet-payment-instructions"><p><b>اسم المستفيد:</b> Mohamed abdelmnm</p><p><b>البنك:</b> BANK OF ALEXANDRIA S A E</p><p><b>رقم الحساب / IBAN:</b></p><div className="wallet-copy-number"><strong style={{fontSize:13,overflowWrap:'anywhere'}}>EG330005101100000111368607001</strong><button type="button" onClick={()=>{navigator.clipboard?.writeText('EG330005101100000111368607001');setWalletNumberCopied(true);window.setTimeout(()=>setWalletNumberCopied(false),2200);}}>{walletNumberCopied?'تم النسخ ✓':'نسخ IBAN'}</button></div><small>تأكد من اسم المستفيد والبنك قبل تأكيد التحويل.</small></div></div>:depositForm.payment_method==='InstaPay'?<div className="wallet-payment-details"><div className="wallet-rate-note"><b>الدفع عبر InstaPay</b><span>اضغط الزر لفتح رابط الدفع مباشرةً في تطبيق InstaPay.</span></div><div className="wallet-instapay-recipient"><span>حساب الاستلام</span><strong>{paymentSettings.instapay_address||'mohamedabdelmnm@instapay'}</strong><button type="button" onClick={()=>{navigator.clipboard?.writeText(paymentSettings.instapay_address||'mohamedabdelmnm@instapay');setWalletNumberCopied(true);window.setTimeout(()=>setWalletNumberCopied(false),2200);}}>{walletNumberCopied?'تم النسخ ✓':'نسخ عنوان InstaPay'}</button></div><a className="wallet-instapay-open" href={paymentSettings.instapay_payment_url||"https://ipn.eg/S/mohamedabdelmnm/instapay/9ZH842"} target="_blank" rel="noopener noreferrer">↗ افتح تطبيق InstaPay وادفع الآن</a><div className="wallet-payment-instructions"><b>طريقة الشحن</b><ol><li>اضغط «افتح تطبيق InstaPay وادفع الآن» وأكمل التحويل داخل التطبيق.</li><li>ارجع إلى HAMO STORE واضغط «تأكيد الإيداع الآن».</li><li>أرسل طلب الإيداع وانتظر مراجعة التحويل وإضافة الرصيد.</li></ol></div></div>:depositForm.payment_method==='Vodafone Cash'?<div className="wallet-payment-details"><div className="wallet-rate-note"><b>رقم فودافون كاش</b><span>حوّل المبلغ إلى الرقم التالي</span></div><div className="wallet-copy-number"><strong>{paymentSettings.vodafone_cash_number||'01031921290'}</strong><button type="button" onClick={copyWalletNumber}>{walletNumberCopied?'تم النسخ ✓':'نسخ الرقم'}</button></div><div className="wallet-payment-instructions"><b>طريقة الإيداع</b><ol><li>حوّل المبلغ المطلوب إلى رقم فودافون كاش الموضح بالأعلى.</li><li>اكتب رقم المحفظة التي أرسلت منها التحويل، ثم اضغط «تأكيد الإيداع الآن».</li></ol></div></div>:depositForm.payment_method==='Paymob'?<div className="wallet-payment-details"><div className="wallet-rate-note"><b>الدفع الآمن عبر Paymob</b><span>سيتم تحويلك إلى صفحة دفع Paymob لإتمام الدفع بالبطاقة. لا تدخل بيانات البطاقة داخل HAMO STORE.</span></div><div className="wallet-payment-instructions"><b>ملاحظات مهمة</b><ol><li>تأكد من المبلغ ورقم هاتفك المسجل في الحساب.</li><li>أكمل الدفع داخل صفحة Paymob الآمنة.</li><li>يُضاف الرصيد بعد تأكيد إشعار الدفع من Paymob.</li></ol><small>وضع الاختبار مفعّل حاليًا؛ لن يتم تحصيل أموال حقيقية.</small></div></div>:<div className="wallet-other-method-note">اختار وسيلة الدفع، اكتب المبلغ، ثم أكد طلب الإيداع.</div>}<div className="wallet-step-title"><i>2</i><h3>بيانات التحويل</h3></div><label>المبلغ المراد شحنه بالجنيه<input type="number" min="1" step="0.01" required value={depositForm.amount} onChange={e=>setDepositForm({...depositForm,amount:e.target.value})} placeholder="اكتب المبلغ بالجنيه"/></label><div className="wallet-quick-amounts" aria-label="مبالغ سريعة">{[50,100,200,500,1000].map(value=><button type="button" key={value} className={Number(depositForm.amount)===value?"active":""} onClick={()=>setDepositForm({...depositForm,amount:String(value)})}>{value} جنيه</button>)}</div>{depositForm.payment_method==='Paymob'&&<label>رقم الموبايل المصري لاستكمال الدفع<input type="tel" inputMode="tel" autoComplete="tel" required value={depositForm.phone} onChange={e=>setDepositForm({...depositForm,phone:e.target.value})} placeholder="01XXXXXXXXX"/></label>}{depositForm.payment_method!=='Paymob'&&depositForm.payment_method!=='Vodafone Cash'&&<label className="wallet-receipt-upload">إرفاق إيصال التحويل (JPG / PNG / WEBP / PDF · حتى 5MB)<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>{const files=e.currentTarget.files;setDepositReceiptFile(files&&files.length?files.item(0):null);}}/>{depositReceiptFile&&<small>الملف المختار: {depositReceiptFile.name}</small>}</label>}<div className="wallet-conversion-inline">يعادل تقريبًا <b>{depositForm.amount&&Number.isFinite(Number(depositForm.amount))?(Number(depositForm.amount)/Number(pricingSettings.usd_egp_rate||55.25)).toFixed(2):"0.00"} دولار</b></div>{depositForm.payment_method!=='Paymob'&&<label>{depositForm.payment_method==='Vodafone Cash'?'رقم الموبايل الذي حوّلت منه':depositForm.payment_method==='InstaPay'?'اسم أو حساب InstaPay المُحوِّل':'اسم صاحب الحساب المُحوِّل'}<input required value={depositForm.sender_name} onChange={e=>setDepositForm({...depositForm,sender_name:e.target.value})} placeholder={depositForm.payment_method==='Vodafone Cash'?'01XXXXXXXXX':'اكتب الاسم أو الحساب المُحوِّل'}/></label>}<label>ملاحظات إضافية (اختياري)<textarea value={depositForm.customer_note} onChange={e=>setDepositForm({...depositForm,customer_note:e.target.value})} placeholder="أي تفاصيل تساعدنا في مراجعة التحويل"/></label><button className="order-submit" disabled={depositSaving||(!['Vodafone Cash','InstaPay','Bank Transfer','Paymob'].includes(depositForm.payment_method))}>{depositSaving?'جاري التجهيز...':depositForm.payment_method==='Paymob'?'الانتقال للدفع الآمن':'تأكيد الإيداع الآن'}</button><small className="wallet-warning">تنبيه: التحويلات اليدوية تُراجع أولًا. مدفوعات Paymob تُضاف بعد تأكيد إشعار الدفع من السيرفر.</small></form><div className="service-admin-list wallet-deposit-history"><div className="wallet-deposit-history-head"><h3>طلبات الإيداع</h3><span>{depositRequests.filter(dep=>dep.user_id===user.id).length} طلب</span></div>{depositRequests.filter(dep=>dep.user_id===user.id).length===0?<p>لا توجد طلبات إيداع حتى الآن.</p>:<>{depositRequests.filter(dep=>dep.user_id===user.id).slice(0,depositHistoryExpanded?depositRequests.filter(dep=>dep.user_id===user.id).length:3).map(dep=><article className="service-admin-row" key={dep.id}><div><b>{dep.amount} جنيه · {dep.payment_method}</b><small>{dep.status==='pending'?'قيد المراجعة':dep.status==='approved'?'تم الاعتماد':'مرفوض'}</small></div></article>)}{depositRequests.filter(dep=>dep.user_id===user.id).length>3&&<button type="button" className="wallet-history-toggle" onClick={()=>setDepositHistoryExpanded(v=>!v)}>{depositHistoryExpanded?'عرض أقل':`عرض كل الطلبات (${depositRequests.filter(dep=>dep.user_id===user.id).length})`}</button>}</>}</div></div><div className="service-admin-list wallet-ledger wallet-invoice-history"><h3>سجل عمليات المحفظة</h3>{walletTransactions.length===0?<p>لا توجد عمليات مسجلة حتى الآن.</p>:walletTransactions.map(tx=>{const isCredit=Number(tx.amount)>0&&tx.transaction_type!=='refund';const linkedDeposit=depositRequests.find(dep=>String(dep.id)===String(tx.reference_id)||String(dep.id)===String(tx.deposit_id));return <article className="wallet-invoice-card" key={tx.id}><div className="wallet-invoice-row"><span>المعرّف</span><strong className="wallet-invoice-id">#{String(tx.reference_id||tx.id).slice(-8).toUpperCase()}</strong></div><div className="wallet-invoice-row"><span>التاريخ</span><strong>{new Date(tx.created_at).toLocaleString('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}</strong></div><div className="wallet-invoice-row"><span>طريقة الدفع</span><strong>{linkedDeposit?.payment_method||tx.payment_method|| (tx.transaction_type==='purchase'?'رصيد المحفظة':tx.transaction_type==='refund'?'استرداد':'إضافة رصيد')}</strong></div><div className="wallet-invoice-row"><span>المبلغ</span><strong className={Number(tx.amount)>=0?'wallet-invoice-credit':'wallet-invoice-debit'}>{Number(tx.amount)>0?'+':''}{Number(tx.amount).toFixed(2)} جنيه</strong></div>{isCredit&&<div className="wallet-invoice-row wallet-invoice-download"><span>تحميل الفاتورة</span><button type="button" onClick={()=>printWalletInvoice(tx)}>تحميل الفاتورة PDF</button></div>}</article>})}</div></section>}{user && activeView==='orders' && <section className="account-dashboard wrap orders-smm-page">
<div className="orders-reference-heading">
  <div><div className="eyebrow">HAMO STORE · ORDER CENTER</div><h2>الطلبات</h2><p>متابعة وتتبع حالة كل طلباتك السابقة والحالية فورياً.</p></div>
  <button type="button" className="secondary" onClick={refreshMyOrders} disabled={ordersLoading}>{ordersLoading?'جاري التحديث...':'تحديث ↻'}</button>
</div>
<div className="orders-reference-search"><input value={myOrdersQuery} onChange={e=>setMyOrdersQuery(e.target.value)} placeholder="البحث في الطلبات (بالمعرف، الرابط، أو الخدمة)." aria-label="البحث في طلباتي"/><span>⌕</span></div>
<div className="orders-reference-filters">
{[{key:'all',label:'الكل',icon:'▰'},{key:'pending',label:'قيد الانتظار',icon:'⌛'},{key:'processing',label:'قيد التنفيذ',icon:'⟳'},{key:'completed',label:'مكتمل',icon:'✓'},{key:'partial',label:'مكتمل جزئي',icon:'◔'},{key:'cancelled',label:'ملغي / مرفوض',icon:'×'}].map(tab=><button type="button" key={tab.key} className={myOrdersStatus===tab.key?'active':''} onClick={()=>setMyOrdersStatus(tab.key)}><span>{tab.icon}</span>{tab.label}<small>{tab.key==='all'?myOrders.length:myOrders.filter(x=>tab.key==='cancelled'?['cancelled','rejected'].includes(getCustomerOrderStatus(x)):getCustomerOrderStatus(x)===tab.key).length}</small></button>)}
</div>
<div className="orders-reference-stats">
<article><strong>{myOrders.length}</strong><span>إجمالي الطلبات</span></article>
<article><strong>{myOrders.filter(x=>getCustomerOrderStatus(x)==='pending').length}</strong><span>قيد الانتظار</span></article>
<article><strong>{myOrders.filter(x=>getCustomerOrderStatus(x)==='processing').length}</strong><span>قيد التنفيذ</span></article>
</div>
<div className="orders-reference-cards-wrap">{orderStatusNotice&&<div className="orders-status-live" role="status">{orderStatusNotice}<button type="button" onClick={()=>setOrderStatusNotice('')}>إغلاق</button></div>}
{ordersLoading?<p className="smm-orders-empty">جاري تحميل طلباتك...</p>:visibleMyOrders.length===0?<p className="smm-orders-empty">{myOrders.length?'لا توجد طلبات مطابقة للبحث أو الحالة المحددة.':'لا توجد طلبات مسجلة في هذا القسم. يمكنك إنشاء طلب جديد في أي وقت.'}</p>:<div className="orders-cards-list">{visibleMyOrders.map(item=>{const st=getCustomerOrderStatus(item);const label=st==='pending'?'قيد الانتظار':st==='processing'?'قيد التنفيذ':st==='completed'?'مكتمل':st==='partial'?'مكتمل جزئي':st==='cancelled'?'ملغي':st==='rejected'?'مرفوض':'قيد الانتظار';const service=servicesData.find(row=>row.provider==='smmfedex'&&String(row.provider_service_id)===String(item.provider_service_id));const canCancel=item.provider==='smmfedex'&&item.provider_order_id&&service?.provider_cancel===true&&!['completed','partial','cancelled','rejected'].includes(st);const canRefill=item.provider==='smmfedex'&&item.provider_order_id&&service?.provider_refill===true&&!['completed','partial','cancelled','rejected'].includes(st);return <article className="orders-customer-card" key={item.id}>
<div className="orders-customer-card-head"><div><small>رقم الطلب</small><strong><bdi>{item.order_number??item.id}</bdi></strong>{item.provider_order_id&&<small>رقم التنفيذ: <bdi>{item.provider_order_id}</bdi></small>}</div><span className={'smm-order-status smm-order-'+st.replace(/[^a-z]/g,'')}>{label}</span></div>
<div className="orders-customer-service"><strong>{item.service||'طلب خدمة'}</strong>{item.package_name&&<small>{item.package_name}</small>}</div>
<div className="orders-customer-grid">
<div><small>التكلفة</small><strong>{item.price_label&&item.price_label!=='تكلفة المورد غير مؤكدة'?item.price_label:service&&Number.isFinite(Number(service.price))?(Number(service.price)*Number(item.quantity||1000)/1000).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' جنيه':'—'}</strong></div>
<div><small>الكمية</small><strong><bdi>{Number(item.quantity||1).toLocaleString('en-US')}</bdi></strong></div>
<div><small>عداد البداية</small><strong><bdi>{item.provider_start_count==null?'—':Number(item.provider_start_count).toLocaleString('en-US')}</bdi></strong></div>
<div><small>العدد المتبقي</small><strong><bdi>{item.provider_remains==null?'—':Number(item.provider_remains).toLocaleString('en-US')}</bdi></strong></div>
</div>
<div className="orders-customer-card-foot"><small>{new Date(item.created_at).toLocaleString('ar-EG')}</small>{item.account_identifier&&(String(item.account_identifier).startsWith('https://')||String(item.account_identifier).startsWith('http://'))?<a href={item.account_identifier} target="_blank" rel="noreferrer" className="orders-reference-table-link">فتح الرابط</a>:null}</div>
<div className="orders-customer-actions">{item.provider==='smmfedex'&&item.provider_order_id&&(!['completed','partial','cancelled','rejected'].includes(st)||item.provider_start_count==null||item.provider_remains==null)&&<button type="button" className="status-action" onClick={()=>syncProviderOrder(item).then(()=>setOrderStatusNotice('تم تحديث بيانات الطلب من المورد.')).catch(error=>setOrderStatusNotice(error.message))}>تحديث البيانات</button>}{canCancel&&<button type="button" className="status-action" disabled={['processing','submitted','success'].includes(String(item.cancel_action_status||''))} onClick={()=>requestCustomerSupplierAction(item,'cancel')}>{item.cancel_action_status==='processing'?'جاري إرسال الإلغاء':item.cancel_action_status==='submitted'||item.cancel_action_status==='success'?'تم إرسال الإلغاء':'إلغاء الطلب'}</button>}{canRefill&&<button type="button" className="status-action" disabled={['processing','submitted','success'].includes(String(item.refill_action_status||''))} onClick={()=>requestCustomerSupplierAction(item,'refill')}>{item.refill_action_status==='processing'?'جاري إرسال التعويض':item.refill_action_status==='submitted'||item.refill_action_status==='success'?'تم إرسال التعويض':'طلب تعويض'}</button>}{['completed','partial'].includes(st)&&<button type="button" className="status-action" onClick={()=>repeatCustomerOrder(item)}>تكرار الطلب</button>}</div>
</article>})}</div>}
</div>
<p className="smm-orders-footnote">الطلبات قيد الانتظار: يجري تجهيزها لبدء التنفيذ. الوقت يختلف حسب الخدمة والضغط، وسيظهر تحديث الحالة هنا تلقائيًا عند وصوله.</p>
</section>}{activeView==='store' && <><section className="services wrap" id="services">

<section className="provider-catalog provider-catalog-unified smm-order-page">
<div className="provider-catalog-head"><div><div className="eyebrow">HAMO STORE · SOCIAL SERVICES</div><h3>كل خدمات السوشيال ميديا</h3><p>اختار منصتك، استعرض الخدمات المتاحة وأسعارها، واطلب مباشرة من نفس الصفحة.</p></div></div>
<div className="catalog-tools compact-catalog-search"><label className="catalog-search"><span aria-hidden="true">⌕</span><input type="search" value={catalogQuery} onChange={e=>{setCatalogQuery(e.target.value);setProviderCatalogLimit(30);}} placeholder="ابحث عن خدمة أو باقة..." aria-label="ابحث عن خدمة أو باقة"/></label></div>
<div className="smm-inline-order">
{providerOrderError&&<div className="smm-order-validation" role="alert" tabIndex={-1}><span className="smm-order-validation-icon">!</span><strong>{providerOrderError}</strong><button type="button" aria-label="إغلاق التنبيه" onClick={()=>setProviderOrderError('')}>×</button></div>}

<div className="smm-platform-grid" aria-label="اختيار المنصة"><button type="button" className={"smm-platform-tile"+(providerModalCategory==='all'&&!selectedRechargeCategory?' active':'')} aria-label="الكل" title="الكل" onClick={()=>{setSelectedRechargeCategory('');setCatalogCategory('all');setProviderModalCategory('all');setProviderSubcategory('__cheapest__');setProviderModalSearch('');setProviderDebouncedSearch('');setProviderVisibleCount(100);setProviderDetail(null);setProviderDetailQuantity('');setProviderDetailLink('');setSmmDropdownOpen('services-collapsed');}}><span className="smm-platform-icon brand-all"><Layers size={25}/></span><small>الكل</small></button>{providerPlatforms.filter(item=>item.value==='pubg-recharge'?servicesData.some(x=>!x.provider&&x.active&&x.category==='pubg'):item.value==='coins-recharge'?servicesData.some(x=>!x.provider&&x.active&&x.category==='tiktok'&&/coin|عملة|عملات/i.test((x.name||'')+' '+(x.package_name||''))):(servicesData.some(x=>x.active&&((x.provider==='smmfedex'&&getProviderPlatform(x)===item.value)||(!x.provider&&getProviderPlatform(x)===item.value)))||['linkedin','kwai','google-reviews','subscriptions'].includes(item.value))).map(item=><button type="button" key={item.value} className={'smm-platform-tile'+((item.value==='pubg-recharge'&&selectedRechargeCategory==='pubg'||item.value==='coins-recharge'&&selectedRechargeCategory==='tiktok'||!['pubg-recharge','coins-recharge'].includes(item.value)&&!selectedRechargeCategory&&providerModalCategory===item.value)?' active':'')} aria-label={item.label} title={item.label} onClick={()=>{if(item.value==='pubg-recharge'||item.value==='coins-recharge'){const category=item.value==='pubg-recharge'?'pubg':'tiktok';setSelectedRechargeCategory(category);setCatalogCategory(category);setCatalogQuery('');setProviderDetail(null);setSmmDropdownOpen('services-collapsed');return;}setSelectedRechargeCategory('');setProviderModalCategory(item.value);setProviderSubcategory('__cheapest__');setProviderVisibleCount(100);setProviderDetail(null);setProviderDetailQuantity('');setProviderDetailLink('');setSmmDropdownOpen('services-collapsed');}}><span className={`smm-platform-icon brand-${item.logo}`}>{item.logo==="pubg"?<Gamepad2 size={26}/>:item.value==="coins-recharge"?<CircleDollarSign size={26}/>:item.logo==="layers"?<Layers size={26}/>:item.value==="social"?<Layers size={26}/>:<img src={item.value==="linkedin"?"https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6/svgs/brands/linkedin.svg":item.value==="kwai"?"https://cdn.jsdelivr.net/npm/simple-icons@v16/icons/kuaishou.svg":`https://cdn.jsdelivr.net/npm/simple-icons@v16/icons/${item.logo}.svg`} alt={item.label} loading="lazy"/>}</span><small>{item.label}</small></button>)}</div>
{manualPlatformServices.length>0&&<section className="smm-recharge-packages" aria-live="polite"><div className="home-section-heading"><h3>خدمات {providerPlatforms.find(x=>x.value===providerModalCategory)?.label||'المنصة'}</h3></div><div className="package-grid">{manualPlatformServices.map(item=><article className="package-card" key={item.id}><div className="package-card-top"><span>{item.package_name}</span><small><i/> متاح</small></div><p className="package-card-description">{item.name}</p><strong>{formatDisplayMoney(item.price)}</strong>{item.description&&<p className="package-card-description">{item.description}</p>}<button type="button" className="package-order" onClick={()=>openOrder(item.name,item.package_name,Number(item.price).toLocaleString('en-US')+' جنيه',item.field_label,item)}>اطلب الآن <ArrowLeft size={15}/></button></article>)}</div></section>}
{selectedRechargeCategory&&<section className="smm-recharge-packages" aria-live="polite">
<div className="home-section-heading"><h3>{selectedRechargeCategory==='pubg'?'باقات شحن PUBG Mobile UC':'باقات شحن عملات TikTok'}</h3><button type="button" onClick={()=>setSelectedRechargeCategory('')}>إغلاق</button></div>
<div className="package-grid">{servicesData.filter(item=>!item.provider&&item.active&&item.category===selectedRechargeCategory&&(selectedRechargeCategory!=='tiktok'||/coin|عملة|عملات/i.test((item.name||'')+' '+(item.package_name||'')))).sort((a,b)=>Number(a.price)-Number(b.price)).map(item=><article className="package-card" key={item.id}><div className="package-card-top"><span>{item.package_name}</span><small><i/> متاح</small></div><p className="package-card-description">{item.name}</p><strong>{formatDisplayMoney(item.price)}</strong><button type="button" className="package-order" onClick={()=>openOrder(item.name,item.package_name,Number(item.price).toLocaleString('en-US')+' جنيه',item.field_label,item)}>اطلب الآن <ArrowLeft size={15}/></button></article>)}</div>
{!servicesLoading&&!servicesData.some(item=>!item.provider&&item.active&&item.category===selectedRechargeCategory&&(selectedRechargeCategory!=='tiktok'||/coin|عملة|عملات/i.test((item.name||'')+' '+(item.package_name||''))))&&<div className="catalog-empty">لا توجد باقات متاحة حاليًا.</div>}
</section>}
<label className="smm-form-field smm-service-search"><span>بحث</span><div className="smm-search-control"><input type="search" value={providerModalSearch} onChange={e=>{setProviderModalSearch(e.target.value);setProviderVisibleCount(100);}} placeholder="ابحث عن خدمة..." autoComplete="off" disabled={!providerModalCategory&&providerModalCategory!=='all'} /><button type="button" aria-label="مسح البحث" disabled={!providerModalSearch} onClick={()=>{setProviderModalSearch("");setProviderDebouncedSearch("");setProviderVisibleCount(100);}}>×</button></div></label>
<section className="smm-service-browser">
<div className="smm-browser-heading"><strong>{providerPlatforms.find(x=>x.value===providerModalCategory)?.label||'كل المنصات'}</strong><span>{filteredProviderServices.length.toLocaleString('en-US')} خدمة</span></div>
<div className="smm-form-field smm-category-select"><span>الفئة</span><button type="button" className="smm-category-trigger" aria-expanded={smmDropdownOpen==='category'} onClick={()=>setSmmDropdownOpen(v=>v==='category'?'':'category')}><span className="smm-category-trigger-copy"><span className="smm-category-logo"><Layers size={18}/></span><b>{providerSubcategory==='__offers__'?'عروض HAMO STORE':providerSubcategory==='__cheapest__'?(cheapestSupplierCategory||'لا توجد فئات متاحة'):providerSubcategory}</b></span><span className="smm-category-chevron">{smmDropdownOpen==='category'?'⌃':'⌄'}</span></button>{smmDropdownOpen==='category'&&<div className="smm-category-overlay" role="presentation" onClick={()=>setSmmDropdownOpen('services-collapsed')}><div className="smm-category-dialog" role="dialog" aria-modal="true" aria-label="اختيار الفئة" onClick={e=>e.stopPropagation()}><div className="smm-category-options" role="listbox" aria-label="الفئات المتاحة">{storeServiceCategories.some(c=>c.id==='__offers__'&&c.active)&&<button type="button" role="option" aria-selected={providerSubcategory==='__offers__'} className={'smm-category-option'+(providerSubcategory==='__offers__'?' selected':'')} onClick={()=>{setProviderSubcategory('__offers__');setProviderModalCategory('all');setProviderDetail(null);setProviderDetailQuantity('');setProviderDetailLink('');setSmmDropdownOpen('services-collapsed');}}><span className="smm-category-radio">{providerSubcategory==='__offers__'?'●':''}</span><span className="smm-category-option-logo"><Zap size={17}/></span><span>{storeServiceCategories.find(c=>c.id==='__offers__')?.name||'عروض HAMO STORE'}</span></button>}{providerSupplierCategories.map(category=><button type="button" role="option" aria-selected={providerSubcategory===category||(providerSubcategory==='__cheapest__'&&category===cheapestSupplierCategory)} key={category} className={'smm-category-option'+(providerSubcategory===category||(providerSubcategory==='__cheapest__'&&category===cheapestSupplierCategory)?' selected':'')} onClick={()=>{setProviderSubcategory(category);setProviderDetail(null);setProviderDetailQuantity('');setProviderDetailLink('');setSmmDropdownOpen('services-collapsed');}}><span className="smm-category-radio">{providerSubcategory===category||(providerSubcategory==='__cheapest__'&&category===cheapestSupplierCategory)?'●':''}</span><span className="smm-category-option-logo">{providerPlatformLogo(providerModalCategory)?<img src={providerPlatformLogo(providerModalCategory)} alt="" loading="lazy"/>:<Layers size={17}/>}</span><span>{category}</span></button>)}</div></div></div>}</div><div className="smm-form-field smm-service-select"><span>الخدمة</span><button type="button" className="smm-category-trigger smm-service-heading-trigger" disabled={!filteredProviderServices.length} aria-expanded={smmDropdownOpen!=='services-collapsed'} onClick={()=>setSmmDropdownOpen(v=>v==='services-open'?'services-collapsed':'services-open')}><span className="smm-category-trigger-copy"><span className="smm-category-logo"><Layers size={18}/></span><b>{providerDetail?(providerDetail.name||providerDetail.package_name||'الخدمة المحددة')+' · #'+(providerDetail.service_code||providerDetail.provider_service_id||providerDetail.id):(smmDropdownOpen==='services-collapsed'?'اختار الخدمة':'إخفاء الخدمات')}</b></span><span className="smm-category-chevron">{smmDropdownOpen==='services-collapsed'?'⌄':'⌃'}</span></button>{smmDropdownOpen==='services-open'&&<><div className="smm-service-select-list" role="listbox" aria-label="الخدمات المتاحة">{filteredProviderServices.slice(0,providerVisibleCount).map(x=>{const isSelected=String(providerDetail?.id||'')===String(x.id);return <div className={'smm-service-entry'+(isSelected?' selected':'')} key={x.id}><button type="button" role="option" aria-selected={isSelected} className={'smm-service-option'+(isSelected?' selected':'')} onClick={()=>{setProviderDetail(x);setProviderDetailQuantity(String(x.provider_min||1));setProviderDetailLink('');setSmmDropdownOpen('services-collapsed');requestAnimationFrame(()=>{const linkField=document.querySelector('.smm-form-field input[dir="ltr"]');(linkField?.closest('.smm-form-field')||linkField)?.scrollIntoView({behavior:'smooth',block:'center'});linkField?.focus({preventScroll:true});});}}><span className="smm-service-option-id">{x.service_code||x.provider_service_id||x.id}</span><span className="smm-service-option-copy"><b>{x.name||x.package_name||'خدمة سوشيال ميديا'}</b>{getProviderServiceDescription(x)&&<small className="smm-service-option-description">{getProviderServiceDescription(x)}</small>}<small className="smm-service-option-price-inline">{getProviderPlatform(x)==='subscriptions'?'لكل اشتراك':'لكل 1000'}: {Number(x.price).toFixed(2)} جنيه</small></span><span className="smm-service-option-icon">{(providerPlatformLogo(getProviderPlatform(x))||getSubscriptionLogo(x))?<img src={providerPlatformLogo(getProviderPlatform(x))||getSubscriptionLogo(x)} alt="" loading="lazy"/>:<Layers size={18}/>}</span></button></div>})}</div>{filteredProviderServices.length>providerVisibleCount&&<button type="button" className="secondary smm-load-more" onClick={()=>setProviderVisibleCount(v=>v+100)}>عرض المزيد من الخدمات</button>}</>}</div>
{!filteredProviderServices.length&&!manualPlatformServices.length&&!servicesLoading&&<div className="catalog-empty"><strong>مفيش خدمات متاحة في الاختيار ده حاليًا</strong><span>اختار منصة أو قسم تاني لعرض الخدمات المتاحة.</span></div>}
</section>
{providerDetail?<>
{<div className="provider-detail-description" dir="rtl"><div className="provider-description-head"><span className="provider-description-icon">✦</span><div><b>تفاصيل الخدمة</b><small>الوصف الأصلي للخدمة</small></div><span className="provider-description-source">معلومات الخدمة</span></div><div className={'provider-description-content'+(providerDescriptionLoading?' is-loading':'')}>{providerDescriptionLoading?<><span className="provider-description-loader"/>جاري تحميل تفاصيل الخدمة...</>:getProviderServiceDescription(providerDetail)?<p>{getProviderServiceDescription(providerDetail)}</p>:<p className="provider-description-empty">{providerDescriptionError||'لا يوجد وصف متاح لهذه الخدمة حاليًا.'}</p>}</div></div>}<label className="smm-form-field"><span>الرابط</span><input dir="ltr" value={providerDetailLink} aria-invalid={providerOrderErrorField==='link'} onChange={e=>{setProviderDetailLink(e.target.value);setProviderOrderError('');setProviderOrderErrorField('');}} placeholder="https://..." /></label>
<label className="smm-form-field"><span>الكمية</span><input type="number" min={Number(providerDetail.provider_min||1)} max={Number(providerDetail.provider_max||10000000)} step="1" value={providerDetailQuantity} aria-invalid={providerOrderErrorField==='quantity'} onChange={e=>{setProviderDetailQuantity(e.target.value);setProviderOrderError('');setProviderOrderErrorField('');}}/><small>أقل كمية: {Number(providerDetail.provider_min||1).toLocaleString('en-US')} · أقصى كمية: {Number(providerDetail.provider_max||0).toLocaleString('en-US')}</small></label>
<div className="smm-form-charge"><span>التكلفة التقديرية الآن</span><strong>{Number(providerDetail.price)>0&&Number(providerDetailQuantity)>0?(Number(providerDetail.price)*Number(providerDetailQuantity)/(getProviderPlatform(providerDetail)==='subscriptions'?1:1000)).toFixed(2)+' جنيه':'السعر قيد الاعتماد'}</strong><small>وقت التنفيذ المتوقع: حسب سرعة التنفيذ وحالة الخدمة، وسيظهر التحديث فور وصوله.</small></div></>:<div className="catalog-empty"><strong>{servicesLoading?'جاري تحميل الخدمات...':'اختار القسم والخدمة'}</strong><span>هتظهر تفاصيل الخدمة والحدود هنا.</span></div>}
<button type="button" className="package-order smm-confirm-order" disabled={!providerDetail||orderSaving} onClick={()=>{setProviderOrderError('');setProviderOrderErrorField('');const rawLink=providerDetailLink.trim();if(!rawLink){showProviderOrderError('link','رابط غير صحيح — من فضلك أدخل رابط الخدمة أولاً.');return;}let parsed;try{parsed=new URL(rawLink);if(!['http:','https:'].includes(parsed.protocol)||!parsed.hostname.includes('.'))throw new Error('invalid');}catch{showProviderOrderError('link','رابط غير صحيح — أدخل رابطًا يبدأ بـ https:// أو http://.');return;}const quantity=Number(providerDetailQuantity);const min=Number(providerDetail.provider_min||1);const max=Number(providerDetail.provider_max||10000000);if(!Number.isInteger(quantity)||quantity<min||quantity>max){showProviderOrderError('quantity','من فضلك أدخل كمية صحيحة من '+min.toLocaleString('en-US')+' إلى '+max.toLocaleString('en-US')+'.');return;}const quickOrder={service:providerDetail.name||providerDetail.package_name||'خدمة سوشيال ميديا',packageName:providerDetail.package_name||'طلب حسب الكمية',price:Number(providerDetail.price).toFixed(2)+' جنيه',fieldLabel:providerDetail.field_label||'الرابط',provider:'smmfedex',providerServiceId:providerDetail.provider_service_id,providerType:providerDetail.provider_type,providerMin:providerDetail.provider_min,providerMax:providerDetail.provider_max,basePrice:Number(providerDetail.price||0),providerUnitMode:getProviderPlatform(providerDetail)==='subscriptions'?'subscription':'per_1000'};const quickForm={name:customerName||user?.user_metadata?.full_name||user?.email?.split('@')[0]||'عميل HAMO STORE',phone:'',accountId:parsed.toString(),quantity:String(quantity),notes:''};submitOrder({preventDefault(){}},quickOrder,quickForm,null);}}> {orderSaving?'جاري تنفيذ طلبك...':'تأكيد الطلب'} <span aria-hidden="true">←</span></button>

</div></section>
{['tiktok','pubg'].map(category=>{if(catalogCategory!=='all'&&catalogCategory!==category)return null;let items=servicesData.filter(item=>{const details=[item.name,item.package_name,item.description].filter(Boolean).join(' ').toLowerCase();const recharge=category==='tiktok'?/coin|عملة|عملات|كوينز|شحن عملات/.test(details):/\\buc\\b|يوسي|شحن يوسي|ببجي/.test(details);return item.provider!=='drd3m'&&item.category===category&&item.active&&recharge&&details.includes(catalogQuery.trim().toLowerCase());});if(catalogSort==='low')items.sort((a,b)=>Number(a.price)-Number(b.price));if(catalogSort==='high')items.sort((a,b)=>Number(b.price)-Number(a.price));if(!items.length)return null;const first=items[0];const Icon=category==='pubg'?Gamepad2:category==='tiktok'?Zap:Users;return <div className="catalog-group" id={'catalog-'+category} key={category}><div className="catalog-heading"><div className="service-icon"><Icon/></div><div><div className="catalog-group-meta"><span>{category==='tiktok'?'TIKTOK · COINS':category==='pubg'?'PUBG MOBILE · UC':category==='social'?'SOCIAL MEDIA':'ACCOUNTS'}</span><small>{items.length} باقة متاحة</small></div><h3>{first.name}</h3><p>{first.description||'باقات متاحة بالجنيه المصري'}</p></div></div><div className="package-grid">{items.map(item=><article className="package-card" key={item.id}><div className="package-card-top"><span>{item.package_name}</span><small><i/> متاح</small></div>{item.description&&<p className="package-card-description">{item.description}</p>}<strong>{Number(item.price).toLocaleString('en-US')} <i>جنيه</i></strong><button type="button" className="package-order" onClick={()=>openOrder(item.name,item.package_name,Number(item.price).toLocaleString('en-US')+' جنيه',item.field_label,item)}>اطلب الآن <ArrowLeft size={15}/></button></article>)}</div></div>})}

{!servicesData.some(item=>item.active&&item.provider!=='drd3m'&&(catalogCategory==='all'||item.category===catalogCategory)&&[item.name,item.package_name,item.description].filter(Boolean).join(' ').toLowerCase().includes(catalogQuery.trim().toLowerCase()))&&servicesData.filter(item=>item.provider==='smmfedex').length===0&&<div className="catalog-empty"><strong>{servicesLoading?'جاري تحميل الباقات...':servicesError?'تعذر تحميل الباقات':'الباقات بتتجهز حالياً'}</strong><span>{servicesLoading?'لحظات وهنعرضلك الخدمات المتاحة.':servicesError?'في مشكلة اتصال بقاعدة بيانات الخدمات. اضغط إعادة المحاولة.':'هنضيف الباقات والأسعار قريباً.'}</span>{servicesError&&<button type="button" onClick={loadStoreServices}>إعادة تحميل الباقات</button>}</div>}

</section>
<section className="why wrap" id="why"><div className="why-icon"><ShieldCheck size={34}/></div><div><div className="eyebrow">ثقة ووضوح</div><h2>تجربة شراء <em>من غير تعقيد</em></h2><p>هنوفرلك تفاصيل الخدمة والسعر وحالة الطلب بشكل واضح. الدفع والتكامل مع الموردين هيتفعلوا بعد إعداد الحسابات والاتفاقات المطلوبة.</p></div></section>
</>}</main>
<footer className="wrap"><a className="brand" href="#"><span className="brand-mark">H</span><span>HAMO <b>STORE</b><small>YOUR DIGITAL MARKET</small></span></a><span>© {new Date().getFullYear()} HAMO STORE. جميع الحقوق محفوظة.</span></footer>{user && <nav className="mobile-bottom-nav" aria-label="التنقل الرئيسي"><button className={activeView==='support'?'active':''} onClick={()=>setActiveView('support')}><Headset/><span>الدعم</span></button><button className={activeView==='wallet'?'active':''} onClick={()=>{setActiveView('wallet');window.setTimeout(()=>document.querySelector('.wallet-top-balance')?.scrollIntoView({behavior:'smooth',block:'start'}),120);}}><Wallet/><span>شحن الرصيد</span></button><button className="mobile-nav-primary" onClick={()=>{setActiveView('store');document.getElementById('services')?.scrollIntoView({behavior:'smooth'});}}><span><ShoppingCart/></span><b>طلب جديد</b></button><button className={activeView==='orders'?'active':''} onClick={()=>setActiveView('orders')}><ClipboardList/><span>طلباتي</span></button><button className={activeView==='store'?'active':''} onClick={()=>setActiveView('store')}><Layers/><span>الخدمات</span></button></nav>}{createPortal(<div ref={node=>{if(node){node.style.setProperty("position","fixed","important");node.style.setProperty("top","50%","important");node.style.setProperty("left","8px","important");node.style.setProperty("right","auto","important");node.style.setProperty("bottom","auto","important");node.style.setProperty("transform","translateY(-50%)","important");node.style.setProperty("z-index","2147483000","important");node.style.setProperty("display","flex","important");node.style.setProperty("flex-direction","column","important");node.style.setProperty("align-items","center","important");node.style.setProperty("gap","13px","important");}}} className="floating-contacts" aria-label="طرق التواصل"><a className="contact-link whatsapp-link" href="https://wa.me/201031921290" target="_blank" rel="noreferrer" aria-label="تواصل واتساب على 01031921290"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.3-4.7A8.5 8.5 0 1 1 20.5 11.8Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M8.3 7.8c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4-.1.6l-.6.7c-.2.2-.2.4 0 .6.5.9 1.3 1.7 2.2 2.2.2.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.2-.8 1.7-.5.5-1.2.7-2 .5-1.1-.3-2.4-.9-3.8-2.2-1.2-1.1-2-2.5-2.3-3.5-.3-.9 0-1.7.7-2.5Z" fill="currentColor"/></svg><span>01031921290</span></a><a className="contact-link telegram-link" href="https://t.me/Hamo0o9" target="_blank" rel="noreferrer" aria-label="تواصل عبر تيليجرام @Hamo0o9"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-3.2 18-6.1-5.1-3.3 3.2.5-6.4L18 5.2 3 10.2 21 3Z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" strokeWidth=".7"/><path d="m8.9 12.7 8.9-7.5" fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round"/></svg><span>@Hamo0o9</span></a></div>,document.body)}{order && <div className="order-backdrop" onClick={() => setOrder(null)}><section className="order-modal" role="dialog" aria-modal="true" aria-label="بيانات الطلب" onClick={e => e.stopPropagation()}><button type="button" className="order-close" onClick={() => setOrder(null)}>×</button><div className="eyebrow">HAMO STORE · ORDER FLOW</div><h2>إنشاء <em>طلبك</em></h2><p className="order-intro">أدخل بيانات الحساب والكمية، راجع السعر، واضغط تأكيد الطلب ليتم إرساله تلقائيًا.</p><div className="order-stepper" aria-label="خطوات الطلب"><div className="order-step active"><span>1</span><b>الخدمة</b></div><i></i><div className="order-step active"><span>2</span><b>البيانات</b></div></div><section className="lux-order-summary" aria-label="ملخص الخدمة"><div className="lux-order-summary-head"><span className="lux-summary-icon"><ShoppingBag size={21}/></span><div><small>HAMO STORE · ORDER SUMMARY</small><h3>ملخص الطلب</h3></div><span className="lux-summary-status">مراجعة قبل التأكيد</span></div><div className="lux-order-product"><div className="lux-product-symbol">{/pubg|uc/i.test(order.service+' '+order.packageName)?<Gamepad2 size={27}/>:/tiktok|تيك توك/i.test(order.service)?<Zap size={27}/>:<Layers size={27}/>}</div><div className="lux-product-copy"><strong>{order.service}</strong><b>{order.packageName}</b><small>{order.fieldLabel} · تنفيذ حسب تفاصيل الخدمة</small></div></div><div className="lux-order-metrics"><div><small>{order.provider==='smmfedex'?(order.providerUnitMode==='subscription'?'سعر الاشتراك':'سعر كل 1000 وحدة'):'سعر الباقة'}</small><strong>{formatDisplayMoney(order.basePrice||0)}</strong></div><div><small>الخصم</small><strong>{couponQuote?formatDisplayMoney(couponQuote.discount_amount||0):'—'}</strong></div></div><div className="lux-order-total"><span>الإجمالي المتوقع</span><strong>{formatDisplayMoney(couponQuote?Number(couponQuote.final_total||0):(order.provider==='smmfedex'?Math.round(Number(order.basePrice||0)*Number(orderForm.quantity||1)/(order.providerUnitMode==='subscription'?1:1000)*100)/100:Number(order.basePrice||0)))}</strong></div></section><form className="order-form" onSubmit={submitOrder}>{orderError && <p className="order-error">{orderError}</p>}<div className="order-form-section"><div className="order-form-section-title"><span>3</span><div><b>أدخل الرابط والكمية</b><small>بيانات الخدمة المطلوبة لتنفيذ طلبك</small></div></div><div className="coupon-entry"><label>كود الخصم (اختياري)<input value={couponCode} onChange={e=>{setCouponCode(e.target.value.toUpperCase());setCouponQuote(null);}} placeholder="اكتب كود الخصم"/></label><button type="button" className="status-action" onClick={checkOrderCoupon} disabled={couponChecking||!couponCode.trim()}>{couponChecking?'جاري التحقق...':'تطبيق الكود'}</button>{couponQuote&&<p className="coupon-success">تم تطبيق {couponQuote.code} · خصم {Number(couponQuote.discount_amount).toLocaleString('en-US')} جنيه · الإجمالي {Number(couponQuote.final_total).toLocaleString('en-US')} جنيه</p>}<p className="member-discount-hint">{memberDiscountRate>0?`خصم عضوية ${memberTier.name} بنسبة ${memberDiscountRate}% هيتطبق تلقائيًا عند تأكيد الطلب.`:'كل ما تزيد مشترياتك المكتملة، تفتح خصم عضوية يصل إلى 5% تلقائيًا.'}</p></div><div className="order-form-grid"><label>الاسم بالكامل<input required value={orderForm.name} onChange={e=>setOrderForm({...orderForm,name:e.target.value})} placeholder="اكتب اسمك"/></label><label>{order.fieldLabel}<input required type={/رابط|link|url/i.test(order.fieldLabel||'')?'url':'text'} inputMode={/رابط|link|url/i.test(order.fieldLabel||'')?'url':'text'} value={orderForm.accountId} onChange={e=>setOrderForm({...orderForm,accountId:e.target.value})} placeholder={/رابط|link|url/i.test(order.fieldLabel||'')?'https://...':'اكتب البيانات المطلوبة'}/></label><div className="order-quantity-control"><span>الكمية المطلوبة</span><div><button type="button" aria-label="تقليل الكمية" onClick={()=>setOrderForm(current=>({...current,quantity:String(Math.max(Number(order.providerMin||1),Number(current.quantity||1)-1))}))}>−</button><strong>{Number(orderForm.quantity||1).toLocaleString("en-US")}</strong><button type="button" aria-label="زيادة الكمية" onClick={()=>setOrderForm(current=>({...current,quantity:String(Math.min(Number(order.providerMax||10000000),Number(current.quantity||1)+1))}))}>＋</button></div><small>الحد الأدنى: {Number(order.providerMin||1).toLocaleString("en-US")} · الحد الأقصى: {Number(order.providerMax||10000000).toLocaleString("en-US")}</small></div><label className="order-notes-field">ملاحظات إضافية<textarea rows="3" value={orderForm.notes} onChange={e=>setOrderForm({...orderForm,notes:e.target.value})} placeholder="أي تفاصيل تساعدنا في تنفيذ طلبك"/></label></div><div className="order-form-section-title order-review-title"><div><b>الإجمالي النهائي</b><small>السعر والخصم يظهران قبل إرسال الطلب</small></div></div><button className="order-submit" type="submit" disabled={orderSaving}>{orderSaving?(order.provider==='smmfedex'?'جاري تنفيذ طلبك...':'جاري حفظ الطلب...'):order.provider==='smmfedex'?'تأكيد الطلب':'إرسال الطلب عبر واتساب'} {!orderSaving&&<ArrowLeft size={17}/>}</button><small>راجع بياناتك قبل الإرسال. لن نطلب منك كلمة المرور أو رمز التحقق.</small></div></form></section></div>}{authOpen && <Suspense fallback={<LazyFallback/>}><AuthModal onClose={() => setAuthOpen(false)} onSignedIn={(nextUser) => { setUser(nextUser); setAuthOpen(false); }}/></Suspense>}</div>}
createRoot(document.getElementById('root')).render(<AppStartupErrorBoundary><App/></AppStartupErrorBoundary>);
