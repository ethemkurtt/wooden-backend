import { Hono } from 'hono';
import { protect, admin } from '../middleware/auth.js';

const app = new Hono();

// GET /api/site-content
app.get('/', async (c) => {
  try {
    const db = c.get('db');
    const contents = await db.collection('sitecontents').find().toArray();

    const contentMap = {};
    contents.forEach(co => {
      contentMap[co.key] = co.value;
    });

    return c.json({ success: true, contents: contentMap });
  } catch (error) {
    return c.json({ success: false, message: 'İçerikler getirilemedi' }, 500);
  }
});

// Admin routes - /:key'den önce tanımlanmalı
app.get('/admin/all', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const contents = await db.collection('sitecontents')
      .find()
      .sort({ group: 1, title: 1 })
      .toArray();

    return c.json({ success: true, contents });
  } catch (error) {
    return c.json({ success: false, message: 'İçerikler getirilemedi' }, 500);
  }
});

app.post('/admin', protect, admin, async (c) => {
  try {
    const { key, title, value, type, group, description } = await c.req.json();
    const db = c.get('db');

    const content = await db.collection('sitecontents').findOneAndUpdate(
      { key },
      { $set: { key, title, value, type, group, description, updatedAt: new Date() } },
      { upsert: true, returnDocument: 'after' }
    );

    return c.json({ success: true, content });
  } catch (error) {
    return c.json({ success: false, message: 'İçerik kaydedilemedi', error: error.message }, 500);
  }
});

app.put('/admin/bulk', protect, admin, async (c) => {
  try {
    const { contents } = await c.req.json();
    const db = c.get('db');

    const operations = contents.map(co => ({
      updateOne: {
        filter: { key: co.key },
        update: { $set: { value: co.value, updatedAt: new Date() } }
      }
    }));

    await db.collection('sitecontents').bulkWrite(operations);
    return c.json({ success: true, message: 'İçerikler güncellendi' });
  } catch (error) {
    return c.json({ success: false, message: 'İçerikler güncellenemedi' }, 500);
  }
});

app.delete('/admin/:key', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    await db.collection('sitecontents').findOneAndDelete({ key: c.req.param('key') });
    return c.json({ success: true, message: 'İçerik silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'İçerik silinemedi' }, 500);
  }
});

// GET /api/site-content/group/:group
app.get('/group/:group', async (c) => {
  try {
    const db = c.get('db');
    const contents = await db.collection('sitecontents')
      .find({ group: c.req.param('group') })
      .toArray();

    const contentMap = {};
    contents.forEach(co => {
      contentMap[co.key] = co.value;
    });

    return c.json({ success: true, contents: contentMap });
  } catch (error) {
    return c.json({ success: false, message: 'İçerikler getirilemedi' }, 500);
  }
});

// GET /api/site-content/:key
app.get('/:key', async (c) => {
  try {
    const db = c.get('db');
    const content = await db.collection('sitecontents').findOne({ key: c.req.param('key') });

    if (!content) {
      return c.json({ success: false, message: 'İçerik bulunamadı' }, 404);
    }

    return c.json({ success: true, content });
  } catch (error) {
    return c.json({ success: false, message: 'İçerik getirilemedi' }, 500);
  }
});

export default app;
