import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect, admin } from '../middleware/auth.js';
import { generateSlug } from '../lib/slug.js';

const app = new Hono();

// GET /api/campaigns
app.get('/', async (c) => {
  try {
    const db = c.get('db');
    const now = new Date();

    const pipeline = [
      {
        $match: {
          isActive: true,
          startDate: { $lte: now },
          endDate: { $gte: now }
        }
      },
      { $sort: { priority: -1 } },
      {
        $lookup: {
          from: 'categories',
          localField: 'categories',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
          as: 'categories'
        }
      },
      {
        $lookup: {
          from: 'products',
          localField: 'products',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1, images: 1, price: 1 } }],
          as: 'products'
        }
      }
    ];

    const campaigns = await db.collection('campaigns').aggregate(pipeline).toArray();
    return c.json({ success: true, campaigns });
  } catch (error) {
    return c.json({ success: false, message: 'Kampanyalar getirilemedi', error: error.message }, 500);
  }
});

// GET /api/campaigns/admin
app.get('/admin', protect, admin, async (c) => {
  try {
    const db = c.get('db');

    const pipeline = [
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: 'categories',
          localField: 'categories',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
          as: 'categories'
        }
      },
      {
        $lookup: {
          from: 'products',
          localField: 'products',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1, images: 1, price: 1 } }],
          as: 'products'
        }
      }
    ];

    const campaigns = await db.collection('campaigns').aggregate(pipeline).toArray();
    return c.json({ success: true, campaigns });
  } catch (error) {
    return c.json({ success: false, message: 'Kampanyalar getirilemedi', error: error.message }, 500);
  }
});

// GET /api/campaigns/:id
app.get('/:id', async (c) => {
  try {
    const db = c.get('db');
    const pipeline = [
      { $match: { _id: new ObjectId(c.req.param('id')) } },
      {
        $lookup: {
          from: 'categories',
          localField: 'categories',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
          as: 'categories'
        }
      },
      {
        $lookup: {
          from: 'products',
          localField: 'products',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, slug: 1, images: 1, price: 1 } }],
          as: 'products'
        }
      }
    ];

    const results = await db.collection('campaigns').aggregate(pipeline).toArray();
    if (!results[0]) {
      return c.json({ success: false, message: 'Kampanya bulunamadı' }, 404);
    }

    return c.json({ success: true, campaign: results[0] });
  } catch (error) {
    return c.json({ success: false, message: 'Kampanya getirilemedi', error: error.message }, 500);
  }
});

// POST /api/campaigns
app.post('/', protect, admin, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    const campaign = {
      ...body,
      slug: generateSlug(body.name),
      categories: (body.categories || []).map(id => new ObjectId(id)),
      products: (body.products || []).map(id => new ObjectId(id)),
      code: body.code ? body.code.toUpperCase() : undefined,
      usedCount: 0,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      createdAt: new Date()
    };

    await db.collection('campaigns').insertOne(campaign);
    return c.json({ success: true, campaign }, 201);
  } catch (error) {
    if (error.code === 11000) {
      return c.json({ success: false, message: 'Bu kampanya kodu zaten kullanılıyor' }, 400);
    }
    return c.json({ success: false, message: 'Kampanya oluşturulamadı', error: error.message }, 500);
  }
});

// PUT /api/campaigns/:id
app.put('/:id', protect, admin, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');

    if (body.name) body.slug = generateSlug(body.name);
    if (body.categories) body.categories = body.categories.map(id => new ObjectId(id));
    if (body.products) body.products = body.products.map(id => new ObjectId(id));
    if (body.code) body.code = body.code.toUpperCase();
    if (body.startDate) body.startDate = new Date(body.startDate);
    if (body.endDate) body.endDate = new Date(body.endDate);

    const campaign = await db.collection('campaigns').findOneAndUpdate(
      { _id: new ObjectId(c.req.param('id')) },
      { $set: body },
      { returnDocument: 'after' }
    );

    if (!campaign) {
      return c.json({ success: false, message: 'Kampanya bulunamadı' }, 404);
    }

    return c.json({ success: true, campaign });
  } catch (error) {
    return c.json({ success: false, message: 'Kampanya güncellenemedi', error: error.message }, 500);
  }
});

// DELETE /api/campaigns/:id
app.delete('/:id', protect, admin, async (c) => {
  try {
    const db = c.get('db');
    const campaign = await db.collection('campaigns').findOneAndDelete({
      _id: new ObjectId(c.req.param('id'))
    });

    if (!campaign) {
      return c.json({ success: false, message: 'Kampanya bulunamadı' }, 404);
    }

    return c.json({ success: true, message: 'Kampanya silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Kampanya silinemedi', error: error.message }, 500);
  }
});

// POST /api/campaigns/validate
app.post('/validate', protect, async (c) => {
  try {
    const { code, cartTotal } = await c.req.json();
    const db = c.get('db');
    const user = c.get('user');
    const now = new Date();

    const campaign = await db.collection('campaigns').findOne({
      code: code.toUpperCase(),
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now }
    });

    if (!campaign) {
      return c.json({ success: false, message: 'Geçersiz veya süresi dolmuş kampanya kodu' }, 404);
    }

    if (campaign.usageLimit && campaign.usedCount >= campaign.usageLimit) {
      return c.json({ success: false, message: 'Bu kampanyanın kullanım limiti dolmuş' }, 400);
    }

    const userUsageCount = (user.usedCampaigns || []).filter(
      uc => uc.campaign.toString() === campaign._id.toString()
    ).length;

    if (userUsageCount >= campaign.perUserLimit) {
      return c.json({ success: false, message: 'Bu kampanyayı daha önce kullandınız' }, 400);
    }

    if (campaign.minCartAmount && cartTotal < campaign.minCartAmount) {
      return c.json({
        success: false,
        message: `Bu kampanya için minimum sepet tutarı ${campaign.minCartAmount} TL olmalıdır`
      }, 400);
    }

    let discount = 0;
    switch (campaign.type) {
      case 'percentage':
        discount = (cartTotal * campaign.discountValue) / 100;
        if (campaign.maxDiscount && discount > campaign.maxDiscount) discount = campaign.maxDiscount;
        break;
      case 'fixed':
        discount = campaign.discountValue;
        break;
      case 'free_shipping':
        discount = 0;
        break;
    }

    return c.json({
      success: true,
      campaign: { _id: campaign._id, name: campaign.name, type: campaign.type, discountValue: campaign.discountValue },
      discount,
      message: `${campaign.name} kampanyası uygulandı`
    });
  } catch (error) {
    return c.json({ success: false, message: 'Kampanya doğrulanamadı', error: error.message }, 500);
  }
});

export default app;
