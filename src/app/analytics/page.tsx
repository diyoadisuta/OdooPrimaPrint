'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Activity, HeartPulse, Palette, Target } from 'lucide-react';
import { ErrorBanner, LoadingState, StatCard } from '@/components/UiPrimitives';

interface KpiRecord {
  id: number;
  title: string;
  designName: string;
  stage: string;
  orderedQty: number;
  deliveredQty: number;
}

interface HealthTarget {
  id: number;
  metric_code: string;
  target_value: number;
  unit: string;
  notes: string | false;
  last_updated: string;
}

interface AnalyticsData {
  kpiSummary: {
    totalRecords: number;
    byStage: { name: string; count: number }[];
    byDesigner: { name: string; count: number }[];
    sampleRecords: KpiRecord[];
  };
  healthTargets: HealthTarget[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/analytics');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat analitik');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState text="Mengambil data KPI Design & Prima Health dari Odoo..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">KPI Design & Prima Health</h2>
        <p className="text-sm text-slate-500">
          Analitik custom module `kpi.design` dan target metrik `prima.health.metric.target`
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Pekerjaan Design"
          value={data?.kpiSummary.totalRecords.toLocaleString('id-ID') ?? 0}
          subtitle="Record dari kpi.design"
          icon={<Palette className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Stage Aktif Design"
          value={data?.kpiSummary.byStage.length ?? 0}
          subtitle="Tahapan produksi & desain"
          icon={<Activity className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          title="Target Prima Health"
          value={data?.healthTargets.length ?? 0}
          subtitle="Metrik kesehatan bisnis aktif"
          icon={<HeartPulse className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-4 text-base font-semibold text-slate-900">Distribusi KPI Design per Stage</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.kpiSummary.byStage || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Jumlah" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-4 text-base font-semibold text-slate-900">Top 10 Beban Kerja Designer</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.kpiSummary.byDesigner || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Task" fill="#7c3aed" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Prima Health Targets */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Target className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-semibold text-slate-900">Konfigurasi Target Prima Health</h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(data?.healthTargets || []).map((t) => (
            <div key={t.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="font-mono text-xs font-semibold uppercase text-slate-500">
                {t.metric_code.replace(/_/g, ' ')}
              </p>
              <p className="mt-1.5 text-xl font-bold text-slate-900">
                {t.target_value.toLocaleString('id-ID')}{' '}
                <span className="text-sm font-medium text-slate-500">{t.unit}</span>
              </p>
              {t.notes && <p className="mt-2 text-xs text-slate-600">{t.notes}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Recent KPI Design Records */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">Sampel Data KPI Design Terbaru</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Judul Pekerjaan</th>
                <th className="px-4 py-3">Designer</th>
                <th className="px-4 py-3">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.kpiSummary.sampleRecords || []).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">#{r.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.title}</td>
                  <td className="px-4 py-3 text-slate-600">{r.designName || '-'}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                      {r.stage || '-'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
