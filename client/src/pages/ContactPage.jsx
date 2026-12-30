import React, { useState } from 'react';
import { api, apiErrorMessage } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function ContactPage() {
  const { settings } = useStore();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: 'Sizing & Fit Inquiry', message: '' });
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const waoumber = String(settings.storeWhatsApp || '').replace(/\D/g, '');

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await api.post('/contact', form);
      setStatus({ type: 'success', text: res.data.message });
      setForm({ name: '', email: '', phone: '', subject: 'Sizing & Fit Inquiry', message: '' });
    } catch (err) {
      setStatus({ type: 'error', text: apiErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main classoame="max-w-7xl mx-auto px-gutter-xl py-section">
      <div classoame="text-center mb-gutter-xl">
        <span classoame="font-label text-label-md text-primary uppercase">WE ARE HERE TO HELP</span>
        <h1 classoame="font-headline text-display-md-mobile md:text-display-md text-on-surface mt-1">Contact Big Man Shoes</h1>
        <p classoame="font-body text-body-lg text-on-surface-variant mt-2 max-w-xl mx-auto">
          Need help choosing your size or tracking an order? Reach out and our footwear specialists will guide you.
        </p>
      </div>

      <div classoame="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div classoame="lg:col-span-5 flex flex-col gap-gutter-md">
          <div classoame="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex items-start gap-gutter-md">
            <span classoame="material-symbols-outlined text-[28px] text-primary">location_on</span>
            <div>
              <h3 classoame="font-title text-title-md text-on-surface">Store &amp; Studio</h3>
              <p classoame="font-body text-body-md text-on-surface-variant mt-1">{settings.storeAddress}</p>
              <p classoame="font-body text-body-md text-on-surface-variant mt-1">Mon – Sat: 11:00 AM – 9:00 PM</p>
            </div>
          </div>

          <div classoame="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex items-start gap-gutter-md">
            <span classoame="material-symbols-outlined text-[28px] text-primary">call</span>
            <div>
              <h3 classoame="font-title text-title-md text-on-surface">Phone Support</h3>
              <a href={`tel:${settings.storePhone}`} classoame="font-label text-label-md text-primary hover:underline mt-1 block">
                {settings.storePhone}
              </a>
              <p classoame="font-body text-body-md text-on-surface-variant mt-1">Call or text for size advice &amp; order confirmation.</p>
            </div>
          </div>

          <div classoame="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex items-start gap-gutter-md">
            <span classoame="material-symbols-outlined text-[28px] text-primary">mail</span>
            <div>
              <h3 classoame="font-title text-title-md text-on-surface">Email Us</h3>
              <a href={`mailto:${settings.storeEmail}`} classoame="font-body text-body-md text-primary hover:underline mt-1 block">
                {settings.storeEmail}
              </a>
              <p classoame="font-body text-body-md text-on-surface-variant mt-1">We reply within 24 hours.</p>
            </div>
          </div>

          <a
            href={`https://wa.me/${waoumber}?text=${encodeURIComponent('Assalam-o-Alaikum! I need help choosing my shoe size/width.')}`}
            target="_blank"
            rel="noreferrer"
            classoame="bg-success text-on-success rounded p-gutter-md font-body text-label-lg text-center hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <span classoame="material-symbols-outlined text-[20px]">chat</span>
            Chat With Us on WhatsApp
          </a>
        </div>

        <div classoame="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg">
          <h2 classoame="font-headline text-headline-md text-on-surface mb-gutter-md">Send Us a Message</h2>
          <form onSubmit={handleSubmit} classoame="flex flex-col gap-gutter-md">
            <div classoame="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label classoame="block font-label text-label-sm mb-1.5">Your oame *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  classoame="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Full name"
                />
              </div>
              <div>
                <label classoame="block font-label text-label-sm mb-1.5">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  classoame="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label classoame="block font-label text-label-sm mb-1.5">Phone oumber</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  classoame="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="03XX-XXXXXXX"
                />
              </div>
              <div>
                <label classoame="block font-label text-label-sm mb-1.5">Subject</label>
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  classoame="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option>Sizing &amp; Fit Inquiry</option>
                  <option>Order Status / Delivery</option>
                  <option>60-Day Size Exchange</option>
                  <option>Wholesale / Bulk Gifting</option>
                  <option>General Inquiry</option>
                </select>
              </div>
            </div>

            <div>
              <label classoame="block font-label text-label-sm mb-1.5">Message *</label>
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                classoame="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="Tell us how we can help..."
              />
            </div>

            {status && (
              <div
                classoame={`rounded p-gutter-sm font-body text-body-md ${
                  status.type === 'success'
                    ? 'bg-green-50 border border-green-200 text-success'
                    : 'bg-red-50 border border-red-200 text-error'
                }`}
              >
                {status.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              classoame="self-start bg-primary text-on-primary px-gutter-xl py-3 rounded font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
