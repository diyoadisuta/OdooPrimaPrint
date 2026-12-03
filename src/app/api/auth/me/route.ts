import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Belum login.' }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      uid: session.uid,
      login: session.login,
      name: session.name,
      email: session.email,
      employeeId: session.employeeId,
      partnerId: session.partnerId,
      companyId: session.companyId,
    },
  });
}
