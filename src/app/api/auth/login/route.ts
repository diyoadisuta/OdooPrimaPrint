import { NextRequest, NextResponse } from 'next/server';
import { authenticateOdoo, OdooUnauthorizedError } from '@/lib/odoo';
import { setSessionCookie } from '@/lib/session';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = (body.username || '').trim();
    const password = body.password || '';

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username/email dan password Odoo wajib diisi.' },
        { status: 400 }
      );
    }

    const sessionData = await authenticateOdoo(username, password);
    await setSessionCookie(sessionData);

    return NextResponse.json({
      ok: true,
      user: {
        uid: sessionData.uid,
        login: sessionData.login,
        name: sessionData.name,
        email: sessionData.email,
        employeeId: sessionData.employeeId,
        partnerId: sessionData.partnerId,
        companyId: sessionData.companyId,
      },
    });
  } catch (err) {
    const status = err instanceof OdooUnauthorizedError ? 401 : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal login ke Odoo.' },
      { status }
    );
  }
}
