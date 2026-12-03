'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppWindow, ExternalLink, Globe } from 'lucide-react';
import { ErrorBanner, LoadingState } from '@/components/UiPrimitives';

interface ThirdApp {
  id: number;
  name: string;
  description: string | false;
  link_local: string | false;
  link_external: string | false;
}

export default function ThirdAppPage() {
  const [apps, setApps] = useState<ThirdApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/third-app');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setApps(json.apps || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat Third App');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Third App Launcher</h2>
        <p className="text-sm text-slate-500">Daftar aplikasi internal & eksternal dari modul `third.app`</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <LoadingState />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => (
            <div key={app.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                    <AppWindow className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-slate-900">{app.name}</h3>
                </div>
                <p className="mt-3 text-xs text-slate-600">{app.description || 'Tidak ada deskripsi.'}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {app.link_external && (
                  <a
                    href={app.link_external}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Globe className="h-3.5 w-3.5" /> Buka External <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {app.link_local && (
                  <a
                    href={app.link_local}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Link Lokal <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
