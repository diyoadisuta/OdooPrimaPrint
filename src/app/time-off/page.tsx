'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarOff, Plus } from 'lucide-react';
import {
  ErrorBanner,
  LoadingState,
  StatCard,
  StatusBadge,
  ToastBanner,
} from '@/components/UiPrimitives';

interface LeaveRow {
  id: number;
  name: string | false;
  employee_id: [number, string] | false;
  holiday_status_id: [number, string] | false;
  request_date_from: string;
  request_date_to: string;
  number_of_days: number;
  state: string;
}

export default function TimeOffPage() {
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<{ id: number; name: string }[]>([]);
  const [allocations, setAllocations] = useState<{ id: number; name: string; number_of_days: number; holiday_status_id: [number, string] }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    holiday_status_id: '',
    request_date_from: '',
    request_date_to: '',
    name: '',
  });

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setForm((f) => ({
      ...f,
      request_date_from: f.request_date_from || today,
      request_date_to: f.request_date_to || today,
    }));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/time-off');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setLeaves(json.leaves || []);
      setLeaveTypes(json.leaveTypes || []);
      setAllocations(json.allocations || []);
      if (json.leaveTypes?.length && !form.holiday_status_id) {
        setForm((f) => ({ ...f, holiday_status_id: String(json.leaveTypes[0].id) }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data cuti');
    } finally {
      setLoading(false);
    }
  }, [form.holiday_status_id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/time-off', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast('Pengajuan cuti berhasil dikirim ke Odoo!');
      setShowModal(false);
      setForm((f) => ({ ...f, name: '' }));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengajukan cuti');
    } finally {
      setSubmitting(false);
    }
  };

  const totalAllocated = allocations.reduce((acc, a) => acc + (a.number_of_days || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Cuti & Izin (Time Off)</h2>
          <p className="text-sm text-slate-500">Kuota alokasi & pengajuan cuti (`hr.leave`)</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Ajukan Cuti / Izin
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {toast && <ToastBanner message={toast} onClose={() => setToast(null)} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Alokasi Cuti Saya"
          value={`${totalAllocated} Hari`}
          subtitle={`${allocations.length} alokasi aktif`}
          icon={<CalendarOff className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Total Pengajuan"
          value={leaves.length}
          subtitle="Riwayat di Odoo"
          icon={<CalendarOff className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          title="Jenis Cuti Tersedia"
          value={leaveTypes.length}
          subtitle={leaveTypes.map((t) => t.name).join(', ') || '-'}
          icon={<CalendarOff className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Karyawan</th>
                  <th className="px-4 py-3">Jenis Cuti</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Durasi</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {Array.isArray(l.employee_id) ? l.employee_id[1] : '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {Array.isArray(l.holiday_status_id) ? l.holiday_status_id[1] : '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{l.name || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {l.request_date_from} s/d {l.request_date_to}
                    </td>
                    <td className="px-4 py-3 font-medium">{l.number_of_days} hari</td>
                    <td className="px-4 py-3">
                      <StatusBadge state={l.state} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Ajukan Cuti / Izin</h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Jenis Cuti</label>
              <select
                required
                value={form.holiday_status_id}
                onChange={(e) => setForm({ ...form, holiday_status_id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {leaveTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Dari Tanggal</label>
                <input
                  type="date"
                  required
                  value={form.request_date_from}
                  onChange={(e) => setForm({ ...form, request_date_from: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Sampai Tanggal</label>
                <input
                  type="date"
                  required
                  value={form.request_date_to}
                  onChange={(e) => setForm({ ...form, request_date_to: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Alasan / Keterangan</label>
              <textarea
                required
                rows={3}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Tuliskan alasan cuti..."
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
                {submitting ? 'Mengirim...' : 'Kirim ke Odoo'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
