import { Hono } from 'hono';
import { ObjectId } from 'mongodb';
import { protect } from '../middleware/auth.js';
import { generateToken } from '../lib/jwt.js';
import { hashPassword, comparePassword } from '../lib/password.js';

const app = new Hono();

// POST /api/auth/register
app.post('/register', async (c) => {
  try {
    const { name, email, password } = await c.req.json();
    const db = c.get('db');
    const users = db.collection('users');

    const userExists = await users.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return c.json({ success: false, message: 'Bu email adresi zaten kayıtlı' }, 400);
    }

    const hashedPassword = await hashPassword(password);
    const user = {
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'user',
      addresses: [],
      billingAddresses: [],
      favorites: [],
      usedCampaigns: [],
      isEmailVerified: false,
      marketingConsent: { email: false, sms: false, push: false },
      createdAt: new Date()
    };

    await users.insertOne(user);
    const token = await generateToken({ id: user._id.toString() }, c.env.JWT_SECRET, c.env.JWT_EXPIRE || '7d');

    return c.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    }, 201);
  } catch (error) {
    return c.json({ success: false, message: 'Kayıt işlemi başarısız', error: error.message }, 500);
  }
});

// POST /api/auth/login
app.post('/login', async (c) => {
  try {
    const { email, password } = await c.req.json();

    if (!email || !password) {
      return c.json({ success: false, message: 'Email ve şifre gerekli' }, 400);
    }

    const db = c.get('db');
    const user = await db.collection('users').findOne({ email: email.toLowerCase() });

    if (!user) {
      return c.json({ success: false, message: 'Geçersiz email veya şifre' }, 401);
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return c.json({ success: false, message: 'Geçersiz email veya şifre' }, 401);
    }

    // Son giriş güncelle
    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: { lastLogin: new Date() } }
    );

    const token = await generateToken({ id: user._id.toString() }, c.env.JWT_SECRET, c.env.JWT_EXPIRE || '7d');

    return c.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    return c.json({ success: false, message: 'Giriş işlemi başarısız', error: error.message }, 500);
  }
});

// GET /api/auth/me
app.get('/me', protect, async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db');

    // Favorileri populate et
    let favorites = [];
    if (user.favorites && user.favorites.length > 0) {
      const favIds = user.favorites.map(id => new ObjectId(id.toString()));
      favorites = await db.collection('products').find({ _id: { $in: favIds } }).toArray();
    }

    return c.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        addresses: user.addresses || [],
        favorites,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    return c.json({ success: false, message: 'Kullanıcı bilgileri alınamadı' }, 500);
  }
});

// PUT /api/auth/profile
app.put('/profile', protect, async (c) => {
  try {
    const { name, email } = await c.req.json();
    const db = c.get('db');
    const user = c.get('user');

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email.toLowerCase();

    const updated = await db.collection('users').findOneAndUpdate(
      { _id: user._id },
      { $set: updateData },
      { returnDocument: 'after', projection: { password: 0 } }
    );

    return c.json({
      success: true,
      user: { id: updated._id, name: updated.name, email: updated.email, role: updated.role }
    });
  } catch (error) {
    return c.json({ success: false, message: 'Profil güncellenemedi' }, 500);
  }
});

// PUT /api/auth/password
app.put('/password', protect, async (c) => {
  try {
    const { currentPassword, newPassword } = await c.req.json();
    const db = c.get('db');
    const user = c.get('user');

    // Mevcut şifreyi al (password projection'dan hariç tutulmuştu)
    const fullUser = await db.collection('users').findOne({ _id: user._id });

    const isMatch = await comparePassword(currentPassword, fullUser.password);
    if (!isMatch) {
      return c.json({ success: false, message: 'Mevcut şifre yanlış' }, 400);
    }

    const hashedPassword = await hashPassword(newPassword);
    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: { password: hashedPassword } }
    );

    return c.json({ success: true, message: 'Şifre başarıyla değiştirildi' });
  } catch (error) {
    return c.json({ success: false, message: 'Şifre değiştirilemedi' }, 500);
  }
});

// POST /api/auth/address
app.post('/address', protect, async (c) => {
  try {
    const body = await c.req.json();
    const db = c.get('db');
    const user = c.get('user');

    const address = { ...body, _id: new ObjectId() };

    // Varsayılan adres ise diğerlerini sıfırla
    if (body.isDefault) {
      await db.collection('users').updateOne(
        { _id: user._id },
        { $set: { 'addresses.$[].isDefault': false } }
      );
    }

    const updated = await db.collection('users').findOneAndUpdate(
      { _id: user._id },
      { $push: { addresses: address } },
      { returnDocument: 'after', projection: { password: 0 } }
    );

    return c.json({ success: true, addresses: updated.addresses });
  } catch (error) {
    return c.json({ success: false, message: 'Adres eklenemedi' }, 500);
  }
});

// DELETE /api/auth/address/:id
app.delete('/address/:id', protect, async (c) => {
  try {
    const addressId = c.req.param('id');
    const db = c.get('db');
    const user = c.get('user');

    const updated = await db.collection('users').findOneAndUpdate(
      { _id: user._id },
      { $pull: { addresses: { _id: new ObjectId(addressId) } } },
      { returnDocument: 'after', projection: { password: 0 } }
    );

    return c.json({ success: true, addresses: updated.addresses });
  } catch (error) {
    return c.json({ success: false, message: 'Adres silinemedi' }, 500);
  }
});

// POST /api/auth/favorites/:productId
app.post('/favorites/:productId', protect, async (c) => {
  try {
    const productId = c.req.param('productId');
    const db = c.get('db');
    const user = c.get('user');

    const favArray = (user.favorites || []).map(id => id.toString());
    const index = favArray.indexOf(productId);

    let update;
    if (index > -1) {
      update = { $pull: { favorites: new ObjectId(productId) } };
    } else {
      update = { $push: { favorites: new ObjectId(productId) } };
    }

    const updated = await db.collection('users').findOneAndUpdate(
      { _id: user._id },
      update,
      { returnDocument: 'after', projection: { password: 0 } }
    );

    return c.json({ success: true, favorites: updated.favorites });
  } catch (error) {
    return c.json({ success: false, message: 'Favori işlemi başarısız' }, 500);
  }
});

export default app;
