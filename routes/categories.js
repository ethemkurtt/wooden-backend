const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/categories
// @desc    Tüm kategorileri getir
// @access  Public
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate('parent', 'name slug')
      .sort({ order: 1, name: 1 });

    res.json({
      success: true,
      categories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kategoriler getirilemedi'
    });
  }
});

// @route   GET /api/categories/:slug
// @desc    Kategori detayı ve ürünleri (alt kategorilerdeki ürünler dahil)
// @access  Public
router.get('/:slug', async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug, isActive: true });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori bulunamadı'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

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
      default:
        sort = { createdAt: -1 };
    }

    // Ana kategori ise alt kategorilerdeki ürünleri de getir
    let categoryIds = [category._id];
    
    // Alt kategorileri bul (eğer bu ana kategori ise)
    const childCategories = await Category.find({ parent: category._id, isActive: true });
    if (childCategories.length > 0) {
      categoryIds = [...categoryIds, ...childCategories.map(c => c._id)];
    }

    const total = await Product.countDocuments({ category: { $in: categoryIds }, isActive: true });
    const products = await Product.find({ category: { $in: categoryIds }, isActive: true })
      .populate('category', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // Alt kategorileri de döndür
    res.json({
      success: true,
      category,
      childCategories,
      products,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kategori getirilemedi',
      error: error.message
    });
  }
});

module.exports = router;
