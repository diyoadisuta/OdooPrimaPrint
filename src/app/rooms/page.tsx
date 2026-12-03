'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { DoorOpen, Plus, Users } from 'lucide-react';
import {
  ConfirmModal,
  ErrorBanner,
  LoadingState,
  Pagination,
  StatusBadge,
  ToastBanner,
} from '@/components/UiPrimitives';

interface Room {
  id: number;
  name: string;
  code: string;
  capacity: number;
  room_type: string;
  description: string | false;
  booking_count: number;
}

interface Booking {
  id: number;
  name: string;
  room_id: [number, string] | false;
  purpose: string;
  booking_type: string;
  employee_id: [number, string] | false;
  start_datetime: string;
  end_datetime: string;
  duration: number;
  attendees_count: number;
  state: string;
}

function fmtDt(val: string) {
  const d = new Date(`${val.replace(' ', 'T')}Z`);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stateFilter, setStateFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    room_id: '',
    purpose: '',
    booking_type: 'meeting',
    start_datetime: '',
    end_datetime: '',
    attendees_count: 2,
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms?page=${page}&pageSize=15&state=${stateFilter}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setRooms(json.rooms || []);
      setBookings(json.bookings || []);
      setTotal(json.total || 0);
      if (json.rooms?.length && !form.room_id) {
        setForm((f) => ({ ...f, room_id: String(json.rooms[0].id) }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat room booking');
    } finally {
      setLoading(false);
    }
  }, [page, stateFilter, form.room_id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast('Booking ruangan berhasil disimpan ke Odoo!');
      setShowModal(false);
      setForm((f) => ({ ...f, purpose: '', notes: '' }));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelId) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cancelId, state: 'cancelled' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast('Booking ruangan dibatalkan.');
      setCancelId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membatalkan booking');
      setCancelId(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Room Booking</h2>
          <p className="text-sm text-slate-500">Manajemen pemakaian ruangan (`room.room` & `room.booking`)</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Booking Ruangan
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {toast && <ToastBanner message={toast} onClose={() => setToast(null)} />}

      {/* Room Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {rooms.map((r) => (
          <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                  <DoorOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">
                    {r.name} <span className="text-xs text-slate-400">#{r.code}</span>
                  </h3>
                  <p className="text-xs capitalize text-slate-500">{r.room_type} Room</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <Users className="h-3.5 w-3.5" /> Kapasitas {r.capacity}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-600">{r.description || 'Tidak ada deskripsi'}</p>
            <p className="mt-2 text-xs font-medium text-blue-600">{r.booking_count} total booking</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        {['all', 'confirmed', 'cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => { setStateFilter(s); setPage(1); }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${
              stateFilter === s ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {s === 'all' ? 'Semua Status' : s}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Ruangan</th>
                  <th className="px-4 py-3">Agenda / Keperluan</th>
                  <th className="px-4 py-3">Pemesan</th>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{b.name}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {Array.isArray(b.room_id) ? b.room_id[1] : '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="font-medium">{b.purpose}</span>
                      <span className="ml-2 text-xs capitalize text-slate-400">({b.booking_type})</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {Array.isArray(b.employee_id) ? b.employee_id[1] : '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{fmtDt(b.start_datetime)}</div>
                      <div className="text-slate-400">s/d {fmtDt(b.end_datetime)} ({b.duration}j)</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge state={b.state} />
                    </td>
                    <td className="px-4 py-3">
                      {b.state === 'confirmed' && (
                        <button
                          onClick={() => setCancelId(b.id)}
                          className="text-xs font-medium text-rose-600 hover:underline"
                        >
                          Batalkan
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={15} total={total} onPageChange={setPage} />
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Buat Booking Ruangan</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Ruangan</label>
                <select
                  required
                  value={form.room_id}
                  onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Tipe</label>
                <select
                  value={form.booking_type}
                  onChange={(e) => setForm({ ...form, booking_type: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="meeting">Meeting</option>
                  <option value="interview">Interview</option>
                  <option value="training">Training</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Agenda / Keperluan</label>
              <input
                type="text"
                required
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                placeholder="Misal: Weekly Sync Produksi"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Mulai</label>
                <input
                  type="datetime-local"
                  required
                  value={form.start_datetime}
                  onChange={(e) => setForm({ ...form, start_datetime: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Selesai</label>
                <input
                  type="datetime-local"
                  required
                  value={form.end_datetime}
                  onChange={(e) => setForm({ ...form, end_datetime: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Jumlah Peserta</label>
              <input
                type="number"
                min={1}
                value={form.attendees_count}
                onChange={(e) => setForm({ ...form, attendees_count: Number(e.target.value) })}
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
                {submitting ? 'Menyimpan...' : 'Simpan Booking'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={cancelId !== null}
        title="Batalkan Booking Ruangan?"
        description="Status booking akan diubah menjadi Cancelled di Odoo."
        confirmLabel="Ya, Batalkan"
        loading={submitting}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelId(null)}
      />
    </div>
  );
}
