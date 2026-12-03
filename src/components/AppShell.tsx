'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  AppWindow,
  Calendar,
  CalendarOff,
  Clock,
  Contact,
  DoorOpen,
  Factory,
  FolderKanban,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  Users,
  X,
} from 'lucide-react';

interface NavGroup {
  label: string;
  items: { href: string; label: string; icon: React.ReactNode }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Utama',
    items: [
      { href: '/', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { href: '/analytics', label: 'KPI & Prima Health', icon: <Activity className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Portal Karyawan',
    items: [
      { href: '/attendances', label: 'Absensi (Check-In)', icon: <Clock className="h-4 w-4" /> },
      { href: '/time-off', label: 'Cuti & Izin', icon: <CalendarOff className="h-4 w-4" /> },
      { href: '/rooms', label: 'Room Booking', icon: <DoorOpen className="h-4 w-4" /> },
      { href: '/employees', label: 'Karyawan', icon: <Users className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Operasional',
    items: [
      { href: '/manufacturing', label: 'Manufacturing', icon: <Factory className="h-4 w-4" /> },
      { href: '/inventory', label: 'Inventory & Stok', icon: <Package className="h-4 w-4" /> },
      { href: '/projects', label: 'Project & Tasks', icon: <FolderKanban className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Komunikasi & Lainnya',
    items: [
      { href: '/discuss', label: 'Discuss', icon: <MessageSquare className="h-4 w-4" /> },
      { href: '/calendar', label: 'Calendar', icon: <Calendar className="h-4 w-4" /> },
      { href: '/contacts', label: 'Contacts', icon: <Contact className="h-4 w-4" /> },
      { href: '/third-app', label: 'Third App', icon: <AppWindow className="h-4 w-4" /> },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNav = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
            P
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">PrimaSpace</p>
            <p className="text-[11px] text-slate-400">CV Prima Print · Odoo 14</p>
          </div>
        </div>
        {renderNav()}
        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-xs font-bold">
              DA
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">Dio Adista Laksono</p>
              <p className="truncate text-[11px] text-emerald-400">● Live8 Connected</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-slate-900 text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 font-bold">
                  P
                </div>
                <span className="text-sm font-bold">PrimaSpace</span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-semibold text-slate-800 sm:text-base">
                Portal Terpadu CV Prima Print
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Sinkronisasi real-time dengan Odoo ERP (`live8.primaprint.co.id`)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">
              ● Odoo 14 Live
            </span>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
              <span className="text-xs font-semibold text-slate-700">dio</span>
              <span className="hidden text-xs text-slate-400 sm:inline">| STAFF</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
