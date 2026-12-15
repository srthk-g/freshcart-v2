import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { verifySessionToken } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    const userId = verifySessionToken(request.cookies.get('session')?.value);
    if (!userId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const db = await getDb();
    const result = db.exec(
      'SELECT id, total_price, status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    if (result.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const orders = result[0].values.map((row: (string | number | null | Uint8Array)[]) => ({
      id: row[0],
      total_price: row[1],
      status: row[2],
      created_at: row[3],
    }));

    return NextResponse.json({ orders });
  } catch (error: unknown) {
    console.error('Orders error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = verifySessionToken(request.cookies.get('session')?.value);
    if (!userId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const { items, deliveryAddress, deliveryNote, deliveryLatitude, deliveryLongitude } = body;
    if ((deliveryAddress !== undefined && (typeof deliveryAddress !== 'string' || deliveryAddress.length > 500)) || (deliveryNote !== undefined && (typeof deliveryNote !== 'string' || deliveryNote.length > 500))) {
      return NextResponse.json({ error: 'Delivery address or note is too long.' }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return NextResponse.json({ error: 'No items in order' }, { status: 400 });
    }

    const orderLatitude = typeof deliveryLatitude === 'number' && Number.isFinite(deliveryLatitude) && deliveryLatitude >= -90 && deliveryLatitude <= 90 ? deliveryLatitude : 19.0760;
    const orderLongitude = typeof deliveryLongitude === 'number' && Number.isFinite(deliveryLongitude) && deliveryLongitude >= -180 && deliveryLongitude <= 180 ? deliveryLongitude : 72.8777;

    const db = await getDb();

    // Validate cart and calculate prices from the database, never from client input.
    const verifiedItems: { id: number; name: string; price: number; quantity: number }[] = [];
    for (const item of items) {
      const productId = Number(item?.id);
      const quantity = Number(item?.quantity);
      if (!Number.isSafeInteger(productId) || productId <= 0 || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 99) {
        return NextResponse.json({ error: 'Invalid cart item.' }, { status: 400 });
      }
      const productResult = db.exec('SELECT id, name, price, stock FROM products WHERE id = ?', [productId]);
      if (productResult.length === 0 || productResult[0].values.length === 0) {
        return NextResponse.json({ error: 'A product in your cart is unavailable.' }, { status: 400 });
      }
      const product = productResult[0].values[0];
      const stock = Number(product[3]);
      if (stock < quantity) {
        return NextResponse.json({ error: `${String(product[1])} is out of stock` }, { status: 400 });
      }
      verifiedItems.push({ id: Number(product[0]), name: String(product[1]), price: Number(product[2]), quantity });
    }

    const totalPrice = verifiedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
      return NextResponse.json({ error: 'Invalid order total.' }, { status: 400 });
    }

    // Create order with address, selected delivery coordinates, and note
    db.run(
      'INSERT INTO orders (user_id, total_price, status, latitude, longitude, delivery_address, delivery_note) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        userId,
        totalPrice,
        'Order Placed',
        orderLatitude,
        orderLongitude,
        deliveryAddress || '',
        deliveryNote || '',
      ]
    );

    // Get the order ID
    const orderResult = db.exec('SELECT last_insert_rowid()');
    const orderId = orderResult[0].values[0][0] as number;

    // Insert items and update stock
    for (const item of verifiedItems) {
      db.run(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, item.id, item.quantity, item.price]
      );
      db.run(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.id]
      );
    }

    saveDb();

    return NextResponse.json({ orderId, totalPrice }, { status: 201 });
  } catch (error: unknown) {
    console.error('Order creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
