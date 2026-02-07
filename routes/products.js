const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/products/id/:id
// @desc    ID ile ürün getir
// @access  Public
router.get('/id/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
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

// @route   GET /api/products
// @desc    Tüm ürünleri getir
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Filtreler
    let query = { isActive: true };

    // Kategori filtresi
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Fiyat filtresi
    if (req.query.minPrice || req.query.maxPrice) {
      query.price = {};
      if (req.query.minPrice) query.price.$gte = parseInt(req.query.minPrice);
      if (req.query.maxPrice) query.price.$lte = parseInt(req.query.maxPrice);
    }

    // Arama
    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    // Featured
    if (req.query.featured === 'true') {
      query.featured = true;
    }

    // New products
    if (req.query.isNew === 'true') {
      query.isNew = true;
    }

    // On sale
    if (req.query.onSale === 'true') {
      query.salePrice = { $exists: true, $ne: null, $gt: 0 };
    }

    // Sıralama
    let sort = {};
    switch (req.query.sort) {
      case 'price_asc':
        sort = { price: 1 };
        break;
      case 'price_desc':
        sort = { price: -1 };
        break;
      case 'newest':
        sort = { createdAt: -1 };
        break;
      case 'popular':
        sort = { views: -1 };
        break;
      case 'rating':
        sort = { rating: -1 };
        break;
      default:
        sort = { createdAt: -1 };
    }

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sort)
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
      message: 'Ürünler getirilemedi',
      error: error.message
    });
  }
});

// @route   GET /api/products/featured
// @desc    Öne çıkan ürünleri getir
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 8;
    const products = await Product.find({ isActive: true, featured: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({
      success: true,
      products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Öne çıkan ürünler getirilemedi'
    });
  }
});

// @route   GET /api/products/new
// @desc    Yeni ürünleri getir
// @access  Public
router.get('/new', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 8;
    const products = await Product.find({ isActive: true, isNew: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({
      success: true,
      products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Yeni ürünler getirilemedi'
    });
  }
});

// @route   GET /api/products/sale
// @desc    İndirimli ürünleri getir
// @access  Public
router.get('/sale', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 8;
    const products = await Product.find({ 
      isActive: true, 
      salePrice: { $exists: true, $ne: null, $gt: 0 } 
    })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({
      success: true,
      products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'İndirimli ürünler getirilemedi'
    });
  }
});

// @route   GET /api/products/:slug
// @desc    Tek ürün getir (slug ile)
// @access  Public
router.get('/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true })
      .populate('category', 'name slug')
      .populate('reviews.user', 'name')
      .populate('productAttributes', 'name description icon color type');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Ürün bulunamadı'
      });
    }

    // View sayısını artır
    product.views += 1;
    await product.save();

    // Benzer ürünler
    const relatedProducts = await Product.find({
      category: product.category._id,
      _id: { $ne: product._id },
      isActive: true
    })
      .limit(4)
      .select('name slug price salePrice images');

    res.json({
      success: true,
      product,
      relatedProducts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ürün getirilemedi',
      error: error.message
    });
  }
});

// @route   GET /api/products/:id/can-review
// @desc    Kullanıcı bu ürünü değerlendirebilir mi kontrol et
// @access  Private
router.get('/:id/can-review', protect, async (req, res) => {
  try {
    const Order = require('../models/Order');
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.json({ canReview: false });
    }

    // Kullanıcı bu ürünü satın almış mı?
    const hasPurchased = await Order.findOne({
      user: req.user._id,
      'items.product': req.params.id,
      status: { $in: ['delivered', 'completed'] }
    });

    // Daha önce değerlendirme yapmış mı?
    const hasReviewed = product.reviews.some(
      r => r.user.toString() === req.user._id.toString()
    );

    res.json({
      canReview: !!hasPurchased && !hasReviewed,
      hasPurchased: !!hasPurchased,
      hasReviewed
    });
  } catch (error) {
    res.json({ canReview: false });
  }
});

// @route   POST /api/products/:id/reviews
// @desc    Ürüne yorum ekle (sadece satın alanlar)
// @access  Private
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const Order = require('../models/Order');
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Ürün bulunamadı'
      });
    }

    // Kullanıcı bu ürünü satın almış mı kontrol et
    const hasPurchased = await Order.findOne({
      user: req.user._id,
      'items.product': req.params.id,
      status: { $in: ['delivered', 'completed'] }
    });

    if (!hasPurchased) {
      return res.status(403).json({
        success: false,
        message: 'Bu ürünü değerlendirmek için önce satın almanız gerekmektedir'
      });
    }

    // Daha önce yorum yapılmış mı kontrol et
    const alreadyReviewed = product.reviews.find(
      r => r.user.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
      return res.status(400).json({
        success: false,
        message: 'Bu ürüne zaten değerlendirme yaptınız'
      });
    }

    const review = {
      user: req.user._id,
      name: req.user.name,
      rating: Number(rating),
      comment,
      verified: true // Satın aldığı doğrulandı
    };

    product.reviews.push(review);
    product.calculateRating();
    await product.save();

    res.status(201).json({
      success: true,
      message: 'Değerlendirmeniz eklendi'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Değerlendirme eklenemedi'
    });
  }
});

module.exports = router;
