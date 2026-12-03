import { NextRequest, NextResponse } from 'next/server';
import { searchCount, searchRead } from '@/lib/odoo';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const tab = sp.get('tab') || 'products';
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(50, Math.max(5, Number(sp.get('pageSize') || 20)));
    const search = (sp.get('search') || '').trim();
    const state = sp.get('state') || 'all';

    if (tab === 'pickings') {
      const domain: unknown[] = [];
      if (state !== 'all') domain.push(['state', '=', state]);
      if (search) domain.push('|', ['name', 'ilike', search], ['origin', 'ilike', search]);

      const [total, pickings] = await Promise.all([
        searchCount('stock.picking', domain),
        searchRead(
          'stock.picking',
          domain,
          ['id', 'name', 'partner_id', 'picking_type_id', 'scheduled_date', 'origin', 'state'],
          { limit: pageSize, offset: (page - 1) * pageSize, order: 'id desc' }
        ),
      ]);
      return NextResponse.json({ tab: 'pickings', records: pickings, total, page, pageSize });
    }

    const domain: unknown[] = [];
    if (search) domain.push('|', ['name', 'ilike', search], ['default_code', 'ilike', search]);

    const [total, products] = await Promise.all([
      searchCount('product.template', domain),
      searchRead(
        'product.template',
        domain,
        ['id', 'name', 'default_code', 'type', 'qty_available', 'virtual_available', 'uom_id', 'categ_id'],
        { limit: pageSize, offset: (page - 1) * pageSize, order: 'name asc' }
      ),
    ]);

    return NextResponse.json({ tab: 'products', records: products, total, page, pageSize });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data inventory' },
      { status: 500 }
    );
  }
}
