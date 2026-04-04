import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect } from '../middleware/auth.js';

const app = new Hono();

// GET /api/products/id/:id
app.get('/id/:id', async (c) => {
  try {
    const db = c.get('db');
    const pipeline = [
      { $match: { _id: new ObjectId(c.req.param('id')) } },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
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
    const product = results[0];

    if (!product) {
      return c.json({ success: false, message: 'Ürün bulunamadı' }, 404);
    }

    return c.json(product);
  } catch (error) {
    return c.json({ success: false, message: 'Ürün getirilemedi' }, 500);
  }
});

// GET /api/products
app.get('/', async (c) => {
  try {
    const db = c.get('db');
    const page = parseInt(c.req.query('page')) || 1;
    const limit = parseInt(c.req.query('limit')) || 12;
    const skip = (page - 1) * limit;

    let query = { isActive: true };

    if (c.req.query('category')) {
      query.category = new ObjectId(c.req.query('category'));
    }
    if (c.req.query('minPrice') || c.req.query('maxPrice')) {
      query.price = {};
      if (c.req.query('minPrice')) query.price.$gte = parseInt(c.req.query('minPrice'));
      if (c.req.query('maxPrice')) query.price.$lte = parseInt(c.req.query('maxPrice'));
    }
    if (c.req.query('search')) {
      query.$text = { $search: c.req.query('search') };
    }
    if (c.req.query('featured') === 'true') {
      query.featured = true;
    }
    if (c.req.query('isNew') === 'true') {
      query.isNew = true;
    }
    if (c.req.query('onSale') === 'true') {
      query.salePrice = { $exists: true, $ne: null, $gt: 0 };
    }

    let sort = {};
    switch (c.req.query('sort')) {
      case 'price_asc': sort = { price: 1 }; break;
      case 'price_desc': sort = { price: -1 }; break;
      case 'newest': sort = { createdAt: -1 }; break;
      case 'popular': sort = { views: -1 }; break;
      case 'rating': sort = { rating: -1 }; break;
      default: sort = { createdAt: -1 };
    }

    const productsCol = db.collection('products');
    const total = await productsCol.countDocuments(query);

    const pipeline = [
      { $match: query },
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

    const products = await productsCol.aggregate(pipeline).toArray();

    return c.json({ success: true, products, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    return c.json({ success: false, message: 'Ürünler getirilemedi', error: error.message }, 500);
  }
});

// GET /api/products/featured
app.get('/featured', async (c) => {
  try {
    const db = c.get('db');
    const limit = parseInt(c.req.query('limit')) || 8;

    const pipeline = [
      { $match: { isActive: true, featured: true } },
      { $sort: { createdAt: -1 } },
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
    return c.json({ success: true, products });
  } catch (error) {
    return c.json({ success: false, message: 'Öne çıkan ürünler getirilemedi' }, 500);
  }
});

// GET /api/products/new
app.get('/new', async (c) => {
  try {
    const db = c.get('db');
    const limit = parseInt(c.req.query('limit')) || 8;

    const pipeline = [
      { $match: { isActive: true, isNew: true } },
      { $sort: { createdAt: -1 } },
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
    return c.json({ success: true, products });
  } catch (error) {
    return c.json({ success: false, message: 'Yeni ürünler getirilemedi' }, 500);
  }
});

// GET /api/products/sale
app.get('/sale', async (c) => {
  try {
    const db = c.get('db');
    const limit = parseInt(c.req.query('limit')) || 8;

    const pipeline = [
      { $match: { isActive: true, salePrice: { $exists: true, $ne: null, $gt: 0 } } },
      { $sort: { createdAt: -1 } },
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
    return c.json({ success: true, products });
  } catch (error) {
    return c.json({ success: false, message: 'İndirimli ürünler getirilemedi' }, 500);
  }
});

// GET /api/products/:slug
app.get('/:slug', async (c) => {
  try {
    const db = c.get('db');
    const slug = c.req.param('slug');

    const pipeline = [
      { $match: { slug, isActive: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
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
      {
        $lookup: {
          from: 'users',
          localField: 'reviews.user',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1 } }],
          as: '_reviewUsers'
        }
      },
      { $addFields: { category: { $arrayElemAt: ['$_category', 0] } } },
      { $project: { _category: 0, _reviewUsers: 0 } }
    ];

    const results = await db.collection('products').aggregate(pipeline).toArray();
    const product = results[0];

    if (!product) {
      return c.json({ success: false, message: 'Ürün bulunamadı' }, 404);
    }

    // Views artır
    await db.collection('products').updateOne(
      { _id: product._id },
      { $inc: { views: 1 } }
    );

    // Benzer ürünler
    const relatedProducts = await db.collection('products')
      .find({
        category: product.category?._id || product.category,
        _id: { $ne: product._id },
        isActive: true
      })
      .project({ name: 1, slug: 1, price: 1, salePrice: 1, images: 1 })
      .limit(4)
      .toArray();

    return c.json({ success: true, product, relatedProducts });
  } catch (error) {
    return c.json({ success: false, message: 'Ürün getirilemedi', error: error.message }, 500);
  }
});

// GET /api/products/:id/can-review
app.get('/:id/can-review', protect, async (c) => {
  try {
    const db = c.get('db');
    const user = c.get('user');
    const productId = c.req.param('id');

    const product = await db.collection('products').findOne({ _id: new ObjectId(productId) });
    if (!product) {
      return c.json({ canReview: false });
    }

    const hasPurchased = await db.collection('orders').findOne({
      user: user._id,
      'items.product': new ObjectId(productId),
      status: { $in: ['delivered', 'completed'] }
    });

    const hasReviewed = (product.reviews || []).some(
      r => r.user.toString() === user._id.toString()
    );

    return c.json({ canReview: !!hasPurchased && !hasReviewed, hasPurchased: !!hasPurchased, hasReviewed });
  } catch (error) {
    return c.json({ canReview: false });
  }
});

// POST /api/products/:id/reviews
app.post('/:id/reviews', protect, async (c) => {
  try {
    const { rating, comment } = await c.req.json();
    const db = c.get('db');
    const user = c.get('user');
    const productId = c.req.param('id');

    const product = await db.collection('products').findOne({ _id: new ObjectId(productId) });
    if (!product) {
      return c.json({ success: false, message: 'Ürün bulunamadı' }, 404);
    }

    const hasPurchased = await db.collection('orders').findOne({
      user: user._id,
      'items.product': new ObjectId(productId),
      status: { $in: ['delivered', 'completed'] }
    });

    if (!hasPurchased) {
      return c.json({ success: false, message: 'Bu ürünü değerlendirmek için önce satın almanız gerekmektedir' }, 403);
    }

    const reviews = product.reviews || [];
    const alreadyReviewed = reviews.find(r => r.user.toString() === user._id.toString());
    if (alreadyReviewed) {
      return c.json({ success: false, message: 'Bu ürüne zaten değerlendirme yaptınız' }, 400);
    }

    const review = {
      _id: new ObjectId(),
      user: user._id,
      name: user.name,
      rating: Number(rating),
      comment,
      verified: true,
      createdAt: new Date()
    };

    const newReviews = [...reviews, review];
    const avgRating = newReviews.reduce((acc, r) => acc + r.rating, 0) / newReviews.length;

    await db.collection('products').updateOne(
      { _id: new ObjectId(productId) },
      {
        $push: { reviews: review },
        $set: { rating: avgRating, numReviews: newReviews.length }
      }
    );

    return c.json({ success: true, message: 'Değerlendirmeniz eklendi' }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Değerlendirme eklenemedi' }, 500);
  }
});

export default app;
