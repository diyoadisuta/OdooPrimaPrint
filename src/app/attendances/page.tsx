'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Clock, LogIn, LogOut, Search } from 'lucide-react';
import {
  ConfirmModal,
  ErrorBanner,
  LoadingState,
  Pagination,
  StatusBadge,
  ToastBanner,
} from '@/components/UiPrimitives';

interface AttendanceRow {
  id: number;
  employee_id: [number, string] | false;
  check_in: string;
  check_out: string | false;
  worked_hours: number;
}

function fmtDate(val: string | false) {
  if (!val) return '-';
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

export default function AttendancesPage() {
  const [records, setRecords] = useState<AttendanceRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [mine, setMine] = useState(true);
  const [myLatest, setMyLatest] = useState<AttendanceRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'check_in' | 'check_out' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        mine: String(mine),
        ...(search ? { search } : {}),
      });
      const res = await fetch(`/api/attendances?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat absensi');
      setRecords(json.records || []);
      setTotal(json.total || 0);
      setMyLatest(json.myLatest || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }, [page, mine, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async () => {
    if (!confirmAction) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/attendances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: confirmAction }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast(confirmAction === 'check_in' ? 'Berhasil Check-In!' : 'Berhasil Check-Out!');
      setConfirmAction(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengirim absensi');
      setConfirmAction(null);
    } finally {
      setSubmitting(false);
    }
  };

  const isCheckedIn = Boolean(myLatest && !myLatest.check_out);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Absensi Karyawan (Attendances)</h2>
          <p className="text-sm text-slate-500">Check-In / Check-Out langsung dan riwayat `hr.attendance`</p>
        </div>
        {isCheckedIn ? (
          <button
            onClick={() => setConfirmAction('check_out')}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <LogOut className="h-4 w-4" /> Check-Out
          </button>
        ) : (
          <button
            onClick={() => setConfirmAction('check_in')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <LogIn className="h-4 w-4" /> Check-In
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {toast && <ToastBanner message={toast} onClose={() => setToast(null)} />}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setMine(true); setPage(1); }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${mine ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Absensi Saya
          </button>
          <button
            onClick={() => { setMine(false); setPage(1); }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${!mine ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Semua Karyawan
          </button>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari nama karyawan..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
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
                  <th className="px-4 py-3">Check-In</th>
                  <th className="px-4 py-3">Check-Out</th>
                  <th className="px-4 py-3">Durasi (Jam)</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {Array.isArray(r.employee_id) ? r.employee_id[1] : '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{fmtDate(r.check_in)}</td>
                    <td className="px-4 py-3 text-slate-600">{fmtDate(r.check_out)}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {r.worked_hours ? r.worked_hours.toFixed(2) : '0.00'} jam
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge state={r.check_out ? 'done' : 'progress'} label={r.check_out ? 'Selesai' : 'Aktif'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={20} total={total} onPageChange={setPage} />
        </div>
      )}

      <ConfirmModal
        open={confirmAction !== null}
        title={confirmAction === 'check_in' ? 'Konfirmasi Check-In' : 'Konfirmasi Check-Out'}
        description="Aksi ini akan langsung menyimpan catatan absensi ke database Odoo CV Prima Print."
        loading={submitting}
        onConfirm={handleAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
