import { NextResponse } from 'next/server';
import { searchRead } from '@/lib/odoo';

export async function GET() {
  try {
    const apps = await searchRead(
      'third.app',
      [['active', '=', true]],
      ['id', 'name', 'description', 'link_local', 'link_external', 'sequence'],
      { limit: 50, order: 'sequence asc, name asc' }
    );
    return NextResponse.json({ apps });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat Third App' },
      { status: 500 }
    );
  }
}
