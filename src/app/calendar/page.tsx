'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calendar as CalendarIcon, MapPin, Plus } from 'lucide-react';
import { ErrorBanner, LoadingState, ToastBanner } from '@/components/UiPrimitives';

interface CalendarEvent {
  id: number;
  name: string;
  start: string;
  stop: string;
  location: string | false;
  user_id: [number, string] | false;
}

function fmtDt(val: string) {
  const d = new Date(`${val.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    start: '',
    stop: '',
    location: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/calendar');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setEvents(json.events || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat calendar');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast('Agenda berhasil ditambahkan ke Odoo Calendar!');
      setShowModal(false);
      setForm({ name: '', start: '', stop: '', location: '' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membuat agenda');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Calendar & Jadwal</h2>
          <p className="text-sm text-slate-500">Daftar rapat & agenda (`calendar.event`)</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Buat Agenda
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {toast && <ToastBanner message={toast} onClose={() => setToast(null)} />}

      {loading ? (
        <LoadingState />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <div key={ev.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900">{ev.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">Mulai: {fmtDt(ev.start)}</p>
                  <p className="text-xs text-slate-400">Selesai: {fmtDt(ev.stop)}</p>
                  {ev.location && (
                    <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" /> {ev.location}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Buat Agenda Calendar</h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Judul Agenda</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Mulai</label>
                <input
                  type="datetime-local"
                  required
                  value={form.start}
                  onChange={(e) => setForm({ ...form, start: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Selesai</label>
                <input
                  type="datetime-local"
                  required
                  value={form.stop}
                  onChange={(e) => setForm({ ...form, stop: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Lokasi (Opsional)</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Agenda'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
