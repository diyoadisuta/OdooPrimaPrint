import { NextRequest, NextResponse } from 'next/server';
import { createRecord, searchRead, toOdooUtcString } from '@/lib/odoo';

export async function GET() {
  try {
    const events = await searchRead(
      'calendar.event',
      [],
      ['id', 'name', 'start', 'stop', 'location', 'description', 'user_id', 'allday'],
      { limit: 50, order: 'start desc' }
    );
    return NextResponse.json({ events });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat calendar' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name: string;
      start: string;
      stop: string;
      location?: string;
      description?: string;
    };

    const id = await createRecord('calendar.event', {
      name: body.name,
      start: toOdooUtcString(body.start),
      stop: toOdooUtcString(body.stop),
      ...(body.location ? { location: body.location } : {}),
      ...(body.description ? { description: body.description } : {}),
    });

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal membuat event' },
      { status: 500 }
    );
  }
}
