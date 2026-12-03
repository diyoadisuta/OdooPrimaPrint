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
    const pageSize = Math.min(50, Math.max(5, Number(sp.get('pageSize') || 20)));
    const search = (sp.get('search') || '').trim();
    const mine = sp.get('mine') === 'true';

    const user = await getCurrentUserContext();
    const employeeId = user ? m2oId(user.employee_id) : null;

    const domain: unknown[] = [];
    if (mine && employeeId) {
      domain.push(['employee_id', '=', employeeId]);
    }
    if (search) {
      domain.push(['employee_id.name', 'ilike', search]);
    }

    const [total, records, myLatest] = await Promise.all([
      searchCount('hr.attendance', domain),
      searchRead(
        'hr.attendance',
        domain,
        ['id', 'employee_id', 'check_in', 'check_out', 'worked_hours'],
        { limit: pageSize, offset: (page - 1) * pageSize, order: 'check_in desc' }
      ),
      employeeId
        ? searchRead<{ id: number; check_in: string; check_out: string | false; worked_hours: number }>(
            'hr.attendance',
            [['employee_id', '=', employeeId]],
            ['id', 'check_in', 'check_out', 'worked_hours'],
            { limit: 1, order: 'check_in desc' }
          )
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      records,
      total,
      page,
      pageSize,
      employeeId,
      myLatest: myLatest[0] ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data absensi' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { action: 'check_in' | 'check_out' };
    const user = await getCurrentUserContext();
    const employeeId = user ? m2oId(user.employee_id) : null;
    if (!employeeId) {
      return NextResponse.json({ error: 'Akun Odoo tidak terhubung ke data karyawan.' }, { status: 400 });
    }

    const openAttendances = await searchRead<{ id: number; check_in: string }>(
      'hr.attendance',
      [['employee_id', '=', employeeId], ['check_out', '=', false]],
      ['id', 'check_in'],
      { limit: 1, order: 'check_in desc' }
    );

    const nowUtc = toOdooUtcString(new Date());

    if (body.action === 'check_in') {
      if (openAttendances.length > 0) {
        return NextResponse.json(
          { error: 'Anda masih memiliki sesi Check-In yang belum Check-Out.' },
          { status: 400 }
        );
      }
      const id = await createRecord('hr.attendance', {
        employee_id: employeeId,
        check_in: nowUtc,
      });
      return NextResponse.json({ ok: true, id, action: 'check_in' });
    }

    if (body.action === 'check_out') {
      if (openAttendances.length === 0) {
        return NextResponse.json(
          { error: 'Tidak ada sesi Check-In aktif untuk Check-Out.' },
          { status: 400 }
        );
      }
      await writeRecord('hr.attendance', [openAttendances[0].id], {
        check_out: nowUtc,
      });
      return NextResponse.json({ ok: true, id: openAttendances[0].id, action: 'check_out' });
    }

    return NextResponse.json({ error: 'Aksi tidak valid' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memproses absensi' },
      { status: 500 }
    );
  }
}
