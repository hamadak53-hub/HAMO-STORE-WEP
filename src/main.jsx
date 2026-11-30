import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ShoppingBag, Gamepad2, Users, Zap, ShieldCheck, ArrowLeft, Menu, Star } from 'lucide-react';
import './style.css';
import AuthModal from './components/AuthModal';
import { isSupabaseConfigured, supabase } from './lib/supabase';
const categories = [
 {icon:Zap,title:'شحن TikTok Coins',desc:'باقات شحن متنوعة وأسعار واضحة',tag:'الأكثر طلباً'},
 {icon:Users,title:'خدمات السوشيال ميديا',desc:'متابعين ومشاهدات وتفاعل'},
 {icon:Gamepad2,title:'PUBG Mobile',desc:'شحن UC وحسابات مميزة'},
 {icon:ShoppingBag,title:'حسابات للبيع',desc:'حسابات TikTok وPUBG'}
];
function App(){
const [authOpen, setAuthOpen] = useState(false);
const [user, setUser] = useState(null);
const customerName = user ? (user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.display_name || user.email?.split('@')[0] || 'عميلنا') : '';
useEffect(() => {
  if (!isSupabaseConfigured) return;
  supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
  const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
  return () => listener.subscription.unsubscribe();
}, []);
async function signOut(){ if (supabase) await supabase.auth.signOut(); setUser(null); }
return <div className="app">
<header className="nav wrap"><a className="brand" href="#"><span className="brand-mark">H</span><span>HAMO <b>STORE</b><small>YOUR DIGITAL MARKET</small></span></a><nav><a href="#services">الخدمات</a><a href="#why">ليه HAMO STORE؟</a><a href="#support">الدعم</a></nav><div className="nav-actions"><button className="login" onClick={() => user ? signOut() : setAuthOpen(true)}>{user ? 'تسجيل الخروج' : 'تسجيل الدخول'}</button>{user && <span className="customer-name">أهلاً، {customerName}</span>}<button className="menu"><Menu/></button></div></header>
<main><section className="hero wrap"><div className="hero-copy"><div className="eyebrow"><span></span> متجرك الرقمي في مكان واحد</div><h1>كل خدماتك الرقمية<br/><em>بضغطة واحدة.</em></h1><p>اشحن، اطلب، وتابع خدماتك بسهولة وأمان مع HAMO STORE. تجربة بسيطة وسريعة مصممة علشانك.</p><div className="hero-actions"><a className="primary" href="#services">اكتشف الخدمات <ArrowLeft size={18}/></a><a className="secondary" href="#support">تواصل مع الدعم</a></div><div className="trust"><span><ShieldCheck/> معاملات ومتابعة واضحة</span><span><Zap/> تنفيذ سريع</span></div></div><div className="hero-art"><div className="glow"></div><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="hero-card"><div className="card-top"><span>HAMO STORE</span><span className="live">● ONLINE</span></div><div className="coin">H</div><div className="card-caption">DIGITAL SERVICES</div><div className="card-bottom"><span>شحن • ألعاب • سوشيال</span><b>01 / 04</b></div></div><div className="float-chip"><Star size={15} fill="currentColor"/> تجربة تسوق أسهل</div></div></section>
<section className="stats wrap"><div><b>متجر واحد</b><span>لكل خدماتك الرقمية</span></div><div><b>دعم مباشر</b><span>للمساعدة وقت ما تحتاج</span></div><div><b>متابعة الطلب</b><span>اعرف حالة طلبك بسهولة</span></div></section>
<section className="services wrap" id="services"><div className="section-head"><div><div className="eyebrow">اختار اللي تحتاجه</div><h2>خدمات <em>HAMO STORE</em></h2></div><p>كل اللي بتدور عليه، مرتب في مكان واحد.</p></div><div className="grid">{categories.map((c,i)=><article className="service" key={c.title}><div className="service-icon"><c.icon/></div>{i===0&&<span className="tag">{c.tag}</span>}<h3>{c.title}</h3><p>{c.desc}</p><a href="#support">استكشف الخدمة <ArrowLeft size={16}/></a></article>)}</div></section>
<section className="why wrap" id="why"><div className="why-icon"><ShieldCheck size={34}/></div><div><div className="eyebrow">ثقة ووضوح</div><h2>تجربة شراء <em>من غير تعقيد</em></h2><p>هنوفرلك تفاصيل الخدمة والسعر وحالة الطلب بشكل واضح. الدفع والتكامل مع الموردين هيتفعلوا بعد إعداد الحسابات والاتفاقات المطلوبة.</p></div></section>
<section className="support wrap" id="support"><div><div className="eyebrow">محتاج مساعدة؟</div><h2>إحنا معاك خطوة بخطوة</h2><p>فريق الدعم هيساعدك في الاستفسارات ومتابعة الطلبات.</p></div><a className="primary" href="https://t.me/HamoCoinsStoreBot" target="_blank" rel="noreferrer">تواصل عبر تيليجرام <ArrowLeft size={18}/></a></section></main>
<footer className="wrap"><a className="brand" href="#"><span className="brand-mark">H</span><span>HAMO <b>STORE</b><small>YOUR DIGITAL MARKET</small></span></a><span>© {new Date().getFullYear()} HAMO STORE. جميع الحقوق محفوظة.</span></footer><div className="floating-contacts" aria-label="طرق التواصل"><a className="contact-link whatsapp-link" href="https://wa.me/201031921290" target="_blank" rel="noreferrer" aria-label="تواصل واتساب على 01031921290"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.3-4.7A8.5 8.5 0 1 1 20.5 11.8Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M8.3 7.8c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4-.1.6l-.6.7c-.2.2-.2.4 0 .6.5.9 1.3 1.7 2.2 2.2.2.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.2-.8 1.7-.5.5-1.2.7-2 .5-1.1-.3-2.4-.9-3.8-2.2-1.2-1.1-2-2.5-2.3-3.5-.3-.9 0-1.7.7-2.5Z" fill="currentColor"/></svg><span>01031921290</span></a><a className="contact-link telegram-link" href="https://t.me/HamoCoinsStoreBot" target="_blank" rel="noreferrer" aria-label="تواصل عبر بوت تيليجرام"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-3.2 18-6.1-5.1-3.3 3.2.5-6.4L18 5.2 3 10.2 21 3Z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" strokeWidth=".7"/><path d="m8.9 12.7 8.9-7.5" fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round"/></svg><span>تيليجرام HAMO STORE</span></a></div>{authOpen && <AuthModal onClose={() => setAuthOpen(false)} onSignedIn={(nextUser) => { setUser(nextUser); setAuthOpen(false); }}/>}</div>}
createRoot(document.getElementById('root')).render(<App/>);
window.__HAMO_APP_MOUNTED__?.();