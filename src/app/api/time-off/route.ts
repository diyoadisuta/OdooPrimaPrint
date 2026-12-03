import { NextRequest, NextResponse } from 'next/server';
import {
  createRecord,
  getCurrentUserContext,
  m2oId,
  searchRead,
} from '@/lib/odoo';

export async function GET() {
  try {
    const user = await getCurrentUserContext();
    const employeeId = user ? m2oId(user.employee_id) : null;

    const [leaves, leaveTypes, allocations] = await Promise.all([
      searchRead(
        'hr.leave',
        [],
        [
          'id',
          'name',
          'employee_id',
          'holiday_status_id',
          'request_date_from',
          'request_date_to',
          'number_of_days',
          'state',
        ],
        { limit: 50, order: 'id desc' }
      ),
      searchRead('hr.leave.type', [], ['id', 'name'], { limit: 20 }),
      searchRead(
        'hr.leave.allocation',
        employeeId ? [['employee_id', '=', employeeId]] : [],
        ['id', 'name', 'holiday_status_id', 'number_of_days', 'state'],
        { limit: 20 }
      ).catch(() => []),
    ]);

    return NextResponse.json({
      leaves,
      leaveTypes,
      allocations,
      employeeId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data cuti' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      holiday_status_id: number;
      request_date_from: string;
      request_date_to: string;
      name: string;
    };

    const user = await getCurrentUserContext();
    const employeeId = user ? m2oId(user.employee_id) : null;
    if (!employeeId) {
      return NextResponse.json({ error: 'Employee ID tidak ditemukan.' }, { status: 400 });
    }

    const id = await createRecord('hr.leave', {
      employee_id: employeeId,
      holiday_status_id: Number(body.holiday_status_id),
      request_date_from: body.request_date_from,
      request_date_to: body.request_date_to,
      date_from: `${body.request_date_from} 01:00:00`,
      date_to: `${body.request_date_to} 10:00:00`,
      name: body.name || 'Pengajuan Cuti via PrimaSpace',
    });

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengajukan cuti' },
      { status: 500 }
    );
  }
}
