import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect, admin } from '../middleware/auth.js';
import { generateSlug } from '../lib/slug.js';

const app = new Hono();

// GET /api/pages
app.get('/', async (c) => {
  try {
    const db = c.get('db');
    const pages = await db.collection('pages')
      .find({ isActive: true })
      .project({ title: 1, slug: 1, excerpt: 1, pageType: 1, showInMenu: 1, menuOrder: 1 })
      .sort({ menuOrder: 1 })
      .toArray();

    return c.json({ success: true, pages });
  } catch (error) {
    return c.json({ success: false, message: 'Sayfalar getirilemedi' }, 500);
  }
});

// Admin routes (/api/pages/admin/...) - bunlar /:slug'dan önce tanımlanmalı
app.get('/admin/all', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const pages = await db.collection('pages').find().sort({ createdAt: -1 }).toArray();
    return c.json({ success: true, pages });
  } catch (error) {
    return c.json({ success: false, message: 'Sayfalar getirilemedi' }, 500);
  }
});

app.get('/admin/:id', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const page = await db.collection('pages').findOne({ _id: new ObjectId(c.req.param('id')) });
    if (!page) {
      return c.json({ success: false, message: 'Sayfa bulunamadı' }, 404);
    }
    return c.json({ success: true, page });
  } catch (error) {
    return c.json({ success: false, message: 'Sayfa getirilemedi' }, 500);
  }
});

app.post('/admin', protect, admin, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    const page = {
      ...body,
      slug: generateSlug(body.title),
      isActive: body.isActive !== undefined ? body.isActive : true,
      showInMenu: body.showInMenu || false,
      menuOrder: body.menuOrder || 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection('pages').insertOne(page);
    return c.json({ success: true, page }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Sayfa oluşturulamadı', error: error.message }, 500);
  }
});

app.put('/admin/:id', protect, admin, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    if (body.title) body.slug = generateSlug(body.title);
    body.updatedAt = new Date();

    const page = await db.collection('pages').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: body },
      { returnDocument: 'after' }
    );

    if (!page) {
      return c.json({ success: false, message: 'Sayfa bulunamadı' }, 404);
    }

    return c.json({ success: true, page });
  } catch (error) {
    return c.json({ success: false, message: 'Sayfa güncellenemedi' }, 500);
  }
});

app.delete('/admin/:id', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const page = await db.collection('pages').findOneAndDelete({
      _id: new ObjectId(c.req.param('id'))
    });

    if (!page) {
      return c.json({ success: false, message: 'Sayfa bulunamadı' }, 404);
    }

    return c.json({ success: true, message: 'Sayfa silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Sayfa silinemedi' }, 500);
  }
});

// GET /api/pages/:slug - public sayfa
app.get('/:slug', async (c) => {
  try {
    const db = c.get('db');
    const page = await db.collection('pages').findOne({
      slug: c.req.param('slug'),
      isActive: true
    });

    if (!page) {
      return c.json({ success: false, message: 'Sayfa bulunamadı' }, 404);
    }

    return c.json({ success: true, page });
  } catch (error) {
    return c.json({ success: false, message: 'Sayfa getirilemedi' }, 500);
  }
});

export default app;
