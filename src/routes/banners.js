import { Hono } from 'hono';

const app = new Hono();

// GET /api/banners
app.get('/', async (c) => {
  try {
    const db = c.get('db');
    const now = new Date();

    const query = {
      isActive: true,
      $or: [
        { startDate: { $exists: false } },
        { startDate: null },
        { startDate: { $lte: now } }
      ]
    };

    if (c.req.query('position')) {
      query.position = c.req.query('position');
    }

    const banners = await db.collection('banners')
      .find(query)
      .sort({ order: 1, createdAt: -1 })
      .toArray();

    // Süresi dolmuş bannerları filtrele
    const activeBanners = banners.filter(banner => {
      if (!banner.endDate) return true;
      return new Date(banner.endDate) >= now;
    });

    return c.json({ success: true, banners: activeBanners });
  } catch (error) {
    return c.json({ success: false, message: 'Bannerlar getirilemedi' }, 500);
  }
});

// GET /api/banners/hero
app.get('/hero', async (c) => {
  try {
    const db = c.get('db');
    const now = new Date();

    const banners = await db.collection('banners')
      .find({
        isActive: true,
        position: 'hero',
        $or: [
          { startDate: { $exists: false } },
          { startDate: null },
          { startDate: { $lte: now } }
        ]
      })
      .sort({ order: 1 })
      .toArray();

    const activeBanners = banners.filter(banner => {
      if (!banner.endDate) return true;
      return new Date(banner.endDate) >= now;
    });

    return c.json({ success: true, banners: activeBanners });
  } catch (error) {
    return c.json({ success: false, message: 'Hero bannerlar getirilemedi' }, 500);
  }
});

export default app;
