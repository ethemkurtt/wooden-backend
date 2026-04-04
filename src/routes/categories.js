import { Hono } from 'hono';
import { ObjectId } from 'mongodb';

const app = new Hono();

// GET /api/categories
app.get('/', async (c) => {
  try {
    const db = c.get('db');

    const pipeline = [
      { $match: { isActive: true } },
      { $sort: { order: 1, name: 1 } },
      {
        $lookup: {
          from: 'categories',
          localField: 'parent',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
          as: '_parent'
        }
      },
      { $addFields: { parent: { $arrayElemAt: ['$_parent', 0] } } },
      { $project: { _parent: 0 } }
    ];

    const categories = await db.collection('categories').aggregate(pipeline).toArray();
    return c.json({ success: true, categories });
  } catch (error) {
    return c.json({ success: false, message: 'Kategoriler getirilemedi' }, 500);
  }
});

// GET /api/categories/:slug
app.get('/:slug', async (c) => {
  try {
    const db = c.get('db');
    const slug = c.req.param('slug');

    const category = await db.collection('categories').findOne({ slug, isActive: true });
    if (!category) {
      return c.json({ success: false, message: 'Kategori bulunamadı' }, 404);
    }

    const page = parseInt(c.req.query('page')) || 1;
    const limit = parseInt(c.req.query('limit')) || 12;
    const skip = (page - 1) * limit;

    let sort = {};
    switch (c.req.query('sort')) {
      case 'price_asc': sort = { price: 1 }; break;
      case 'price_desc': sort = { price: -1 }; break;
      case 'newest': sort = { createdAt: -1 }; break;
      default: sort = { createdAt: -1 };
    }

    // Alt kategoriler
    const childCategories = await db.collection('categories')
      .find({ parent: category._id, isActive: true })
      .toArray();

    let categoryIds = [category._id, ...childCategories.map(ch => ch._id)];

    const total = await db.collection('products').countDocuments({ category: { $in: categoryIds }, isActive: true });

    const pipeline = [
      { $match: { category: { $in: categoryIds }, isActive: true } },
      { $sort: sort },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
          as: '_category'
        }
      },
      { $addFields: { category: { $arrayElemAt: ['$_category', 0] } } },
      { $project: { _category: 0 } }
    ];

    const products = await db.collection('products').aggregate(pipeline).toArray();

    return c.json({
      success: true,
      category,
      childCategories,
      products,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    return c.json({ success: false, message: 'Kategori getirilemedi', error: error.message }, 500);
  }
});

export default app;
