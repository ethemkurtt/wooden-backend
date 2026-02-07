const express = require('express');
const router = express.Router();
const Banner = require('../models/Banner');

// @route   GET /api/banners
// @desc    Aktif bannerları getir
// @access  Public
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const query = {
      isActive: true,
      $or: [
        { startDate: { $exists: false } },
        { startDate: null },
        { startDate: { $lte: now } }
      ]
    };

    // Position filtresi
    if (req.query.position) {
      query.position = req.query.position;
    }

    const banners = await Banner.find(query)
      .sort({ order: 1, createdAt: -1 });

    // Süresi dolmuş bannerları filtrele
    const activeBanners = banners.filter(banner => {
      if (!banner.endDate) return true;
      return new Date(banner.endDate) >= now;
    });

    res.json({
      success: true,
      banners: activeBanners
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Bannerlar getirilemedi'
    });
  }
});

// @route   GET /api/banners/hero
// @desc    Hero slider bannerlarını getir
// @access  Public
router.get('/hero', async (req, res) => {
  try {
    const now = new Date();
    const banners = await Banner.find({
      isActive: true,
      position: 'hero',
      $or: [
        { startDate: { $exists: false } },
        { startDate: null },
        { startDate: { $lte: now } }
      ]
    }).sort({ order: 1 });

    const activeBanners = banners.filter(banner => {
      if (!banner.endDate) return true;
      return new Date(banner.endDate) >= now;
    });

    res.json({
      success: true,
      banners: activeBanners
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Hero bannerlar getirilemedi'
    });
  }
});

module.exports = router;
