import { NextRequest, NextResponse } from 'next/server';
import { searchCount, searchRead } from '@/lib/odoo';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(50, Math.max(5, Number(sp.get('pageSize') || 24)));
    const search = (sp.get('search') || '').trim();
    const deptId = sp.get('department_id');

    const domain: unknown[] = [];
    if (search) {
      domain.push('|', ['name', 'ilike', search], ['job_title', 'ilike', search]);
    }
    if (deptId && deptId !== 'all') {
      domain.push(['department_id', '=', Number(deptId)]);
    }

    const [total, employees, departments] = await Promise.all([
      searchCount('hr.employee', domain),
      searchRead(
        'hr.employee',
        domain,
        ['id', 'name', 'job_title', 'department_id', 'work_email', 'work_phone', 'mobile_phone', 'parent_id'],
        { limit: pageSize, offset: (page - 1) * pageSize, order: 'name asc' }
      ),
      searchRead('hr.department', [], ['id', 'name'], { limit: 100, order: 'name asc' }),
    ]);

    return NextResponse.json({
      employees,
      departments,
      total,
      page,
      pageSize,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data karyawan' },
      { status: 500 }
    );
  }
}
