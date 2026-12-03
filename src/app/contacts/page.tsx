'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Mail, MapPin, Phone, Search, User } from 'lucide-react';
import { ErrorBanner, LoadingState, Pagination } from '@/components/UiPrimitives';

interface Partner {
  id: number;
  name: string;
  email: string | false;
  phone: string | false;
  mobile: string | false;
  city: string | false;
  is_company: boolean;
  customer_rank: number;
  supplier_rank: number;
}

export default function ContactsPage() {
  const [records, setRecords] = useState<Partner[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '24',
        filter,
        ...(search ? { search } : {}),
      });
      const res = await fetch(`/api/contacts?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setRecords(json.records || []);
      setTotal(json.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat contacts');
    } finally {
      setLoading(false);
    }
  }, [page, filter, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Contacts & Partners</h2>
        <p className="text-sm text-slate-500">Direktori customer, vendor, dan relasi (`res.partner` · {total.toLocaleString('id-ID')} kontak)</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: 'Semua' },
            { key: 'customer', label: 'Customer' },
            { key: 'supplier', label: 'Vendor' },
            { key: 'company', label: 'Perusahaan' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => { setFilter(f.key); setPage(1); }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                filter === f.key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari nama, email, telepon..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {records.map((p) => (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-slate-100 p-2.5 text-slate-700">
                    {p.is_company ? <Building2 className="h-5 w-5" /> : <User className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-slate-900">{p.name}</h3>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.customer_rank > 0 && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">Customer</span>
                      )}
                      {p.supplier_rank > 0 && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Vendor</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{p.email || '-'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{p.mobile || p.phone || '-'}</span>
                  </div>
                  {p.city && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{p.city}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white">
            <Pagination page={page} pageSize={24} total={total} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}
