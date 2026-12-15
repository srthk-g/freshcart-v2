import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { verifySessionToken } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const { name, email, subject, message } = await request.json();

    if (typeof name !== 'string' || typeof email !== 'string' || typeof subject !== 'string' || typeof message !== 'string' || !name.trim() || !email.trim() || !subject.trim() || !message.trim() || name.length > 100 || email.length > 254 || subject.length > 150 || message.length > 5000) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const db = await getDb();
    const userId = verifySessionToken(request.cookies.get('session')?.value);

    db.run(
      'INSERT INTO support_tickets (user_id, name, email, subject, message) VALUES (?, ?, ?, ?, ?)',
      [userId, name, email, subject, message]
    );
    saveDb();

    return NextResponse.json({ success: true, message: 'Support ticket submitted successfully' }, { status: 201 });
  } catch (error: unknown) {
    console.error('Support error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
