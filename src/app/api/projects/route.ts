import { NextRequest, NextResponse } from 'next/server';
import { createRecord, searchCount, searchRead, writeRecord } from '@/lib/odoo';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(200, Math.max(5, Number(sp.get('pageSize') || 120)));
    const projectId = sp.get('project_id');
    const search = (sp.get('search') || '').trim();

    const domain: unknown[] = [];
    if (projectId && projectId !== 'all') {
      domain.push(['project_id', '=', Number(projectId)]);
    }
    if (search) {
      domain.push(['name', 'ilike', search]);
    }

    const stageDomain: unknown[] = [];
    if (projectId && projectId !== 'all') {
      stageDomain.push(['project_ids', 'in', [Number(projectId)]]);
    }

    const [projects, total, tasks, rawStages] = await Promise.all([
      searchRead('project.project', [], ['id', 'name', 'task_count', 'user_id'], { limit: 50, order: 'name asc' }),
      searchCount('project.task', domain),
      searchRead(
        'project.task',
        domain,
        ['id', 'name', 'project_id', 'partner_id', 'stage_id', 'user_id', 'date_deadline', 'priority', 'kanban_state', 'color', 'activity_state'],
        { limit: pageSize, offset: (page - 1) * pageSize, order: 'priority desc, id desc' }
      ),
      searchRead<{ id: number; name: string; sequence: number; project_ids: number[] }>(
        'project.task.type',
        stageDomain,
        ['id', 'name', 'sequence', 'project_ids'],
        { limit: 50, order: 'sequence asc, id asc' }
      ).catch(() => []),
    ]);

    // If project-specific stages returned empty, fallback to all stages used by the tasks
    let stages = rawStages;
    if (stages.length === 0) {
      stages = await searchRead<{ id: number; name: string; sequence: number; project_ids: number[] }>(
        'project.task.type',
        [],
        ['id', 'name', 'sequence', 'project_ids'],
        { limit: 50, order: 'sequence asc, id asc' }
      ).catch(() => []);
    }

    return NextResponse.json({ projects, tasks, stages, total, page, pageSize });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data project' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name: string;
      project_id: number;
      stage_id?: number;
      date_deadline?: string;
      description?: string;
      priority?: string;
    };
    const id = await createRecord('project.task', {
      name: body.name,
      project_id: Number(body.project_id),
      ...(body.stage_id ? { stage_id: Number(body.stage_id) } : {}),
      ...(body.date_deadline ? { date_deadline: body.date_deadline } : {}),
      ...(body.description ? { description: body.description } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
    });
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal membuat task' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id: number;
      stage_id?: number;
      priority?: string;
      kanban_state?: string;
    };
    const values: Record<string, unknown> = {};
    if (body.stage_id !== undefined) values.stage_id = Number(body.stage_id);
    if (body.priority !== undefined) values.priority = body.priority;
    if (body.kanban_state !== undefined) values.kanban_state = body.kanban_state;

    await writeRecord('project.task', [Number(body.id)], values);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui task' },
      { status: 500 }
    );
  }
}
