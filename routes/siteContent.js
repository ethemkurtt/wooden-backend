const express = require('express');
const router = express.Router();
const SiteContent = require('../models/SiteContent');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/site-content
// @desc    Tüm site içeriklerini getir
// @access  Public
router.get('/', async (req, res) => {
  try {
    const contents = await SiteContent.find();
    
    // Key-value formatına dönüştür
    const contentMap = {};
    contents.forEach(c => {
      contentMap[c.key] = c.value;
    });
    
    res.json({ success: true, contents: contentMap });
  } catch (error) {
    res.status(500).json({ success: false, message: 'İçerikler getirilemedi' });
  }
});

// @route   GET /api/site-content/:key
// @desc    Tek içerik getir
// @access  Public
router.get('/:key', async (req, res) => {
  try {
    const content = await SiteContent.findOne({ key: req.params.key });
    if (!content) {
      return res.status(404).json({ success: false, message: 'İçerik bulunamadı' });
    }
    res.json({ success: true, content });
  } catch (error) {
    res.status(500).json({ success: false, message: 'İçerik getirilemedi' });
  }
});

// @route   GET /api/site-content/group/:group
// @desc    Grup bazlı içerikleri getir
// @access  Public
router.get('/group/:group', async (req, res) => {
  try {
    const contents = await SiteContent.find({ group: req.params.group });
    
    const contentMap = {};
    contents.forEach(c => {
      contentMap[c.key] = c.value;
    });
    
    res.json({ success: true, contents: contentMap });
  } catch (error) {
    res.status(500).json({ success: false, message: 'İçerikler getirilemedi' });
  }
});

// ==================== ADMIN ROUTES ====================

// @route   GET /api/site-content/admin/all
// @desc    Tüm içerikleri getir (admin)
// @access  Private/Admin
router.get('/admin/all', protect, admin, async (req, res) => {
  try {
    const contents = await SiteContent.find().sort({ group: 1, title: 1 });
    res.json({ success: true, contents });
  } catch (error) {
    res.status(500).json({ success: false, message: 'İçerikler getirilemedi' });
  }
});

// @route   POST /api/site-content/admin
// @desc    İçerik oluştur veya güncelle
// @access  Private/Admin
router.post('/admin', protect, admin, async (req, res) => {
  try {
    const { key, title, value, type, group, description } = req.body;
    
    const content = await SiteContent.findOneAndUpdate(
      { key },
      { key, title, value, type, group, description },
      { new: true, upsert: true }
    );
    
    res.json({ success: true, content });
  } catch (error) {
    res.status(500).json({ success: false, message: 'İçerik kaydedilemedi', error: error.message });
  }
});

// @route   PUT /api/site-content/admin/bulk
// @desc    Toplu içerik güncelle
// @access  Private/Admin
router.put('/admin/bulk', protect, admin, async (req, res) => {
  try {
    const { contents } = req.body; // Array of { key, value }
    
    const operations = contents.map(c => ({
      updateOne: {
        filter: { key: c.key },
        update: { $set: { value: c.value, updatedAt: Date.now() } }
      }
    }));
    
    await SiteContent.bulkWrite(operations);
    
    res.json({ success: true, message: 'İçerikler güncellendi' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'İçerikler güncellenemedi' });
  }
});

// @route   DELETE /api/site-content/admin/:key
// @desc    İçerik sil
// @access  Private/Admin
router.delete('/admin/:key', protect, admin, async (req, res) => {
  try {
    await SiteContent.findOneAndDelete({ key: req.params.key });
    res.json({ success: true, message: 'İçerik silindi' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'İçerik silinemedi' });
  }
});

module.exports = router;
