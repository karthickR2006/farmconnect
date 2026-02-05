import React, { useState } from 'react';
import { supportAPI } from '../services/api';
import { toast } from 'react-toastify';

const ContactSupport = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !subject || !message) return toast.error('Please fill all fields');
    setLoading(true);
    try {
      const payload = { name, email, subject, message };
      const res = await supportAPI.submitTicket(payload);
      const data = res?.data || res;
      if (data && data.success) {
        toast.success('Support ticket submitted. We will contact you soon.');
        setName(''); setEmail(''); setSubject(''); setMessage('');
      } else {
        toast.error('Failed to submit ticket');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error submitting ticket');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Contact Support</h2>
      <form onSubmit={handleSubmit} className="bg-white shadow rounded p-6">
        <label className="block mb-2">
          <div className="text-sm font-semibold mb-1">Name</div>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full border p-2 rounded" />
        </label>
        <label className="block mb-2">
          <div className="text-sm font-semibold mb-1">Email</div>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border p-2 rounded" />
        </label>
        <label className="block mb-2">
          <div className="text-sm font-semibold mb-1">Subject</div>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full border p-2 rounded" />
        </label>
        <label className="block mb-4">
          <div className="text-sm font-semibold mb-1">Message</div>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="w-full border p-2 rounded h-32" />
        </label>

        <div className="flex justify-end">
          <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded">
            {loading ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ContactSupport;
