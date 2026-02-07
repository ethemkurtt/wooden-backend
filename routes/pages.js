const express = require('express');
const router = express.Router();
const Page = require('../models/Page');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/pages
// @desc    Tüm aktif sayfaları getir
// @access  Public
router.get('/', async (req, res) => {
  try {
    const pages = await Page.find({ isActive: true })
      .select('title slug excerpt pageType showInMenu menuOrder')
      .sort({ menuOrder: 1 });
    
    res.json({ success: true, pages });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sayfalar getirilemedi' });
  }
});

// @route   GET /api/pages/:slug
// @desc    Tek sayfa getir (slug ile)
// @access  Public
router.get('/:slug', async (req, res) => {
  try {
    const page = await Page.findOne({ slug: req.params.slug, isActive: true });
    
    if (!page) {
      return res.status(404).json({ success: false, message: 'Sayfa bulunamadı' });
    }
    
    res.json({ success: true, page });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sayfa getirilemedi' });
  }
});

// ==================== ADMIN ROUTES ====================

// @route   GET /api/pages/admin/all
// @desc    Tüm sayfaları getir (admin)
// @access  Private/Admin
router.get('/admin/all', protect, admin, async (req, res) => {
  try {
    const pages = await Page.find().sort({ createdAt: -1 });
    res.json({ success: true, pages });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sayfalar getirilemedi' });
  }
});

// @route   GET /api/pages/admin/:id
// @desc    Tek sayfa getir (admin)
// @access  Private/Admin
router.get('/admin/:id', protect, admin, async (req, res) => {
  try {
    const page = await Page.findById(req.params.id);
    if (!page) {
      return res.status(404).json({ success: false, message: 'Sayfa bulunamadı' });
    }
    res.json({ success: true, page });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sayfa getirilemedi' });
  }
});

// @route   POST /api/pages/admin
// @desc    Sayfa oluştur
// @access  Private/Admin
router.post('/admin', protect, admin, async (req, res) => {
  try {
    const page = await Page.create(req.body);
    res.status(201).json({ success: true, page });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sayfa oluşturulamadı', error: error.message });
  }
});

// @route   PUT /api/pages/admin/:id
// @desc    Sayfa güncelle
// @access  Private/Admin
router.put('/admin/:id', protect, admin, async (req, res) => {
  try {
    const page = await Page.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!page) {
      return res.status(404).json({ success: false, message: 'Sayfa bulunamadı' });
    }
    res.json({ success: true, page });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sayfa güncellenemedi' });
  }
});

// @route   DELETE /api/pages/admin/:id
// @desc    Sayfa sil
// @access  Private/Admin
router.delete('/admin/:id', protect, admin, async (req, res) => {
  try {
    const page = await Page.findByIdAndDelete(req.params.id);
    if (!page) {
      return res.status(404).json({ success: false, message: 'Sayfa bulunamadı' });
    }
    res.json({ success: true, message: 'Sayfa silindi' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sayfa silinemedi' });
  }
});

module.exports = router;
