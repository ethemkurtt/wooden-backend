const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const User = require('../models/User');
const Banner = require('../models/Banner');
const { protect, admin } = require('../middleware/auth');

// Tüm admin rotaları korumalı
router.use(protect, admin);

// ==================== DASHBOARD ====================

// @route   GET /api/admin/dashboard
// @desc    Dashboard istatistikleri
// @access  Private/Admin
router.get('/dashboard', async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalCategories = await Category.countDocuments();

    // Son 30 günün siparişleri
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentOrders = await Order.find({
      createdAt: { $gte: thirtyDaysAgo }
    });

    const totalRevenue = recentOrders.reduce((acc, order) => {
      if (order.status !== 'cancelled') {
        return acc + order.totalPrice;
      }
      return acc;
    }, 0);

    // Sipariş durumları
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const processingOrders = await Order.countDocuments({ status: 'processing' });
    const shippedOrders = await Order.countDocuments({ status: 'shipped' });

    // Son 5 sipariş
    const latestOrders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    // Düşük stoklu ürünler
    const lowStockProducts = await Product.find({ stock: { $lte: 5 } })
      .select('name stock images')
      .limit(5);

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalOrders,
        totalUsers,
        totalCategories,
        totalRevenue,
        pendingOrders,
        processingOrders,
        shippedOrders
      },
      latestOrders,
      lowStockProducts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Dashboard verileri alınamadı'
    });
  }
});

// ==================== PRODUCTS ====================

// @route   GET /api/admin/products
// @desc    Tüm ürünleri getir (admin)
// @access  Private/Admin
router.get('/products', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { sku: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    if (req.query.category) {
      query.category = req.query.category;
    }

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      products,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ürünler getirilemedi'
    });
  }
});

// @route   POST /api/admin/products
// @desc    Ürün oluştur
// @access  Private/Admin
router.post('/products', async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ürün oluşturulamadı',
      error: error.message
    });
  }
});

// @route   GET /api/admin/products/:id
// @desc    Tek ürün getir
// @access  Private/Admin
router.get('/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name')
      .populate('productAttributes', 'name description icon color type');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Ürün bulunamadı'
      });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ürün getirilemedi'
    });
  }
});

// @route   PUT /api/admin/products/:id
// @desc    Ürün güncelle
// @access  Private/Admin
router.put('/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Ürün bulunamadı'
      });
    }

    res.json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ürün güncellenemedi'
    });
  }
});

// @route   DELETE /api/admin/products/:id
// @desc    Ürün sil
// @access  Private/Admin
router.delete('/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Ürün bulunamadı'
      });
    }

    res.json({
      success: true,
      message: 'Ürün silindi'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ürün silinemedi'
    });
  }
});

// ==================== CATEGORIES ====================

// @route   GET /api/admin/categories
// @desc    Tüm kategorileri getir
// @access  Private/Admin
router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.find()
      .populate('parent', 'name')
      .sort({ order: 1, name: 1 });

    // Her kategorinin ürün sayısını ekle
    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const productCount = await Product.countDocuments({ category: cat._id });
        return {
          ...cat.toObject(),
          productCount
        };
      })
    );

    res.json(categoriesWithCount);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kategoriler getirilemedi'
    });
  }
});

// @route   POST /api/admin/categories
// @desc    Kategori oluştur
// @access  Private/Admin
router.post('/categories', async (req, res) => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json({
      success: true,
      category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kategori oluşturulamadı',
      error: error.message
    });
  }
});

// @route   PUT /api/admin/categories/:id
// @desc    Kategori güncelle
// @access  Private/Admin
router.put('/categories/:id', async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori bulunamadı'
      });
    }

    res.json({
      success: true,
      category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kategori güncellenemedi'
    });
  }
});

// @route   DELETE /api/admin/categories/:id
// @desc    Kategori sil
// @access  Private/Admin
router.delete('/categories/:id', async (req, res) => {
  try {
    // Kategoriye bağlı ürün var mı kontrol et
    const productsCount = await Product.countDocuments({ category: req.params.id });
    if (productsCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Bu kategoride ${productsCount} ürün var. Önce ürünleri başka kategoriye taşıyın.`
      });
    }

    const category = await Category.findByIdAndDelete(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori bulunamadı'
      });
    }

    res.json({
      success: true,
      message: 'Kategori silindi'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kategori silinemedi'
    });
  }
});

// ==================== ORDERS ====================

// @route   GET /api/admin/orders
// @desc    Tüm siparişleri getir
// @access  Private/Admin
router.get('/orders', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (req.query.status) {
      query.status = req.query.status;
    }

    if (req.query.orderNumber) {
      query.orderNumber = { $regex: req.query.orderNumber, $options: 'i' };
    }

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      orders,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Siparişler getirilemedi'
    });
  }
});

// @route   PUT /api/admin/orders/:id/status
// @desc    Sipariş durumu güncelle
// @access  Private/Admin
router.put('/orders/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Sipariş bulunamadı'
      });
    }

    order.status = status;

    if (status === 'delivered') {
      order.isDelivered = true;
      order.deliveredAt = Date.now();
    }

    await order.save();

    res.json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Sipariş durumu güncellenemedi'
    });
  }
});

// ==================== USERS ====================

// @route   GET /api/admin/users
// @desc    Tüm kullanıcıları getir
// @access  Private/Admin
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const total = await User.countDocuments();
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      users,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kullanıcılar getirilemedi'
    });
  }
});

// ==================== BANNERS ====================

// @route   GET /api/admin/banners
// @desc    Tüm bannerları getir
// @access  Private/Admin
router.get('/banners', async (req, res) => {
  try {
    const banners = await Banner.find().sort({ order: 1, createdAt: -1 });
    res.json(banners);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Bannerlar getirilemedi'
    });
  }
});

// @route   POST /api/admin/banners
// @desc    Banner oluştur
// @access  Private/Admin
router.post('/banners', async (req, res) => {
  try {
    const banner = await Banner.create(req.body);
    res.status(201).json({
      success: true,
      banner
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Banner oluşturulamadı'
    });
  }
});

// @route   PUT /api/admin/banners/:id
// @desc    Banner güncelle
// @access  Private/Admin
router.put('/banners/:id', async (req, res) => {
  try {
    const banner = await Banner.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Banner bulunamadı'
      });
    }

    res.json({
      success: true,
      banner
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Banner güncellenemedi'
    });
  }
});

// @route   DELETE /api/admin/banners/:id
// @desc    Banner sil
// @access  Private/Admin
router.delete('/banners/:id', async (req, res) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Banner bulunamadı'
      });
    }

    res.json({
      success: true,
      message: 'Banner silindi'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Banner silinemedi'
    });
  }
});

module.exports = router;
