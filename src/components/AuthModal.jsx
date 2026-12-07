import { useState } from 'react';
import { X, Mail, Lock, UserRound, LoaderCircle, Phone, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function AuthModal({ onClose, onSignedIn, fullPage = false }) {
  const [mode, setMode] = useState('login');
  const [method, setMethod] = useState('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function normalizePhone(value) {
    let digits = value.replace(/[^0-9+]/g, '');
    if (digits.startsWith('00')) digits = '+' + digits.slice(2);
    if (digits.startsWith('01')) digits = '+2' + digits;
    if (digits.startsWith('20')) digits = '+' + digits;
    return digits;
  }

  async function submit(event) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage('نظام الحسابات غير متصل حاليًا. راجع إعدادات قاعدة البيانات.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      if (method === 'phone') {
        const normalized = normalizePhone(phone);
        if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
          setMessage('اكتب رقمك بصيغة دولية، مثال مصر: +201031921290');
          return;
        }
        if (!otpSent) {
          const { error } = await supabase.auth.signInWithOtp({
            phone: normalized,
            options: { shouldCreateUser: mode === 'signup', data: mode === 'signup' ? { full_name: name } : undefined },
          });
          if (error) throw error;
          setOtpSent(true);
          setMessage('بعتنالك كود تحقق SMS. اكتبه هنا لإكمال العملية.');
        } else {
          const { data, error } = await supabase.auth.verifyOtp({ phone: normalized, token: code.trim(), type: 'sms' });
          if (error) throw error;
          if (mode === 'signup' && name.trim()) {
            const { data: updated, error: updateError } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
            if (!updateError && updated.user) onSignedIn?.(updated.user);
            else onSignedIn?.(data.user);
          } else onSignedIn?.(data.user);
        }
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) onSignedIn?.(data.session.user);
        else setMessage('تم إنشاء الحساب. راجع بريدك الإلكتروني واضغط رابط التأكيد.');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        onSignedIn?.(data.user);
      }
    } catch (error) {
      setMessage(error.message || 'حصل خطأ. حاول مرة تانية.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) { setMessage('اكتب بريدك الإلكتروني أولاً لإرسال رابط إعادة تعيين كلمة المرور.'); return; }
    if (!isSupabaseConfigured) { setMessage('خدمة الحسابات غير متصلة حالياً.'); return; }
    setBusy(true); setMessage('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    setBusy(false);
    setMessage(error ? (error.message || 'تعذر إرسال رابط الاستعادة.') : 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
  }

  async function googleLogin() {
    if (!isSupabaseConfigured) {
      setMessage('تسجيل Google يحتاج ربط Supabase وتفعيل Google من إعدادات Authentication.');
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

  function switchMethod(next) {
    setMethod(next);
    setOtpSent(false);
    setCode('');
    setMessage('');
  }

  function switchMode(next) {
    setMode(next);
    setOtpSent(false);
    setCode('');
    setMessage('');
  }

  return <div className={fullPage ? "auth-backdrop auth-entry-backdrop" : "auth-backdrop"} role="presentation" onMouseDown={e => !fullPage && e.target === e.currentTarget && onClose()}>
    <section className={fullPage ? "auth-modal auth-modal-enhanced auth-entry-card" : "auth-modal auth-modal-enhanced"} role="dialog" aria-modal="true" aria-labelledby="auth-title">
      {!fullPage && <button className="auth-close" onClick={onClose} aria-label="إغلاق"><X size={20}/></button>}
      {fullPage && <div className="auth-entry-card-heading"><span className="auth-entry-card-icon">✦</span><div><h2>تسجيل الدخول</h2><p>لوحة تحكم HAMO STORE</p></div></div>}
      <div className="auth-brand-mark">H</div>
      <div className="eyebrow auth-eyebrow">أهلاً بيك في HAMO STORE</div>
      <h2 id="auth-title">{mode === 'login' ? 'أهلاً بعودتك' : 'أنشئ حسابك بسهولة'}</h2>
      <p className="auth-subtitle">سجّل واحتفظ ببياناتك لمتابعة طلباتك وخدماتك.</p>

      <button type="button" className="google-auth" onClick={googleLogin} disabled={busy}><svg className="google-auth-icon" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.8 27.7a12 12 0 0 1 0-7.4v-5.2H5.9a20 20 0 0 0 0 17.8l6.9-5.2Z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.9 15.1l6.9 5.2c1.6-4.7 6-8.2 11.2-8.2Z"/></svg><span>{busy ? 'جاري الاتصال بحساب Google...' : 'المتابعة باستخدام Google'}</span><small>دخول سريع وآمن</small></button>
      <div className="auth-divider"><span>أو باستخدام</span></div>
      <div className="auth-methods" role="tablist" aria-label="طريقة التسجيل">
        <button type="button" className={method === 'email' ? 'active' : ''} onClick={() => switchMethod('email')}><Mail size={16}/> البريد الإلكتروني</button>
        <button type="button" className={method === 'phone' ? 'active' : ''} onClick={() => switchMethod('phone')}><Phone size={16}/> رقم الموبايل</button>
      </div>

      <form onSubmit={submit} className="auth-form">
        {mode === 'signup' && <label><span>الاسم بالكامل</span><div className="auth-input"><UserRound size={17}/><input required value={name} onChange={e=>setName(e.target.value)} placeholder="اكتب اسمك" autoComplete="name"/></div></label>}
        {method === 'email' ? <>
          <label><span>البريد الإلكتروني</span><div className="auth-input"><Mail size={17}/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" dir="ltr" autoComplete="email"/></div></label>
          <label><span>كلمة المرور</span><div className="auth-input"><Lock size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="6 أحرف على الأقل" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/><button type="button" className="password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
        </> : <>
          <label><span>رقم الموبايل</span><div className="auth-input"><Phone size={17}/><input type="tel" required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01012345678 أو +201012345678" dir="ltr" autoComplete="tel"/></div></label>
          {otpSent && <label><span>كود التحقق</span><div className="auth-input"><Lock size={17}/><input required inputMode="numeric" pattern="[0-9]*" maxLength={8} value={code} onChange={e=>setCode(e.target.value)} placeholder="اكتب كود SMS" dir="ltr" autoComplete="one-time-code"/></div></label>}
        </>}
        {method === 'email' && mode === 'login' && <div className="auth-login-options"><span>دخول آمن إلى حسابك</span><button type="button" className="auth-forgot" onClick={resetPassword} disabled={busy}>نسيت كلمة المرور؟</button></div>}
        <button className="auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={18}/> : <ArrowRight size={17}/>}{method === 'phone' ? (otpSent ? 'تأكيد الكود والدخول' : 'إرسال كود التحقق') : (mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب')}</button>
        {method === 'phone' && otpSent && <button type="button" className="auth-resend" disabled={busy} onClick={()=>{setOtpSent(false);setCode('');setMessage('اطلب إرسال الكود مرة تانية.');}}>تغيير الرقم أو إعادة طلب الكود</button>}
      </form>

      
      {message && <p className="auth-message" role="status">{message}</p>}
      {!isSupabaseConfigured && <p className="auth-setup-note">نظام الحسابات يحتاج إعداد مفاتيح Supabase.</p>}
      <p className="auth-switch">{mode === 'login' ? 'لسه معندكش حساب؟' : 'عندك حساب بالفعل؟'} <button onClick={()=>switchMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'إنشاء حساب' : 'تسجيل الدخول'}</button></p>
    </section>
  </div>;
}
