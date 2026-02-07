const express = require('express');
const router = express.Router();
const BlogPost = require('../models/BlogPost');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/blog
// @desc    Yayınlanmış blog yazılarını getir
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const category = req.query.category;

    let query = { status: 'published', isActive: true };
    if (category) query.category = category;

    const total = await BlogPost.countDocuments(query);
    const posts = await BlogPost.find(query)
      .select('title slug excerpt featuredImage category authorName publishedAt views isFeatured')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      posts,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Blog yazıları getirilemedi' });
  }
});

// @route   GET /api/blog/featured
// @desc    Öne çıkan blog yazıları
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const posts = await BlogPost.find({ status: 'published', isActive: true, isFeatured: true })
      .select('title slug excerpt featuredImage category authorName publishedAt')
      .sort({ publishedAt: -1 })
      .limit(5);

    res.json({ success: true, posts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Blog yazıları getirilemedi' });
  }
});

// @route   GET /api/blog/:slug
// @desc    Tek blog yazısı getir
// @access  Public
router.get('/:slug', async (req, res) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug, status: 'published', isActive: true });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Yazı bulunamadı' });
    }

    // Görüntülenme sayısını artır
    post.views += 1;
    await post.save();

    // İlgili yazılar
    const relatedPosts = await BlogPost.find({
      _id: { $ne: post._id },
      category: post.category,
      status: 'published',
      isActive: true
    })
      .select('title slug excerpt featuredImage publishedAt')
      .limit(3);

    res.json({ success: true, post, relatedPosts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Yazı getirilemedi' });
  }
});

// ==================== ADMIN ROUTES ====================

// @route   GET /api/blog/admin/all
// @desc    Tüm blog yazılarını getir (admin)
// @access  Private/Admin
router.get('/admin/all', protect, admin, async (req, res) => {
  try {
    const posts = await BlogPost.find()
      .populate('author', 'name')
      .sort({ createdAt: -1 });
    res.json({ success: true, posts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Blog yazıları getirilemedi' });
  }
});

// @route   GET /api/blog/admin/:id
// @desc    Tek blog yazısı getir (admin)
// @access  Private/Admin
router.get('/admin/:id', protect, admin, async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Yazı bulunamadı' });
    }
    res.json({ success: true, post });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Yazı getirilemedi' });
  }
});

// @route   POST /api/blog/admin
// @desc    Blog yazısı oluştur
// @access  Private/Admin
router.post('/admin', protect, admin, async (req, res) => {
  try {
    const postData = {
      ...req.body,
      author: req.user._id,
      authorName: req.user.name
    };
    const post = await BlogPost.create(postData);
    res.status(201).json({ success: true, post });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Yazı oluşturulamadı', error: error.message });
  }
});

// @route   PUT /api/blog/admin/:id
// @desc    Blog yazısı güncelle
// @access  Private/Admin
router.put('/admin/:id', protect, admin, async (req, res) => {
  try {
    const post = await BlogPost.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!post) {
      return res.status(404).json({ success: false, message: 'Yazı bulunamadı' });
    }
    res.json({ success: true, post });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Yazı güncellenemedi' });
  }
});

// @route   DELETE /api/blog/admin/:id
// @desc    Blog yazısı sil
// @access  Private/Admin
router.delete('/admin/:id', protect, admin, async (req, res) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Yazı bulunamadı' });
    }
    res.json({ success: true, message: 'Yazı silindi' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Yazı silinemedi' });
  }
});

module.exports = router;
