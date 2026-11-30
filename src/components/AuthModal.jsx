import { useState } from 'react';
import { X, Mail, Lock, UserRound, LoaderCircle } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function AuthModal({ onClose, onSignedIn }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage('نظام الحسابات قيد التجهيز. هنفعّله بعد ربط قاعدة بيانات HAMO STORE.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) onSignedIn?.(data.session.user);
        else setMessage('تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيد التسجيل.');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onSignedIn?.(data.user);
      }
    } catch (error) {
      setMessage(error.message || 'حصل خطأ. حاول مرة تانية.');
    } finally {
      setBusy(false);
    }
  }

  async function googleLogin() {
    if (!isSupabaseConfigured) {
      setMessage('تسجيل Google هيتفعل بعد ربط Supabase وإعداد Google OAuth.');
      return;
    }
    setBusy(true);
    setMessage('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setMessage(error.message || 'تعذر بدء تسجيل Google.');
      setBusy(false);
    }
  }

  return <div className="auth-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button className="auth-close" onClick={onClose} aria-label="إغلاق"><X size={20}/></button>
      <div className="auth-brand-mark">H</div>
      <div className="eyebrow auth-eyebrow">أهلاً بيك في HAMO STORE</div>
      <h2 id="auth-title">{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h2>
      <p className="auth-subtitle">سجّل حسابك لمتابعة طلباتك وخدماتك.</p>
      <form onSubmit={submit} className="auth-form">
        {mode === 'signup' && <label><span>الاسم</span><div className="auth-input"><UserRound size={17}/><input required value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك بالكامل"/></div></label>}
        <label><span>البريد الإلكتروني</span><div className="auth-input"><Mail size={17}/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" dir="ltr"/></div></label>
        <label><span>كلمة المرور</span><div className="auth-input"><Lock size={17}/><input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="6 أحرف على الأقل"/></div></label>
        <button className="auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={18}/> : null}{mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</button>
      </form>
      <div className="auth-divider"><span>أو</span></div>
      <button className="google-auth" onClick={googleLogin} disabled={busy}><b>G</b> المتابعة باستخدام Google</button>
      {message && <p className="auth-message" role="status">{message}</p>}
      {!isSupabaseConfigured && <p className="auth-setup-note">الحسابات لن تُنشأ فعليًا قبل توصيل قاعدة البيانات وإعداد مفاتيح الدخول.</p>}
      <p className="auth-switch">{mode === 'login' ? 'لسه معندكش حساب؟' : 'عندك حساب بالفعل؟'} <button onClick={()=>{setMode(mode === 'login' ? 'signup' : 'login');setMessage('');}}>{mode === 'login' ? 'إنشاء حساب' : 'تسجيل الدخول'}</button></p>
    </section>
  </div>;
}
