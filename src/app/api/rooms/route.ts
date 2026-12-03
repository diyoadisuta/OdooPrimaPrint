import { NextRequest, NextResponse } from 'next/server';
import {
  createRecord,
  getCurrentUserContext,
  m2oId,
  searchCount,
  searchRead,
  toOdooUtcString,
  writeRecord,
} from '@/lib/odoo';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(50, Math.max(5, Number(sp.get('pageSize') || 15)));
    const state = sp.get('state') || 'all';

    const domain: unknown[] = [];
    if (state !== 'all') {
      domain.push(['state', '=', state]);
    }

    const [rooms, total, bookings] = await Promise.all([
      searchRead(
        'room.room',
        [['active', '=', true]],
        ['id', 'name', 'code', 'capacity', 'room_type', 'description', 'booking_count'],
        { limit: 20, order: 'code asc' }
      ),
      searchCount('room.booking', domain),
      searchRead(
        'room.booking',
        domain,
        [
          'id',
          'name',
          'room_id',
          'purpose',
          'booking_type',
          'employee_id',
          'start_datetime',
          'end_datetime',
          'duration',
          'attendees_count',
          'state',
          'notes',
        ],
        { limit: pageSize, offset: (page - 1) * pageSize, order: 'start_datetime desc' }
      ),
    ]);

    return NextResponse.json({ rooms, bookings, total, page, pageSize });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data room booking' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      room_id: number;
      purpose: string;
      booking_type: string;
      start_datetime: string;
      end_datetime: string;
      attendees_count: number;
      notes?: string;
    };

    const user = await getCurrentUserContext();
    const employeeId = user ? m2oId(user.employee_id) : null;
    if (!employeeId) {
      return NextResponse.json({ error: 'Employee ID tidak ditemukan.' }, { status: 400 });
    }

    const id = await createRecord('room.booking', {
      room_id: Number(body.room_id),
      purpose: body.purpose,
      booking_type: body.booking_type || 'meeting',
      employee_id: employeeId,
      start_datetime: toOdooUtcString(body.start_datetime),
      end_datetime: toOdooUtcString(body.end_datetime),
      attendees_count: Number(body.attendees_count || 1),
      notes: body.notes || false,
    });

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal membuat booking ruang' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id: number; state: 'cancelled' | 'confirmed' };
    await writeRecord('room.booking', [Number(body.id)], { state: body.state });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui status booking' },
      { status: 500 }
    );
  }
}
