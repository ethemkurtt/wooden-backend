const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { protect, admin } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

// @route   POST /api/upload
// @desc    Tekli dosya yükleme
// @access  Private/Admin
router.post('/', protect, admin, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Dosya yüklenmedi'
      });
    }

    const baseUrl = process.env.API_URL || '';
    const imageUrl = baseUrl ? `${baseUrl}/uploads/${req.file.filename}` : `/uploads/${req.file.filename}`;

    res.json({
      success: true,
      imageUrl
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Dosya yüklenemedi',
      error: error.message
    });
  }
});

// @route   POST /api/upload/multiple
// @desc    Çoklu dosya yükleme
// @access  Private/Admin
router.post('/multiple', protect, admin, upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Dosya yüklenmedi'
      });
    }

    const baseUrl = process.env.API_URL || '';
    const imageUrls = req.files.map(file =>
      baseUrl ? `${baseUrl}/uploads/${file.filename}` : `/uploads/${file.filename}`
    );

    res.json({
      success: true,
      imageUrls
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Dosyalar yüklenemedi',
      error: error.message
    });
  }
});

// @route   DELETE /api/upload
// @desc    Dosya silme
// @access  Private/Admin
router.delete('/', protect, admin, async (req, res) => {
  try {
    let { imageUrl } = req.body;
    
    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Dosya yolu gerekli'
      });
    }

    // Tam URL verilmişse /uploads/... kısmını al
    const uploadsMatch = imageUrl.match(/\/uploads\/[^/]+$/);
    if (uploadsMatch) imageUrl = uploadsMatch[0];

    const filePath = path.join(__dirname, '..', imageUrl);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: 'Dosya silindi'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Dosya silinemedi'
    });
  }
});

module.exports = router;
