import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { createSessionToken } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role;

    if (!name || name.length > 100 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || email.length > 254 || password.length < 10 || password.length > 128) {
      return NextResponse.json({ error: 'Enter a valid name and email. Password must be 10–128 characters.' }, { status: 400 });
    }

    const db = await getDb();

    // Check if user exists
    const existing = db.exec('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0 && existing[0].values.length > 0) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const wantsPartner = role === 'partner';
    const inviteCode = request.headers.get('x-partner-invite-code') || body.partnerInviteCode;
    if (wantsPartner && (!process.env.PARTNER_SIGNUP_CODE || inviteCode !== process.env.PARTNER_SIGNUP_CODE)) {
      return NextResponse.json({ error: 'Partner registration requires a valid invitation code.' }, { status: 403 });
    }
    const userRole = wantsPartner ? 'partner' : 'customer';

    db.run(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, phone || '', password_hash, userRole]
    );
    saveDb();

    // Get the inserted user
    const result = db.exec('SELECT id, name, email, phone, role FROM users WHERE email = ?', [email]);
    const row = result[0].values[0];
    const user = { id: row[0], name: row[1], email: row[2], phone: row[3], role: row[4] };

    const response = NextResponse.json({ user }, { status: 201 });
    response.cookies.set('session', createSessionToken(user.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 8,
      path: '/',
    });

    return response;
  } catch (error: unknown) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
