'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Mail, Phone, Search, Users } from 'lucide-react';
import { ErrorBanner, LoadingState, Pagination } from '@/components/UiPrimitives';

interface Employee {
  id: number;
  name: string;
  job_title: string | false;
  department_id: [number, string] | false;
  work_email: string | false;
  work_phone: string | false;
  mobile_phone: string | false;
  parent_id: [number, string] | false;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deptId, setDeptId] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '24',
        department_id: deptId,
        ...(search ? { search } : {}),
      });
      const res = await fetch(`/api/employees?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setEmployees(json.employees || []);
      setDepartments(json.departments || []);
      setTotal(json.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat karyawan');
    } finally {
      setLoading(false);
    }
  }, [page, deptId, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Direktori Karyawan</h2>
        <p className="text-sm text-slate-500">Daftar seluruh karyawan aktif di `hr.employee` ({total} karyawan)</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari nama atau jabatan..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <select
          value={deptId}
          onChange={(e) => { setDeptId(e.target.value); setPage(1); }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="all">Semua Departemen</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {employees.map((emp) => (
              <div key={emp.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                    {emp.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-slate-900">{emp.name}</h3>
                    <p className="truncate text-xs text-slate-500">{emp.job_title || 'Staff'}</p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      <Users className="h-3 w-3" />
                      {Array.isArray(emp.department_id) ? emp.department_id[1] : 'Umum'}
                    </span>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{emp.work_email || '-'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{emp.mobile_phone || emp.work_phone || '-'}</span>
                  </div>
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
