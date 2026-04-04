import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect } from '../middleware/auth.js';

const app = new Hono();

// POST /api/orders
app.post('/', protect, async (c) => {
  try {
    const { items, shippingAddress, paymentMethod, note } = await c.req.json();
    const db = c.get('db');
    const user = c.get('user');

    if (!items || items.length === 0) {
      return c.json({ success: false, message: 'Sepetiniz boş' }, 400);
    }

    let itemsPrice = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await db.collection('products').findOne({ _id: new ObjectId(item.product) });
      if (!product) {
        return c.json({ success: false, message: `Ürün bulunamadı: ${item.product}` }, 404);
      }
      if (product.stock < item.quantity) {
        return c.json({ success: false, message: `${product.name} için yeterli stok yok` }, 400);
      }

      const price = product.salePrice || product.price;
      itemsPrice += price * item.quantity;

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0],
        price,
        quantity: item.quantity
      });

      // Stok düş
      await db.collection('products').updateOne(
        { _id: product._id },
        { $inc: { stock: -item.quantity } }
      );
    }

    const shippingPrice = itemsPrice >= 500 ? 0 : 29.90;
    const totalPrice = itemsPrice + shippingPrice;

    // Sipariş numarası oluştur
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const orderNumber = `WD${year}${month}${random}`;

    const order = {
      user: user._id,
      orderNumber,
      items: orderItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'cash_on_delivery',
      itemsPrice,
      shippingPrice,
      totalPrice,
      status: 'pending',
      isPaid: false,
      isDelivered: false,
      note: note || '',
      createdAt: new Date()
    };

    await db.collection('orders').insertOne(order);

    return c.json({ success: true, order }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Sipariş oluşturulamadı', error: error.message }, 500);
  }
});

// GET /api/orders
app.get('/', protect, async (c) => {
  try {
    const db = c.get('db');
    const user = c.get('user');

    const orders = await db.collection('orders')
      .find({ user: user._id })
      .sort({ createdAt: -1 })
      .toArray();

    return c.json(orders);
  } catch (error) {
    return c.json({ success: false, message: 'Siparişler getirilemedi' }, 500);
  }
});

// GET /api/orders/my-orders
app.get('/my-orders', protect, async (c) => {
  try {
    const db = c.get('db');
    const user = c.get('user');

    const orders = await db.collection('orders')
      .find({ user: user._id })
      .sort({ createdAt: -1 })
      .toArray();

    return c.json(orders);
  } catch (error) {
    return c.json({ success: false, message: 'Siparişler getirilemedi' }, 500);
  }
});

// GET /api/orders/:id
app.get('/:id', protect, async (c) => {
  try {
    const db = c.get('db');
    const user = c.get('user');

    const order = await db.collection('orders').findOne({ _id: new ObjectId(c.req.param('id')) });
    if (!order) {
      return c.json({ success: false, message: 'Sipariş bulunamadı' }, 404);
    }

    if (order.user.toString() !== user._id.toString() && user.role !== 'admin') {
      return c.json({ success: false, message: 'Bu siparişi görüntüleme yetkiniz yok' }, 403);
    }

    return c.json({ success: true, order });
  } catch (error) {
    return c.json({ success: false, message: 'Sipariş getirilemedi' }, 500);
  }
});

// PUT /api/orders/:id/cancel
app.put('/:id/cancel', protect, async (c) => {
  try {
    const db = c.get('db');
    const user = c.get('user');

    const order = await db.collection('orders').findOne({ _id: new ObjectId(c.req.param('id')) });
    if (!order) {
      return c.json({ success: false, message: 'Sipariş bulunamadı' }, 404);
    }
    if (order.user.toString() !== user._id.toString()) {
      return c.json({ success: false, message: 'Bu siparişi iptal etme yetkiniz yok' }, 403);
    }
    if (order.status !== 'pending') {
      return c.json({ success: false, message: 'Bu sipariş artık iptal edilemez' }, 400);
    }

    // Stokları geri ekle
    for (const item of order.items) {
      await db.collection('products').updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity } }
      );
    }

    await db.collection('orders').updateOne(
      { _id: order._id },
      { $set: { status: 'cancelled' } }
    );

    return c.json({ success: true, message: 'Sipariş iptal edildi', order: { ...order, status: 'cancelled' } });
  } catch (error) {
    return c.json({ success: false, message: 'Sipariş iptal edilemedi' }, 500);
  }
});

export default app;
