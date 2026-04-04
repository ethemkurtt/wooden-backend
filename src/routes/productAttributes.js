import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect, admin } from '../middleware/auth.js';
import { generateSlug } from '../lib/slug.js';

const app = new Hono();

// GET /api/product-attributes
app.get('/', async (c) => {
  try {
    const db = c.get('db');
    const attributes = await db.collection('productattributes')
      .find({ isActive: true })
      .sort({ order: 1, name: 1 })
      .toArray();

    return c.json({ success: true, attributes });
  } catch (error) {
    return c.json({ success: false, message: 'Özellikler getirilemedi', error: error.message }, 500);
  }
});

// GET /api/product-attributes/admin
app.get('/admin', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const attributes = await db.collection('productattributes')
      .find()
      .sort({ order: 1, name: 1 })
      .toArray();

    return c.json({ success: true, attributes });
  } catch (error) {
    return c.json({ success: false, message: 'Özellikler getirilemedi', error: error.message }, 500);
  }
});

// GET /api/product-attributes/:id
app.get('/:id', async (c) => {
  try {
    const db = c.get('db');
    const attribute = await db.collection('productattributes').findOne({ _id: new ObjectId(c.req.param('id')) });

    if (!attribute) {
      return c.json({ success: false, message: 'Özellik bulunamadı' }, 404);
    }

    return c.json({ success: true, attribute });
  } catch (error) {
    return c.json({ success: false, message: 'Özellik getirilemedi', error: error.message }, 500);
  }
});

// POST /api/product-attributes
app.post('/', protect, admin, async (c) => {
  try {
    const { name, description, icon, color, type, order } = await c.req.json();
    const db = c.get('db');

    const attribute = {
      name,
      slug: generateSlug(name),
      description: description || '',
      icon: icon || 'IconCheck',
      color: color || '#8B4513',
      type: type || 'badge',
      order: order || 0,
      isActive: true,
      createdAt: new Date()
    };

    await db.collection('productattributes').insertOne(attribute);
    return c.json({ success: true, attribute }, 201);
  } catch (error) {
    if (error.code === 11000) {
      return c.json({ success: false, message: 'Bu isimde bir özellik zaten mevcut' }, 400);
    }
    return c.json({ success: false, message: 'Özellik oluşturulamadı', error: error.message }, 500);
  }
});

// PUT /api/product-attributes/:id
app.put('/:id', protect, admin, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    const updateData = {};
    if (body.name !== undefined) {
      updateData.name = body.name;
      updateData.slug = generateSlug(body.name);
    }
    if (body.description !== undefined) updateData.description = body.description;
    if (body.icon !== undefined) updateData.icon = body.icon;
    if (body.color !== undefined) updateData.color = body.color;
    if (body.type !== undefined) updateData.type = body.type;
    if (body.order !== undefined) updateData.order = body.order;
    if (body.isActive !== undefined) updateData.isActive = body.isActive;

    const attribute = await db.collection('productattributes').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: updateData },
      { returnDocument: 'after' }
    );

    if (!attribute) {
      return c.json({ success: false, message: 'Özellik bulunamadı' }, 404);
    }

    return c.json({ success: true, attribute });
  } catch (error) {
    return c.json({ success: false, message: 'Özellik güncellenemedi', error: error.message }, 500);
  }
});

// DELETE /api/product-attributes/:id
app.delete('/:id', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const attribute = await db.collection('productattributes').findOneAndDelete({
      _id: new ObjectId(c.req.param('id'))
    });

    if (!attribute) {
      return c.json({ success: false, message: 'Özellik bulunamadı' }, 404);
    }

    return c.json({ success: true, message: 'Özellik silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Özellik silinemedi', error: error.message }, 500);
  }
});

export default app;
