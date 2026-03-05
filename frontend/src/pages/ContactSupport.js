import React, { useState } from 'react';
import { supportAPI } from '../services/api';
import { toast } from 'react-toastify';
import useTranslation from '../hooks/useTranslation';

const ContactSupport = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !subject || !message) return toast.error(t('fillFields'));
    setLoading(true);
    try {
      const payload = { name, email, subject, message };
      const res = await supportAPI.submitTicket(payload);
      const data = res?.data || res;
      if (data && data.success) {
        toast.success(t('ticketSubmitted'));
        setName(''); setEmail(''); setSubject(''); setMessage('');
      } else {
        toast.error(t('failedSubmitTicket'));
      }
    } catch (err) {
      console.error('ContactSupport error:', err.message || err);
      toast.error(t('errorSubmitTicket'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">{t('contactSupportTitle')}</h2>
      <form onSubmit={handleSubmit} className="bg-white shadow rounded p-6">
        <label className="block mb-2">
          <div className="text-sm font-semibold mb-1">{t('name')}</div>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full border p-2 rounded" />
        </label>
        <label className="block mb-2">
          <div className="text-sm font-semibold mb-1">{t('email')}</div>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border p-2 rounded" />
        </label>
        <label className="block mb-2">
          <div className="text-sm font-semibold mb-1">{t('subject')}</div>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full border p-2 rounded" />
        </label>
        <label className="block mb-4">
          <div className="text-sm font-semibold mb-1">{t('message')}</div>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="w-full border p-2 rounded h-32" />
        </label>

        <div className="flex justify-end">
          <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded">
            {loading ? t('submitting') : t('submitTicket')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ContactSupport;
