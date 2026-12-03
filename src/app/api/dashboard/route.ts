import { NextResponse } from 'next/server';
import {
  getCurrentUserContext,
  m2oId,
  readGroup,
  searchCount,
  searchRead,
} from '@/lib/odoo';

export async function GET() {
  try {
    const user = await getCurrentUserContext();
    const employeeId = user ? m2oId(user.employee_id) : null;

    const todayStr = new Date().toISOString().slice(0, 10);

    const [
      employeeCount,
      moActiveCount,
      moGroup,
      taskOpenCount,
      bookingTodayCount,
      myLastAttendance,
      upcomingEvents,
      recentMessages,
    ] = await Promise.all([
      searchCount('hr.employee', []),
      searchCount('mrp.production', [['state', 'in', ['confirmed', 'progress', 'to_close']]]),
      readGroup<{ state: string; __count: number }>(
        'mrp.production',
        [],
        ['state'],
        ['state']
      ),
      searchCount('project.task', [['active', '=', true]]),
      searchCount('room.booking', [
        ['state', '=', 'confirmed'],
        ['start_datetime', '>=', `${todayStr} 00:00:00`],
        ['start_datetime', '<=', `${todayStr} 23:59:59`],
      ]).catch(() => 0),
      employeeId
        ? searchRead(
            'hr.attendance',
            [['employee_id', '=', employeeId]],
            ['id', 'check_in', 'check_out', 'worked_hours'],
            { limit: 1, order: 'check_in desc' }
          )
        : Promise.resolve([]),
      searchRead(
        'calendar.event',
        [['start', '>=', `${todayStr} 00:00:00`]],
        ['id', 'name', 'start', 'stop', 'location'],
        { limit: 5, order: 'start asc' }
      ).catch(() => []),
      searchRead(
        'mail.message',
        [['message_type', 'in', ['comment', 'email']], ['body', '!=', false]],
        ['id', 'author_id', 'body', 'date', 'model', 'res_id', 'record_name'],
        { limit: 6, order: 'date desc' }
      ).catch(() => []),
    ]);

    return NextResponse.json({
      user,
      stats: {
        employeeCount,
        moActiveCount,
        taskOpenCount,
        bookingTodayCount,
      },
      moByState: moGroup.map((g) => ({
        state: g.state || 'unknown',
        count: g.__count ?? 0,
      })),
      myLastAttendance: myLastAttendance[0] ?? null,
      upcomingEvents,
      recentMessages,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat dashboard' },
      { status: 500 }
    );
  }
}
