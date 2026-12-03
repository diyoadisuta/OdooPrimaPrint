import { NextRequest, NextResponse } from 'next/server';
import { searchCount, searchRead } from '@/lib/odoo';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(50, Math.max(5, Number(sp.get('pageSize') || 24)));
    const search = (sp.get('search') || '').trim();
    const filter = sp.get('filter') || 'all';

    const domain: unknown[] = [];
    if (filter === 'customer') domain.push(['customer_rank', '>', 0]);
    if (filter === 'supplier') domain.push(['supplier_rank', '>', 0]);
    if (filter === 'company') domain.push(['is_company', '=', true]);
    if (search) {
      domain.push('|', '|', ['name', 'ilike', search], ['email', 'ilike', search], ['phone', 'ilike', search]);
    }

    const [total, records] = await Promise.all([
      searchCount('res.partner', domain),
      searchRead(
        'res.partner',
        domain,
        ['id', 'name', 'email', 'phone', 'mobile', 'city', 'is_company', 'customer_rank', 'supplier_rank'],
        { limit: pageSize, offset: (page - 1) * pageSize, order: 'name asc' }
      ),
    ]);

    return NextResponse.json({ records, total, page, pageSize });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat contacts' },
      { status: 500 }
    );
  }
}
