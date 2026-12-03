'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clock,
  FolderKanban,
  Kanban,
  List,
  MoreVertical,
  Plus,
  Search,
  Star,
  User,
} from 'lucide-react';
import { ErrorBanner, LoadingState, ToastBanner } from '@/components/UiPrimitives';

interface Project {
  id: number;
  name: string;
  task_count: number;
}

interface Task {
  id: number;
  name: string;
  project_id: [number, string] | false;
  partner_id: [number, string] | false;
  stage_id: [number, string] | false;
  user_id: [number, string] | false;
  date_deadline: string | false;
  priority: string | false;
  kanban_state?: string | false;
  color?: number;
}

interface Stage {
  id: number;
  name: string;
  sequence: number;
}

const KANBAN_DOT: Record<string, { cls: string; label: string }> = {
  normal: { cls: 'bg-slate-300', label: 'In Progress' },
  done: { cls: 'bg-emerald-500', label: 'Ready' },
  blocked: { cls: 'bg-rose-500', label: 'Blocked' },
};

function formatRelativeDeadline(dateStr: string | false): { text: string; overdue: boolean } | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return { text: 'Today', overdue: false };
  if (diffDays === 1) return { text: 'Tomorrow', overdue: false };
  if (diffDays === -1) return { text: 'Yesterday', overdue: true };
  if (diffDays > 1) return { text: `In ${diffDays} days`, overdue: false };
  return { text: `${Math.abs(diffDays)} days ago`, overdue: true };
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [total, setTotal] = useState(0);
  const [projectId, setProjectId] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<number | null>(null);
  const [openMenuTaskId, setOpenMenuTaskId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    project_id: '',
    stage_id: '',
    date_deadline: '',
    description: '',
    priority: '0',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: '1',
        pageSize: '150',
        project_id: projectId,
        ...(search ? { search } : {}),
      });
      const res = await fetch(`/api/projects?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setProjects(json.projects || []);
      setTasks(json.tasks || []);
      setStages(json.stages || []);
      setTotal(json.total || 0);
      if (json.projects?.length && !form.project_id) {
        setForm((f) => ({ ...f, project_id: String(json.projects[0].id) }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat project');
    } finally {
      setLoading(false);
    }
  }, [projectId, search, form.project_id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast('Task baru berhasil ditambahkan ke Odoo!');
      setShowModal(false);
      setForm((f) => ({ ...f, name: '', description: '', stage_id: '' }));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membuat task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveStage = async (taskId: number, targetStageId: number) => {
    const task = tasks.find((t) => t.id === taskId);
    const currentStageId = task && Array.isArray(task.stage_id) ? task.stage_id[0] : null;
    setOpenMenuTaskId(null);
    if (currentStageId === targetStageId) return;

    const targetStage = stages.find((s) => s.id === targetStageId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, stage_id: [targetStageId, targetStage?.name || ''] } : t
      )
    );

    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, stage_id: targetStageId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setToast(`Task dipindahkan ke "${targetStage?.name || 'Stage baru'}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memindahkan stage task');
      await load();
    }
  };

  const handleTogglePriority = async (task: Task) => {
    const nextPriority = task.priority === '1' ? '0' : '1';
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, priority: nextPriority } : t)));
    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, priority: nextPriority }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah prioritas');
      await load();
    }
  };

  const handleCycleKanbanState = async (task: Task) => {
    const order = ['normal', 'done', 'blocked'];
    const cur = String(task.kanban_state || 'normal');
    const next = order[(order.indexOf(cur) + 1) % order.length];
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, kanban_state: next } : t)));
    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, kanban_state: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah status kanban');
      await load();
    }
  };

  const columns = useMemo(() => {
    const map = new Map<number, { stage: Stage; items: Task[] }>();
    for (const s of stages) {
      map.set(s.id, { stage: s, items: [] });
    }
    const unstaged: Task[] = [];

    for (const t of tasks) {
      const sid = Array.isArray(t.stage_id) ? t.stage_id[0] : null;
      if (sid && map.has(sid)) {
        map.get(sid)!.items.push(t);
      } else if (sid) {
        const sName = Array.isArray(t.stage_id) ? t.stage_id[1] : `Stage ${sid}`;
        map.set(sid, { stage: { id: sid, name: sName, sequence: 999 }, items: [t] });
      } else {
        unstaged.push(t);
      }
    }

    const result = Array.from(map.values());
    if (unstaged.length > 0) {
      result.push({ stage: { id: 0, name: 'Tanpa Stage', sequence: 9999 }, items: unstaged });
    }
    return result;
  }, [stages, tasks]);

  const openModalWithStage = (stageId?: number) => {
    setForm((f) => ({
      ...f,
      stage_id: stageId ? String(stageId) : '',
      project_id: projectId !== 'all' ? projectId : f.project_id,
    }));
    setShowModal(true);
  };

  return (
    <div className="space-y-5" onClick={() => openMenuTaskId && setOpenMenuTaskId(null)}>
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Project & Tasks</h2>
          <p className="text-sm text-slate-500">
            Kanban Board (`project.task`) · Menampilkan {tasks.length} dari {total} task
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'kanban' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>
          <button
            onClick={() => openModalWithStage()}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Tambah Task
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {toast && <ToastBanner message={toast} onClose={() => setToast(null)} />}

      {/* Project Filter Pills & Search */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setProjectId('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              projectId === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Semua Project
          </button>
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => setProjectId(String(p.id))}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                projectId === String(p.id)
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FolderKanban className="h-3.5 w-3.5" />
              {p.name} ({p.task_count})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul task..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : viewMode === 'kanban' ? (
        /* ODOO-STYLE KANBAN BOARD */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {columns.map(({ stage, items }) => {
            const isDropTarget = dragOverStageId === stage.id;
            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  if (stage.id === 0) return;
                  e.preventDefault();
                  setDragOverStageId(stage.id);
                }}
                onDragLeave={() => setDragOverStageId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStageId(null);
                  if (draggedTaskId && stage.id !== 0) {
                    handleMoveStage(draggedTaskId, stage.id);
                  }
                  setDraggedTaskId(null);
                }}
                className={`flex w-76 shrink-0 flex-col rounded-xl border transition-colors ${
                  isDropTarget
                    ? 'border-blue-400 bg-blue-50/70'
                    : 'border-slate-200/80 bg-slate-100/70'
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="truncate text-sm font-bold text-slate-800">{stage.name}</h3>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {items.length}
                    </span>
                  </div>
                  {stage.id !== 0 && (
                    <button
                      onClick={() => openModalWithStage(stage.id)}
                      title={`Tambah task di ${stage.name}`}
                      className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-blue-600"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Cards */}
                <div className="flex-1 space-y-2.5 overflow-y-auto px-2.5 pb-3 max-h-[68vh]">
                  {items.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center text-xs text-slate-400">
                      Seret task ke sini
                    </div>
                  ) : (
                    items.map((t) => {
                      const assignee = Array.isArray(t.user_id) ? t.user_id[1] : null;
                      const partnerName = Array.isArray(t.partner_id) ? t.partner_id[1] : null;
                      const projectName = Array.isArray(t.project_id) ? t.project_id[1] : null;
                      const deadlineInfo = formatRelativeDeadline(t.date_deadline);
                      const stateMeta = KANBAN_DOT[String(t.kanban_state || 'normal')] || KANBAN_DOT.normal;

                      return (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(t.id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverStageId(null);
                          }}
                          className={`relative cursor-grab rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs transition-shadow hover:shadow-sm active:cursor-grabbing ${
                            draggedTaskId === t.id ? 'opacity-50' : ''
                          }`}
                        >
                          {/* Top Row: Title + 3-dots menu */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold leading-snug text-slate-800">
                                {t.name}
                              </p>
                              {(partnerName || projectName) && (
                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                  {partnerName || projectName}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuTaskId(openMenuTaskId === t.id ? null : t.id);
                              }}
                              className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              aria-label="Menu task"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Dropdown Menu for 3-dots */}
                          {openMenuTaskId === t.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-2 top-9 z-20 w-48 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg"
                            >
                              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                Pindah ke Stage
                              </p>
                              <div className="max-h-44 overflow-y-auto">
                                {stages.map((s) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => handleMoveStage(t.id, s.id)}
                                    className={`block w-full px-3 py-1.5 text-left text-xs hover:bg-slate-100 ${
                                      Array.isArray(t.stage_id) && t.stage_id[0] === s.id
                                        ? 'font-semibold text-blue-600'
                                        : 'text-slate-700'
                                    }`}
                                  >
                                    {s.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Relative Deadline (e.g. "In 4 days") */}
                          <div className="mt-3 min-h-[20px]">
                            {deadlineInfo && (
                              <p
                                title={String(t.date_deadline)}
                                className={`text-xs font-medium ${
                                  deadlineInfo.overdue ? 'text-rose-600' : 'text-slate-600'
                                }`}
                              >
                                {deadlineInfo.text}
                              </p>
                            )}
                          </div>

                          {/* Footer Row: Star + Clock on left, Status Dot + Avatar on right */}
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="flex items-center gap-2.5 text-slate-400">
                              <button
                                type="button"
                                onClick={() => handleTogglePriority(t)}
                                title="Prioritas"
                                className="hover:text-amber-500"
                              >
                                <Star
                                  className={`h-4 w-4 ${
                                    t.priority === '1'
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-400'
                                  }`}
                                />
                              </button>
                              <span title={t.date_deadline ? `Deadline: ${t.date_deadline}` : 'Tidak ada deadline'}>
                                <Clock className="h-4 w-4 text-slate-300" />
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleCycleKanbanState(t)}
                                title={`Status: ${stateMeta.label} (klik untuk ubah)`}
                                className={`h-3 w-3 rounded-full transition-transform hover:scale-125 ${stateMeta.cls}`}
                              />
                              {assignee ? (
                                <span
                                  title={assignee}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700"
                                >
                                  {assignee.slice(0, 2).toUpperCase()}
                                </span>
                              ) : (
                                <span
                                  title="Belum ditugaskan"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400"
                                >
                                  <User className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Customer / Project</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{t.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {Array.isArray(t.partner_id)
                        ? t.partner_id[1]
                        : Array.isArray(t.project_id)
                        ? t.project_id[1]
                        : '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {Array.isArray(t.user_id) ? t.user_id[1] : '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{t.date_deadline || '-'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={Array.isArray(t.stage_id) ? t.stage_id[0] : ''}
                        onChange={(e) => handleMoveStage(t.id, Number(e.target.value))}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {stages.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah Task */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateTask}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Tambah Task Baru</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Project</label>
                <select
                  required
                  value={form.project_id}
                  onChange={(e) => setForm({ ...form, project_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Stage</label>
                <select
                  value={form.stage_id}
                  onChange={(e) => setForm({ ...form, stage_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Default Stage</option>
                  {stages.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Judul Task</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama pekerjaan..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Deadline (Opsional)</label>
              <input
                type="date"
                value={form.date_deadline}
                onChange={(e) => setForm({ ...form, date_deadline: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Deskripsi</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Task'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
