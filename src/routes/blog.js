import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect, admin } from '../middleware/auth.js';
import { generateSlug } from '../lib/slug.js';

const app = new Hono();

// GET /api/blog
app.get('/', async (c) => {
  try {
    const db = c.get('db');
    const page = parseInt(c.req.query('page')) || 1;
    const limit = parseInt(c.req.query('limit')) || 10;
    const skip = (page - 1) * limit;
    const category = c.req.query('category');

    let query = { status: 'published', isActive: true };
    if (category) query.category = category;

    const total = await db.collection('blogposts').countDocuments(query);
    const posts = await db.collection('blogposts')
      .find(query)
      .project({ title: 1, slug: 1, excerpt: 1, featuredImage: 1, category: 1, authorName: 1, publishedAt: 1, views: 1, isFeatured: 1 })
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return c.json({ success: true, posts, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    return c.json({ success: false, message: 'Blog yazıları getirilemedi' }, 500);
  }
});

// GET /api/blog/featured
app.get('/featured', async (c) => {
  try {
    const db = c.get('db');
    const posts = await db.collection('blogposts')
      .find({ status: 'published', isActive: true, isFeatured: true })
      .project({ title: 1, slug: 1, excerpt: 1, featuredImage: 1, category: 1, authorName: 1, publishedAt: 1 })
      .sort({ publishedAt: -1 })
      .limit(5)
      .toArray();

    return c.json({ success: true, posts });
  } catch (error) {
    return c.json({ success: false, message: 'Blog yazıları getirilemedi' }, 500);
  }
});

// Admin routes - /:slug'dan önce tanımlanmalı
app.get('/admin/all', protect, admin, async (c) => {
  try {
    const db = c.get('db');

    const pipeline = [
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1 } }],
          as: '_author'
        }
      },
      { $addFields: { author: { $arrayElemAt: ['$_author', 0] } } },
      { $project: { _author: 0 } }
    ];

    const posts = await db.collection('blogposts').aggregate(pipeline).toArray();
    return c.json({ success: true, posts });
  } catch (error) {
    return c.json({ success: false, message: 'Blog yazıları getirilemedi' }, 500);
  }
});

app.get('/admin/:id', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const post = await db.collection('blogposts').findOne({ _id: new ObjectId(c.req.param('id')) });
    if (!post) {
      return c.json({ success: false, message: 'Yazı bulunamadı' }, 404);
    }
    return c.json({ success: true, post });
  } catch (error) {
    return c.json({ success: false, message: 'Yazı getirilemedi' }, 500);
  }
});

app.post('/admin', protect, admin, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');
    const user = c.get('user');

    const post = {
      ...body,
      slug: generateSlug(body.title),
      author: user._id,
      authorName: user.name,
      views: 0,
      status: body.status || 'draft',
      isActive: body.isActive !== undefined ? body.isActive : true,
      isFeatured: body.isFeatured || false,
      publishedAt: body.status === 'published' ? new Date() : null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection('blogposts').insertOne(post);
    return c.json({ success: true, post }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Yazı oluşturulamadı', error: error.message }, 500);
  }
});

app.put('/admin/:id', protect, admin, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    if (body.title) body.slug = generateSlug(body.title);
    body.updatedAt = new Date();

    // Yayınlanıyorsa ve daha önce yayınlanmamışsa tarih ata
    if (body.status === 'published') {
      const existing = await db.collection('blogposts').findOne({ _id: new ObjectId(c.req.param('id')) });
      if (existing && !existing.publishedAt) {
        body.publishedAt = new Date();
      }
    }

    const post = await db.collection('blogposts').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: body },
      { returnDocument: 'after' }
    );

    if (!post) {
      return c.json({ success: false, message: 'Yazı bulunamadı' }, 404);
    }

    return c.json({ success: true, post });
  } catch (error) {
    return c.json({ success: false, message: 'Yazı güncellenemedi' }, 500);
  }
});

app.delete('/admin/:id', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const post = await db.collection('blogposts').findOneAndDelete({
      _id: new ObjectId(c.req.param('id'))
    });

    if (!post) {
      return c.json({ success: false, message: 'Yazı bulunamadı' }, 404);
    }

    return c.json({ success: true, message: 'Yazı silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Yazı silinemedi' }, 500);
  }
});

// GET /api/blog/:slug - public blog yazısı
app.get('/:slug', async (c) => {
  try {
    const db = c.get('db');
    const slug = c.req.param('slug');

    const post = await db.collection('blogposts').findOne({
      slug,
      status: 'published',
      isActive: true
    });

    if (!post) {
      return c.json({ success: false, message: 'Yazı bulunamadı' }, 404);
    }

    // Görüntülenme artır
    await db.collection('blogposts').updateOne(
      { _id: post._id },
      { $inc: { views: 1 } }
    );

    // İlgili yazılar
    const relatedPosts = await db.collection('blogposts')
      .find({
        _id: { $ne: post._id },
        category: post.category,
        status: 'published',
        isActive: true
      })
      .project({ title: 1, slug: 1, excerpt: 1, featuredImage: 1, publishedAt: 1 })
      .limit(3)
      .toArray();

    return c.json({ success: true, post, relatedPosts });
  } catch (error) {
    return c.json({ success: false, message: 'Yazı getirilemedi' }, 500);
  }
});

export default app;
