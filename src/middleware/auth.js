import { ObjectId } from 'mongodb';
import { verifyToken } from '../lib/jwt.js';

export const protect = async (c, next) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer')) {
    return c.json({
      success: false,
      message: 'Bu işlem için giriş yapmanız gerekiyor'
    }, 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = await verifyToken(token, c.env.JWT_SECRET);
    const db = c.get('db');
    const user = await db.collection('users').findOne(
      { _id: new ObjectId(decoded.id) },
      { projection: { password: 0 } }
    );

    if (!user) {
      return c.json({ success: false, message: 'Kullanıcı bulunamadı' }, 401);
    }

    c.set('user', user);
    await next();
  } catch (error) {
    return c.json({ success: false, message: 'Geçersiz token' }, 401);
  }
};

export const admin = async (c, next) => {
  const user = c.get('user');
  if (user && user.role === 'admin') {
    await next();
  } else {
    return c.json({
      success: false,
      message: 'Bu işlem için admin yetkisi gerekiyor'
    }, 403);
  }
};
