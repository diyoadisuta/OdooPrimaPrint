'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Package, Search } from 'lucide-react';
import { ErrorBanner, LoadingState, Pagination, StatusBadge } from '@/components/UiPrimitives';

interface ProductRow {
  id: number;
  name: string;
  default_code: string | false;
  type: string;
  qty_available: number;
  virtual_available: number;
  uom_id: [number, string] | false;
  categ_id: [number, string] | false;
}

interface PickingRow {
  id: number;
  name: string;
  partner_id: [number, string] | false;
  picking_type_id: [number, string] | false;
  scheduled_date: string | false;
  origin: string | false;
  state: string;
}

export default function InventoryPage() {
  const [tab, setTab] = useState<'products' | 'pickings'>('products');
  const [records, setRecords] = useState<(ProductRow | PickingRow)[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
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
      const res = await fetch(`/api/inventory?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setRecords(json.records || []);
      setTotal(json.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat inventory');
    } finally {
      setLoading(false);
    }
  }, [tab, page, stateFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Inventory & Stok Gudang</h2>
          <p className="text-sm text-slate-500">Katalog stok produk (`product.template`) & transfer gudang (`stock.picking`)</p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => { setTab('products'); setPage(1); }}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'products' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
          >
            Produk & Stok
          </button>
          <button
            onClick={() => { setTab('pickings'); setPage(1); }}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'pickings' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
          >
            Operasi Transfer
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        {tab === 'pickings' ? (
          <div className="flex flex-wrap gap-1.5">
            {['all', 'draft', 'waiting', 'confirmed', 'assigned', 'done', 'cancel'].map((s) => (
              <button
                key={s}
                onClick={() => { setStateFilter(s); setPage(1); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                  stateFilter === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {s === 'all' ? 'Semua' : s}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-500">Menampilkan katalog produk & ketersediaan stok on-hand</span>
        )}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={tab === 'products' ? 'Cari nama / kode produk...' : 'Cari ref transfer / origin...'}
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            {tab === 'products' ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Nama Produk</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">On Hand</th>
                    <th className="px-4 py-3">Forecast</th>
                    <th className="px-4 py-3">Satuan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(records as ProductRow[]).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.default_code || '-'}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-slate-400" />
                          {p.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {Array.isArray(p.categ_id) ? p.categ_id[1] : '-'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <span className={p.qty_available <= 0 ? 'text-rose-600' : 'text-emerald-700'}>
                          {p.qty_available}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.virtual_available}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {Array.isArray(p.uom_id) ? p.uom_id[1] : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Tipe Operasi</th>
                    <th className="px-4 py-3">Partner</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Jadwal</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(records as PickingRow[]).map((pk) => (
                    <tr key={pk.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">{pk.name}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {Array.isArray(pk.picking_type_id) ? pk.picking_type_id[1] : '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {Array.isArray(pk.partner_id) ? pk.partner_id[1] : '-'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{pk.origin || '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{pk.scheduled_date || '-'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge state={pk.state} />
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
