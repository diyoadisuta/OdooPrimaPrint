'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Hash, Send } from 'lucide-react';
import {
  ConfirmModal,
  ErrorBanner,
  LoadingState,
  ToastBanner,
} from '@/components/UiPrimitives';

interface Channel {
  id: number;
  name: string;
  channel_type: string;
  description: string | false;
}

interface Message {
  id: number;
  author_id: [number, string] | false;
  body: string;
  date: string;
}

function stripHtml(html: string) {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function fmtDate(val: string) {
  const d = new Date(`${val.replace(' ', 'T')}Z`);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export default function DiscussPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [confirmSend, setConfirmSend] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async (cid?: number) => {
    setLoading(true);
    setError(null);
    try {
      const url = cid ? `/api/discuss?channel_id=${cid}` : '/api/discuss';
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setChannels(json.channels || []);
      setActiveChannelId(json.activeChannelId);
      setMessages(json.messages || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat Discuss');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSend = async () => {
    if (!activeChannelId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch('/api/discuss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel_id: activeChannelId, message: draft }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast('Pesan terkirim ke channel Odoo!');
      setDraft('');
      setConfirmSend(false);
      await load(activeChannelId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengirim pesan');
      setConfirmSend(false);
    } finally {
      setSending(false);
    }
  };

  const activeChannel = channels.find((c) => c.id === activeChannelId);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Discuss & Channel</h2>
        <p className="text-sm text-slate-500">Komunikasi internal terhubung langsung ke `mail.channel` & `mail.message`</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => load(activeChannelId ?? undefined)} />}
      {toast && <ToastBanner message={toast} onClose={() => setToast(null)} />}

      {loading && channels.length === 0 ? (
        <LoadingState />
      ) : (
        <div className="grid min-h-[540px] grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:grid-cols-4">
          {/* Channels Sidebar */}
          <div className="border-b border-slate-200 bg-slate-50 p-3 md:border-b-0 md:border-r">
            <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Channels ({channels.length})
            </p>
            <div className="space-y-1">
              {channels.map((c) => (
                <button
                  key={c.id}
                  onClick={() => load(c.id)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                    c.id === activeChannelId
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  <Hash className="h-4 w-4 shrink-0" />
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Message Stream */}
          <div className="flex flex-col md:col-span-3">
            <div className="border-b border-slate-200 px-5 py-3">
              <h3 className="font-semibold text-slate-900"># {activeChannel?.name || 'Channel'}</h3>
              {activeChannel?.description && (
                <p className="text-xs text-slate-500">{activeChannel.description}</p>
              )}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[420px]">
              {messages.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">Belum ada pesan di channel ini.</p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {Array.isArray(m.author_id) ? m.author_id[1] : 'System'}
                      </span>
                      <span className="text-[11px] text-slate-400">{fmtDate(m.date)}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{stripHtml(m.body)}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) setConfirmSend(true);
              }}
              className="flex gap-2 border-t border-slate-200 p-3"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Kirim pesan ke #${activeChannel?.name || 'channel'}...`}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" /> Kirim
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmSend}
        title="Kirim Pesan ke Odoo Discuss?"
        description={`Pesan akan dikirim ke channel #${activeChannel?.name}: "${draft}"`}
        confirmLabel="Ya, Kirim"
        loading={sending}
        onConfirm={handleSend}
        onCancel={() => setConfirmSend(false)}
      />
    </div>
  );
}
