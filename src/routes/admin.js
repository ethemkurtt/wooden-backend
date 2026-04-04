import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect, admin } from '../middleware/auth.js';
import { generateSlug } from '../lib/slug.js';

const app = new Hono();

// Tüm admin rotaları korumalı
app.use('*', protect, admin);

// ==================== DASHBOARD ====================

app.get('/dashboard', async (c) => {
  try {
    const db = c.get('db');

    const [totalProducts, totalOrders, totalUsers, totalCategories] = await Promise.all([
      db.collection('products').countDocuments(),
      db.collection('orders').countDocuments(),
      db.collection('users').countDocuments({ role: 'user' }),
      db.collection('categories').countDocuments()
    ]);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentOrders = await db.collection('orders')
      .find({ createdAt: { $gte: thirtyDaysAgo } })
      .toArray();

    const totalRevenue = recentOrders.reduce((acc, order) => {
      if (order.status !== 'cancelled') return acc + order.totalPrice;
      return acc;
    }, 0);

    const [pendingOrders, processingOrders, shippedOrders] = await Promise.all([
      db.collection('orders').countDocuments({ status: 'pending' }),
      db.collection('orders').countDocuments({ status: 'processing' }),
      db.collection('orders').countDocuments({ status: 'shipped' })
    ]);

    // Son 5 sipariş (user populate ile)
    const latestOrdersPipeline = [
      { $sort: { createdAt: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, email: 1 } }],
          as: '_user'
        }
      },
      { $addFields: { user: { $arrayElemAt: ['$_user', 0] } } },
      { $project: { _user: 0 } }
    ];

    const latestOrders = await db.collection('orders').aggregate(latestOrdersPipeline).toArray();

    const lowStockProducts = await db.collection('products')
      .find({ stock: { $lte: 5 } })
      .project({ name: 1, stock: 1, images: 1 })
      .limit(5)
      .toArray();

    return c.json({
      success: true,
      stats: {
        totalProducts,
        totalOrders,
        totalUsers,
        totalCategories,
        totalRevenue,
        pendingOrders,
        processingOrders,
        shippedOrders
      },
      latestOrders,
      lowStockProducts
    });
  } catch (error) {
    return c.json({ success: false, message: 'Dashboard verileri alınamadı' }, 500);
  }
});

// ==================== PRODUCTS ====================

app.get('/products', async (c) => {
  try {
    const db = c.get('db');
    const page = parseInt(c.req.query('page')) || 1;
    const limit = parseInt(c.req.query('limit')) || 20;
    const skip = (page - 1) * limit;

    let query = {};

    if (c.req.query('search')) {
      query.$or = [
        { name: { $regex: c.req.query('search'), $options: 'i' } },
        { sku: { $regex: c.req.query('search'), $options: 'i' } }
      ];
    }

    if (c.req.query('category')) {
      query.category = new ObjectId(c.req.query('category'));
    }

    const total = await db.collection('products').countDocuments(query);

    const pipeline = [
      { $match: query },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1 } }],
          as: '_category'
        }
      },
      { $addFields: { category: { $arrayElemAt: ['$_category', 0] } } },
      { $project: { _category: 0 } }
    ];

    const products = await db.collection('products').aggregate(pipeline).toArray();

    return c.json({ success: true, products, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    return c.json({ success: false, message: 'Ürünler getirilemedi' }, 500);
  }
});

app.post('/products', async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    const product = {
      ...body,
      slug: generateSlug(body.name),
      category: body.category ? new ObjectId(body.category) : null,
      productAttributes: (body.productAttributes || []).map(id => new ObjectId(id)),
      reviews: [],
      rating: 0,
      numReviews: 0,
      views: 0,
      stock: body.stock || 0,
      isActive: body.isActive !== undefined ? body.isActive : true,
      featured: body.featured || false,
      isNew: body.isNew !== undefined ? body.isNew : true,
      createdAt: new Date()
    };

    await db.collection('products').insertOne(product);
    return c.json({ success: true, product }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Ürün oluşturulamadı', error: error.message }, 500);
  }
});

app.get('/products/:id', async (c) => {
  try {
    const db = c.get('db');
    const pipeline = [
      { $match: { _id: new ObjectId(c.req.param('id')) } },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1 } }],
          as: '_category'
        }
      },
      {
        $lookup: {
          from: 'productattributes',
          localField: 'productAttributes',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, description: 1, icon: 1, color: 1, type: 1 } }],
          as: 'productAttributes'
        }
      },
      { $addFields: { category: { $arrayElemAt: ['$_category', 0] } } },
      { $project: { _category: 0 } }
    ];

    const results = await db.collection('products').aggregate(pipeline).toArray();
    if (!results[0]) {
      return c.json({ success: false, message: 'Ürün bulunamadı' }, 404);
    }

    return c.json(results[0]);
  } catch (error) {
    return c.json({ success: false, message: 'Ürün getirilemedi' }, 500);
  }
});

app.put('/products/:id', async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    // Slug güncelle
    if (body.name) body.slug = generateSlug(body.name);
    if (body.category) body.category = new ObjectId(body.category);
    if (body.productAttributes) body.productAttributes = body.productAttributes.map(id => new ObjectId(id));

    const product = await db.collection('products').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: body },
      { returnDocument: 'after' }
    );

    if (!product) {
      return c.json({ success: false, message: 'Ürün bulunamadı' }, 404);
    }

    return c.json({ success: true, product });
  } catch (error) {
    return c.json({ success: false, message: 'Ürün güncellenemedi' }, 500);
  }
});

app.delete('/products/:id', async (c) => {
  try {
    const db = c.get('db');
    const product = await db.collection('products').findOneAndDelete({
      _id: new ObjectId(c.req.param('id'))
    });

    if (!product) {
      return c.json({ success: false, message: 'Ürün bulunamadı' }, 404);
    }

    return c.json({ success: true, message: 'Ürün silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Ürün silinemedi' }, 500);
  }
});

// ==================== CATEGORIES ====================

app.get('/categories', async (c) => {
  try {
    const db = c.get('db');

    const pipeline = [
      { $sort: { order: 1, name: 1 } },
      {
        $lookup: {
          from: 'categories',
          localField: 'parent',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1 } }],
          as: '_parent'
        }
      },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: 'category',
          as: '_products'
        }
      },
      {
        $addFields: {
          parent: { $arrayElemAt: ['$_parent', 0] },
          productCount: { $size: '$_products' }
        }
      },
      { $project: { _parent: 0, _products: 0 } }
    ];

    const categories = await db.collection('categories').aggregate(pipeline).toArray();
    return c.json(categories);
  } catch (error) {
    return c.json({ success: false, message: 'Kategoriler getirilemedi' }, 500);
  }
});

app.post('/categories', async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    const category = {
      ...body,
      slug: generateSlug(body.name),
      parent: body.parent ? new ObjectId(body.parent) : null,
      isActive: body.isActive !== undefined ? body.isActive : true,
      order: body.order || 0,
      showInMenu: body.showInMenu || false,
      showInHomepage: body.showInHomepage || false,
      createdAt: new Date()
    };

    await db.collection('categories').insertOne(category);
    return c.json({ success: true, category }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Kategori oluşturulamadı', error: error.message }, 500);
  }
});

app.put('/categories/:id', async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    if (body.name) body.slug = generateSlug(body.name);
    if (body.parent) body.parent = new ObjectId(body.parent);

    const category = await db.collection('categories').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: body },
      { returnDocument: 'after' }
    );

    if (!category) {
      return c.json({ success: false, message: 'Kategori bulunamadı' }, 404);
    }

    return c.json({ success: true, category });
  } catch (error) {
    return c.json({ success: false, message: 'Kategori güncellenemedi' }, 500);
  }
});

app.delete('/categories/:id', async (c) => {
  try {
    const db = c.get('db');
    const categoryId = new ObjectId(c.req.param('id'));

    const productsCount = await db.collection('products').countDocuments({ category: categoryId });
    if (productsCount > 0) {
      return c.json({
        success: false,
        message: `Bu kategoride ${productsCount} ürün var. Önce ürünleri başka kategoriye taşıyın.`
      }, 400);
    }

    const category = await db.collection('categories').findOneAndDelete({ _id: categoryId });
    if (!category) {
      return c.json({ success: false, message: 'Kategori bulunamadı' }, 404);
    }

    return c.json({ success: true, message: 'Kategori silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Kategori silinemedi' }, 500);
  }
});

// ==================== ORDERS ====================

app.get('/orders', async (c) => {
  try {
    const db = c.get('db');
    const page = parseInt(c.req.query('page')) || 1;
    const limit = parseInt(c.req.query('limit')) || 20;
    const skip = (page - 1) * limit;

    let query = {};
    if (c.req.query('status')) query.status = c.req.query('status');
    if (c.req.query('orderNumber')) {
      query.orderNumber = { $regex: c.req.query('orderNumber'), $options: 'i' };
    }

    const total = await db.collection('orders').countDocuments(query);

    const pipeline = [
      { $match: query },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, email: 1 } }],
          as: '_user'
        }
      },
      { $addFields: { user: { $arrayElemAt: ['$_user', 0] } } },
      { $project: { _user: 0 } }
    ];

    const orders = await db.collection('orders').aggregate(pipeline).toArray();

    return c.json({ success: true, orders, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    return c.json({ success: false, message: 'Siparişler getirilemedi' }, 500);
  }
});

app.put('/orders/:id/status', async (c) => {
  try {
    const { status } = await c.req.json();
    const db = c.get('db');

    const updateData = { status };
    if (status === 'delivered') {
      updateData.isDelivered = true;
      updateData.deliveredAt = new Date();
    }

    const order = await db.collection('orders').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: updateData },
      { returnDocument: 'after' }
    );

    if (!order) {
      return c.json({ success: false, message: 'Sipariş bulunamadı' }, 404);
    }

    return c.json({ success: true, order });
  } catch (error) {
    return c.json({ success: false, message: 'Sipariş durumu güncellenemedi' }, 500);
  }
});

// ==================== USERS ====================

app.get('/users', async (c) => {
  try {
    const db = c.get('db');
    const page = parseInt(c.req.query('page')) || 1;
    const limit = parseInt(c.req.query('limit')) || 20;
    const skip = (page - 1) * limit;

    const total = await db.collection('users').countDocuments();
    const users = await db.collection('users')
      .find()
      .project({ password: 0 })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return c.json({ success: true, users, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    return c.json({ success: false, message: 'Kullanıcılar getirilemedi' }, 500);
  }
});

// ==================== BANNERS ====================

app.get('/banners', async (c) => {
  try {
    const db = c.get('db');
    const banners = await db.collection('banners')
      .find()
      .sort({ order: 1, createdAt: -1 })
      .toArray();

    return c.json(banners);
  } catch (error) {
    return c.json({ success: false, message: 'Bannerlar getirilemedi' }, 500);
  }
});

app.post('/banners', async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    const banner = {
      ...body,
      order: body.order || 0,
      isActive: body.isActive !== undefined ? body.isActive : true,
      position: body.position || 'hero',
      buttonText: body.buttonText || 'Keşfet',
      createdAt: new Date()
    };

    await db.collection('banners').insertOne(banner);
    return c.json({ success: true, banner }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Banner oluşturulamadı' }, 500);
  }
});

app.put('/banners/:id', async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    const banner = await db.collection('banners').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: body },
      { returnDocument: 'after' }
    );

    if (!banner) {
      return c.json({ success: false, message: 'Banner bulunamadı' }, 404);
    }

    return c.json({ success: true, banner });
  } catch (error) {
    return c.json({ success: false, message: 'Banner güncellenemedi' }, 500);
  }
});

app.delete('/banners/:id', async (c) => {
  try {
    const db = c.get('db');
    const banner = await db.collection('banners').findOneAndDelete({
      _id: new ObjectId(c.req.param('id'))
    });

    if (!banner) {
      return c.json({ success: false, message: 'Banner bulunamadı' }, 404);
    }

    return c.json({ success: true, message: 'Banner silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Banner silinemedi' }, 500);
  }
});

export default app;
