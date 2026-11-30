import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const statusLabel = (status) => status === 'open' ? 'مفتوحة' : status === 'answered' ? 'تم الرد' : 'مغلقة';

export default function SupportCenter({ user, isAdmin, onBack, onNotificationsRead }) {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadTickets = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error: queryError } = await supabase.from('store_support_tickets').select('*').order('updated_at', { ascending: false }).limit(100);
    if (queryError) setError('تعذر تحميل التذاكر. تأكد من تشغيل تحديث قاعدة البيانات.');
    else setTickets(data || []);
    setLoading(false);
  }, [user]);

  const loadMessages = useCallback(async (ticket) => {
    setSelected(ticket);
    const { data, error: queryError } = await supabase.from('store_support_messages').select('*').eq('ticket_id', ticket.id).order('created_at', { ascending: true });
    if (queryError) setError('تعذر تحميل رسائل التذكرة.');
    else { setMessages(data || []); const { error: readError } = await supabase.from('store_support_notifications').update({ read_at: new Date().toISOString() }).eq('ticket_id', ticket.id).is('read_at', null); if (!readError && onNotificationsRead) await onNotificationsRead(); }
  }, []);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  async function createTicket(e) {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    setSending(true); setError('');
    const { data, error: createError } = await supabase.from('store_support_tickets').insert({ user_id: user.id, subject: subject.trim() }).select('*').single();
    if (createError) { setError('تعذر فتح التذكرة: ' + createError.message); setSending(false); return; }
    const { error: messageError } = await supabase.from('store_support_messages').insert({ ticket_id: data.id, sender_id: user.id, body: body.trim() });
    setSending(false);
    if (messageError) { setError('تم فتح التذكرة لكن تعذر إرسال الرسالة الأولى. افتح التذكرة وأعد المحاولة.'); await loadTickets(); return; }
    setSubject(''); setBody(''); await loadTickets(); await loadMessages(data);
  }

  async function sendReply(e) {
    e.preventDefault();
    if (!selected || !body.trim()) return;
    setSending(true); setError('');
    const { error: sendError } = await supabase.from('store_support_messages').insert({ ticket_id: selected.id, sender_id: user.id, body: body.trim() });
    if (sendError) setError('تعذر إرسال الرد: ' + sendError.message);
    else {
      setBody('');
      if (isAdmin) {
        await supabase.from('store_support_tickets').update({ status: 'answered' }).eq('id', selected.id);
      } else if (selected.status === 'answered') {
        await supabase.from('store_support_tickets').update({ status: 'open' }).eq('id', selected.id);
      }
      await loadMessages(selected); await loadTickets();
    }
    setSending(false);
  }

  async function changeStatus(status) {
    const { error: statusError } = await supabase.from('store_support_tickets').update({ status }).eq('id', selected.id);
    if (statusError) setError('تعذر تغيير حالة التذكرة.');
    else { const next = { ...selected, status }; setSelected(next); await loadTickets(); }
  }

  return <section className="account-dashboard wrap support-center">
    <div className="account-heading"><div><div className="eyebrow">HAMO STORE SUPPORT</div><h2>مركز <em>الدعم الفني</em></h2><p>{isAdmin ? 'استقبل رسائل العملاء ورد عليهم من مكان واحد.' : 'افتح تذكرة وتابع رد فريق HAMO STORE.'}</p></div><button className="secondary" onClick={onBack}>العودة</button></div>
    {error && <p className="order-error">{error}</p>}
    {selected ? <div className="support-thread">
      <div className="support-thread-head"><div><b>{selected.subject}</b><small>رقم التذكرة: {selected.id} · {statusLabel(selected.status)}</small></div><button className="status-action" onClick={() => setSelected(null)}>كل التذاكر</button></div>
      <div className="support-messages">{messages.map(message => <article className={'support-message ' + (message.sender_id === user.id ? 'mine' : 'theirs')} key={message.id}><small>{message.sender_id === user.id ? (isAdmin ? 'أنت (الإدارة)' : 'أنت') : 'فريق HAMO STORE'}</small><p>{message.body}</p><time>{new Date(message.created_at).toLocaleString('ar-EG')}</time></article>)}</div>
      {selected.status !== 'closed' && <form className="support-reply" onSubmit={sendReply}><textarea required rows="3" value={body} onChange={e => setBody(e.target.value)} placeholder="اكتب رسالتك أو ردك هنا..."/><button className="order-submit" disabled={sending}>{sending ? 'جاري الإرسال...' : 'إرسال الرسالة'}</button></form>}
      {isAdmin && <div className="support-status-actions"><button className="status-action" onClick={() => changeStatus('open')}>إعادة فتح</button><button className="status-action" onClick={() => changeStatus('closed')}>إغلاق التذكرة</button></div>}
    </div> : <div className="support-columns">
      {!isAdmin && <form className="service-editor" onSubmit={createTicket}><h3>افتح تذكرة جديدة</h3><label>عنوان المشكلة<input required maxLength="160" value={subject} onChange={e => setSubject(e.target.value)} placeholder="مثال: استفسار عن طلب"/></label><label>اكتب التفاصيل<textarea required rows="5" value={body} onChange={e => setBody(e.target.value)} placeholder="اشرح لنا محتاج مساعدة في إيه..."/></label><button className="order-submit" disabled={sending}>{sending ? 'جاري الإرسال...' : 'إرسال التذكرة'}</button></form>}
      <div className="service-admin-list"><h3>{isAdmin ? 'كل تذاكر العملاء' : 'تذاكري'}</h3>{loading ? <p>جاري تحميل التذاكر...</p> : tickets.length === 0 ? <p>لا توجد تذاكر حتى الآن.</p> : tickets.map(ticket => <button type="button" className="support-ticket-row" key={ticket.id} onClick={() => loadMessages(ticket)}><span><b>{ticket.subject}</b><small>{new Date(ticket.updated_at).toLocaleString('ar-EG')}</small></span><em>{statusLabel(ticket.status)}</em></button>)}</div>
    </div>}
  </section>;
}
