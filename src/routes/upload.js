import { Hono } from 'hono';
import { protect, admin } from '../middleware/auth.js';

const app = new Hono();

// POST /api/upload - Tekli dosya yükleme (R2)
app.post('/', protect, admin, async (c) => {
  try {
    if (!c.env.UPLOADS_BUCKET) {
      return c.json({ success: false, message: 'Upload servisi yapılandırılmamış' }, 503);
    }

    const body = await c.req.parseBody();
    const file = body['image'];

    if (!file || typeof file === 'string') {
      return c.json({ success: false, message: 'Dosya yüklenmedi' }, 400);
    }

    // Dosya tipi kontrolü
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return c.json({ success: false, message: 'Sadece resim dosyaları yüklenebilir (jpeg, jpg, png, gif, webp)' }, 400);
    }

    // Dosya boyutu kontrolü (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return c.json({ success: false, message: 'Dosya boyutu 5MB\'dan küçük olmalıdır' }, 400);
    }

    const ext = file.name.split('.').pop();
    const filename = `${Date.now()}-${Math.round(Math.random() * 1E9)}.${ext}`;

    await c.env.UPLOADS_BUCKET.put(filename, file.stream(), {
      httpMetadata: { contentType: file.type }
    });

    const imageUrl = `/uploads/${filename}`;
    return c.json({ success: true, imageUrl });
  } catch (error) {
    return c.json({ success: false, message: 'Dosya yüklenemedi', error: error.message }, 500);
  }
});

// POST /api/upload/multiple - Çoklu dosya yükleme (R2)
app.post('/multiple', protect, admin, async (c) => {
  try {
    if (!c.env.UPLOADS_BUCKET) {
      return c.json({ success: false, message: 'Upload servisi yapılandırılmamış' }, 503);
    }

    const body = await c.req.parseBody({ all: true });
    const files = Array.isArray(body['images']) ? body['images'] : [body['images']];

    if (!files || files.length === 0 || typeof files[0] === 'string') {
      return c.json({ success: false, message: 'Dosya yüklenmedi' }, 400);
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const imageUrls = [];

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) continue;
      if (file.size > 5 * 1024 * 1024) continue;

      const ext = file.name.split('.').pop();
      const filename = `${Date.now()}-${Math.round(Math.random() * 1E9)}.${ext}`;

      await c.env.UPLOADS_BUCKET.put(filename, file.stream(), {
        httpMetadata: { contentType: file.type }
      });

      imageUrls.push(`/uploads/${filename}`);
    }

    return c.json({ success: true, imageUrls });
  } catch (error) {
    return c.json({ success: false, message: 'Dosyalar yüklenemedi', error: error.message }, 500);
  }
});

// DELETE /api/upload - Dosya silme (R2)
app.delete('/', protect, admin, async (c) => {
  try {
    if (!c.env.UPLOADS_BUCKET) {
      return c.json({ success: false, message: 'Upload servisi yapılandırılmamış' }, 503);
    }

    const { imageUrl } = await c.req.json();
    if (!imageUrl) {
      return c.json({ success: false, message: 'Dosya yolu gerekli' }, 400);
    }

    // /uploads/filename.jpg -> filename.jpg
    const match = imageUrl.match(/\/uploads\/([^/]+)$/);
    if (match) {
      await c.env.UPLOADS_BUCKET.delete(match[1]);
    }

    return c.json({ success: true, message: 'Dosya silindi' });
  } catch (error) {
    return c.json({ success: false, message: 'Dosya silinemedi' }, 500);
  }
});

export default app;
