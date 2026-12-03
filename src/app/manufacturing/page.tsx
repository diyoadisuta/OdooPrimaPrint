'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Factory, Search } from 'lucide-react';
import { ErrorBanner, LoadingState, Pagination, StatusBadge } from '@/components/UiPrimitives';

interface MoRow {
  id: number;
  name: string;
  product_id: [number, string] | false;
  product_qty: number;
  qty_producing: number;
  product_uom_id: [number, string] | false;
  date_planned_start: string | false;
  state: string;
  origin: string | false;
}

interface WoRow {
  id: number;
  name: string;
  production_id: [number, string] | false;
  workcenter_id: [number, string] | false;
  product_id: [number, string] | false;
  state: string;
  duration_expected: number;
  duration: number;
}

export default function ManufacturingPage() {
  const [tab, setTab] = useState<'mo' | 'wo'>('mo');
  const [records, setRecords] = useState<(MoRow | WoRow)[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stateFilter, setStateFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        tab,
        page: String(page),
        pageSize: '20',
        state: stateFilter,
        ...(search ? { search } : {}),
      });
      const res = await fetch(`/api/manufacturing?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setRecords(json.records || []);
      setTotal(json.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data produksi');
    } finally {
      setLoading(false);
    }
  }, [tab, page, stateFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const states = tab === 'mo'
    ? ['all', 'confirmed', 'progress', 'to_close', 'done', 'cancel']
    : ['all', 'ready', 'progress', 'done', 'pending', 'cancel'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manufacturing & Produksi</h2>
          <p className="text-sm text-slate-500">Monitoring Manufacturing Orders (`mrp.production`) & Work Orders (`mrp.workorder`)</p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => { setTab('mo'); setStateFilter('all'); setPage(1); }}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'mo' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
          >
            Manufacturing Orders
          </button>
          <button
            onClick={() => { setTab('wo'); setStateFilter('all'); setPage(1); }}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'wo' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
          >
            Work Orders
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {states.map((s) => (
            <button
              key={s}
              onClick={() => { setStateFilter(s); setPage(1); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                stateFilter === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {s === 'all' ? 'Semua' : s.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari nomor MO / produk..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            {tab === 'mo' ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">No. MO</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Qty Target</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Jadwal Mulai</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(records as MoRow[]).map((mo) => (
                    <tr key={mo.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Factory className="h-3.5 w-3.5" />
                          {mo.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {Array.isArray(mo.product_id) ? mo.product_id[1] : '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {mo.product_qty} {Array.isArray(mo.product_uom_id) ? mo.product_uom_id[1] : ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{mo.origin || '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{mo.date_planned_start || '-'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge state={mo.state} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Work Order</th>
                    <th className="px-4 py-3">No. MO</th>
                    <th className="px-4 py-3">Work Center</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Durasi (m)</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(records as WoRow[]).map((wo) => (
                    <tr key={wo.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{wo.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-blue-700">
                        {Array.isArray(wo.production_id) ? wo.production_id[1] : '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {Array.isArray(wo.workcenter_id) ? wo.workcenter_id[1] : '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {Array.isArray(wo.product_id) ? wo.product_id[1] : '-'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {wo.duration?.toFixed(1) || '0'} / {wo.duration_expected?.toFixed(1) || '0'} m
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge state={wo.state} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pagination page={page} pageSize={20} total={total} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
