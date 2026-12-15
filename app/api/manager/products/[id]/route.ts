import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { verifySessionToken } from '@/lib/session';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = verifySessionToken(request.cookies.get('session')?.value);
    if (!userId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const db = await getDb();
    
    // Verify user is manager
    const userResult = db.exec('SELECT role FROM users WHERE id = ?', [userId]);
    if (userResult.length === 0 || userResult[0].values[0][0] !== 'manager') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { price, stock } = await request.json();

    if (!Number.isFinite(Number(price)) || Number(price) < 0 || Number(price) > 1000000 || !Number.isSafeInteger(Number(stock)) || Number(stock) < 0 || Number(stock) > 1000000) {
      return NextResponse.json({ error: 'Price and stock must be valid non-negative numbers.' }, { status: 400 });
    }

    db.run(
      'UPDATE products SET price = ?, stock = ? WHERE id = ?',
      [Number(price), Number(stock), Number(params.id)]
    );
    saveDb();

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Manager product update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
