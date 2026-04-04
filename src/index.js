import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getDb, closeDb } from './lib/db.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import categoryRoutes from './routes/categories.js';
import orderRoutes from './routes/orders.js';
import bannerRoutes from './routes/banners.js';
import uploadRoutes from './routes/upload.js';
import adminRoutes from './routes/admin.js';
import productAttributeRoutes from './routes/productAttributes.js';
import campaignRoutes from './routes/campaigns.js';
import pageRoutes from './routes/pages.js';
import blogRoutes from './routes/blog.js';
import siteContentRoutes from './routes/siteContent.js';

const app = new Hono();

// CORS
app.use('*', cors());

// Database middleware - her istekte taze MongoDB bağlantısı
app.use('*', async (c, next) => {
  let db;
  try {
    db = await getDb(c.env.MONGODB_URI);
    c.set('db', db);
  } catch (err) {
    return c.json({ success: false, message: 'Veritabanı bağlantısı kurulamadı' }, 503);
  }
  try {
    await next();
  } finally {
    // Request bitince bağlantıyı kapat
    closeDb(db);
  }
});

// R2'den dosya sunma
app.get('/uploads/:filename', async (c) => {
  if (!c.env.UPLOADS_BUCKET) {
    return c.json({ success: false, message: 'Upload servisi yapılandırılmamış' }, 503);
  }

  const filename = c.req.param('filename');
  const object = await c.env.UPLOADS_BUCKET.get(filename);

  if (!object) {
    return c.json({ success: false, message: 'Dosya bulunamadı' }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000');

  return new Response(object.body, { headers });
});

// API Routes
app.route('/api/auth', authRoutes);
app.route('/api/products', productRoutes);
app.route('/api/categories', categoryRoutes);
app.route('/api/orders', orderRoutes);
app.route('/api/banners', bannerRoutes);
app.route('/api/upload', uploadRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/product-attributes', productAttributeRoutes);
app.route('/api/campaigns', campaignRoutes);
app.route('/api/pages', pageRoutes);
app.route('/api/blog', blogRoutes);
app.route('/api/site-content', siteContentRoutes);

// Health check
app.get('/api/health', (c) => c.json({ status: 'OK', message: 'Server is running' }));

// Global error handler
app.onError((err, c) => {
  console.error(err.stack);
  return c.json({
    success: false,
    message: 'Sunucu hatası'
  }, 500);
});

export default app;
