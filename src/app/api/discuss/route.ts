import { NextRequest, NextResponse } from 'next/server';
import { executeKw, searchRead } from '@/lib/odoo';

export async function GET(req: NextRequest) {
  try {
    const channelId = req.nextUrl.searchParams.get('channel_id');

    const channels = await searchRead<{ id: number; name: string; channel_type: string; description: string | false }>(
      'mail.channel',
      [],
      ['id', 'name', 'channel_type', 'description'],
      { limit: 50, order: 'name asc' }
    );

    const activeChannelId = channelId ? Number(channelId) : channels[0]?.id;
    let messages: Record<string, unknown>[] = [];
    if (activeChannelId) {
      messages = await searchRead(
        'mail.message',
        [
          ['model', '=', 'mail.channel'],
          ['res_id', '=', activeChannelId],
          ['body', '!=', false],
        ],
        ['id', 'author_id', 'body', 'date', 'message_type'],
        { limit: 40, order: 'id desc' }
      );
    }

    return NextResponse.json({
      channels,
      activeChannelId: activeChannelId ?? null,
      messages: messages.reverse(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat Discuss' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { channel_id: number; message: string };
    if (!body.channel_id || !body.message?.trim()) {
      return NextResponse.json({ error: 'Channel dan pesan wajib diisi.' }, { status: 400 });
    }

    const msgId = await executeKw<number>(
      'mail.channel',
      'message_post',
      [[Number(body.channel_id)]],
      {
        body: body.message.trim(),
        message_type: 'comment',
        subtype_xmlid: 'mail.mt_comment',
      }
    );

    return NextResponse.json({ ok: true, id: msgId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengirim pesan' },
      { status: 500 }
    );
  }
}
