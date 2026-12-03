'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  Calendar,
  Clock,
  DoorOpen,
  Factory,
  FolderKanban,
  LogIn,
  LogOut,
  MessageSquare,
  Users,
} from 'lucide-react';
import {
  ConfirmModal,
  ErrorBanner,
  LoadingState,
  StatCard,
  ToastBanner,
} from '@/components/UiPrimitives';

interface DashboardData {
  user: {
    id: number;
    name: string;
    login: string;
    employee_id: [number, string] | false;
    company_id: [number, string] | false;
  } | null;
  stats: {
    employeeCount: number;
    moActiveCount: number;
    taskOpenCount: number;
    bookingTodayCount: number;
  };
  moByState: { state: string; count: number }[];
  myLastAttendance: {
    id: number;
    check_in: string;
    check_out: string | false;
    worked_hours: number;
  } | null;
  upcomingEvents: {
    id: number;
    name: string;
    start: string;
    stop: string;
    location: string | false;
  }[];
  recentMessages: {
    id: number;
    author_id: [number, string] | false;
    body: string;
    date: string;
    record_name: string | false;
  }[];
}

function fmtDate(val: string | false | null | undefined) {
  if (!val) return '-';
  const d = new Date(val.includes('T') ? val : `${val.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

function stripHtml(html: string) {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'check_in' | 'check_out' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat dashboard');
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAttendance = async () => {
    if (!confirmAction) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/attendances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: confirmAction }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memproses absensi');
      setToast(confirmAction === 'check_in' ? 'Check-In berhasil dicatat ke Odoo!' : 'Check-Out berhasil dicatat ke Odoo!');
      setConfirmAction(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengirim absensi');
      setConfirmAction(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState text="Menghubungkan ke server Odoo CV Prima Print..." />;

  const isCheckedIn = Boolean(data?.myLastAttendance && !data.myLastAttendance.check_out);

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} onRetry={load} />}
      {toast && <ToastBanner message={toast} onClose={() => setToast(null)} />}

      {/* Welcome & Quick Attendance Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 p-6 text-white shadow-sm md:flex-row md:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-blue-300">
            {Array.isArray(data?.user?.company_id) ? data.user.company_id[1] : 'CV Prima Print'}
          </p>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">
            Halo, {Array.isArray(data?.user?.employee_id) ? data.user.employee_id[1] : data?.user?.name || 'Dio'}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {data?.myLastAttendance
              ? isCheckedIn
                ? `Status saat ini: Sedang Bekerja (Check-In sejak ${fmtDate(data.myLastAttendance.check_in)})`
                : `Absensi terakhir: Check-Out pada ${fmtDate(data.myLastAttendance.check_out)}`
              : 'Belum ada catatan absensi terbaru.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isCheckedIn ? (
            <button
              onClick={() => setConfirmAction('check_out')}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-600"
            >
              <LogOut className="h-4 w-4" />
              Check-Out Sekarang
            </button>
          ) : (
            <button
              onClick={() => setConfirmAction('check_in')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-600"
            >
              <LogIn className="h-4 w-4" />
              Check-In Sekarang
            </button>
          )}
          <Link
            href="/attendances"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20"
          >
            <Clock className="h-4 w-4" />
            Riwayat Absensi
          </Link>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Manufacturing Aktif"
          value={data?.stats.moActiveCount ?? 0}
          subtitle="Confirmed / In Progress / To Close"
          icon={<Factory className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Task Project Aktif"
          value={data?.stats.taskOpenCount ?? 0}
          subtitle="Total task berjalan di Odoo"
          icon={<FolderKanban className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          title="Booking Ruang Hari Ini"
          value={data?.stats.bookingTodayCount ?? 0}
          subtitle="Ruang Meeting Depan & Belakang"
          icon={<DoorOpen className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          title="Total Karyawan"
          value={data?.stats.employeeCount ?? 0}
          subtitle="Terdaftar di HR Employees"
          icon={<Users className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      {/* Chart + Agenda + Discuss */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Distribusi Status Manufacturing Orders</h3>
              <p className="text-xs text-slate-500">Data agregasi langsung dari `mrp.production`</p>
            </div>
            <Link href="/manufacturing" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
              Lihat semua <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.moByState || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="state" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Jumlah MO" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <h3 className="text-base font-semibold text-slate-900">Agenda Terdekat</h3>
            </div>
            <Link href="/calendar" className="text-xs font-medium text-blue-600 hover:underline">
              Calendar
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.upcomingEvents || []).length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">Tidak ada agenda mendatang.</p>
            ) : (
              data?.upcomingEvents.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-sm font-medium text-slate-900">{ev.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{fmtDate(ev.start)}</p>
                  {ev.location && <p className="mt-0.5 text-xs text-slate-400">{ev.location}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Discuss Messages */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">Aktivitas & Pesan Terbaru</h3>
          </div>
          <Link href="/discuss" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
            Buka Discuss <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {(data?.recentMessages || []).map((m) => (
            <div key={m.id} className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800">
                  {Array.isArray(m.author_id) ? m.author_id[1] : 'System'}
                  {m.record_name && <span className="ml-2 font-normal text-slate-400">di {m.record_name}</span>}
                </p>
                <p className="truncate text-sm text-slate-600">{stripHtml(m.body)}</p>
              </div>
              <span className="shrink-0 text-xs text-slate-400">{fmtDate(m.date)}</span>
            </div>
          ))}
        </div>
      </div>

      <ConfirmModal
        open={confirmAction !== null}
        title={confirmAction === 'check_in' ? 'Konfirmasi Check-In' : 'Konfirmasi Check-Out'}
        description={
          confirmAction === 'check_in'
            ? 'Catat waktu Check-In sekarang ke modul Attendances Odoo?'
            : 'Akhiri sesi kerja dan catat waktu Check-Out sekarang ke Odoo?'
        }
        confirmLabel={confirmAction === 'check_in' ? 'Ya, Check-In' : 'Ya, Check-Out'}
        loading={submitting}
        onConfirm={handleAttendance}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
