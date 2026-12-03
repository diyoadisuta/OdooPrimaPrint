import { NextRequest, NextResponse } from 'next/server';
import { searchCount, searchRead } from '@/lib/odoo';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(50, Math.max(5, Number(sp.get('pageSize') || 20)));
    const state = sp.get('state') || 'all';
    const search = (sp.get('search') || '').trim();
    const tab = sp.get('tab') || 'mo';

    if (tab === 'wo') {
      const domain: unknown[] = [];
      if (state !== 'all') domain.push(['state', '=', state]);
      if (search) domain.push('|', ['name', 'ilike', search], ['production_id.name', 'ilike', search]);

      const [total, workorders] = await Promise.all([
        searchCount('mrp.workorder', domain),
        searchRead(
          'mrp.workorder',
          domain,
          ['id', 'name', 'production_id', 'workcenter_id', 'product_id', 'state', 'duration_expected', 'duration'],
          { limit: pageSize, offset: (page - 1) * pageSize, order: 'id desc' }
        ),
      ]);
      return NextResponse.json({ tab: 'wo', records: workorders, total, page, pageSize });
    }

    const domain: unknown[] = [];
    if (state !== 'all') domain.push(['state', '=', state]);
    if (search) domain.push('|', ['name', 'ilike', search], ['product_id.name', 'ilike', search]);

    const [total, productions] = await Promise.all([
      searchCount('mrp.production', domain),
      searchRead(
        'mrp.production',
        domain,
        ['id', 'name', 'product_id', 'product_qty', 'qty_producing', 'product_uom_id', 'date_planned_start', 'state', 'origin'],
        { limit: pageSize, offset: (page - 1) * pageSize, order: 'id desc' }
      ),
    ]);

    return NextResponse.json({ tab: 'mo', records: productions, total, page, pageSize });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data manufacturing' },
      { status: 500 }
    );
  }
}
