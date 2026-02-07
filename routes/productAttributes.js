const express = require('express');
const router = express.Router();
const ProductAttribute = require('../models/ProductAttribute');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/product-attributes
// @desc    Tüm özellikleri getir (public)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const attributes = await ProductAttribute.find({ isActive: true })
      .sort({ order: 1, name: 1 });
    
    res.json({
      success: true,
      attributes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Özellikler getirilemedi',
      error: error.message
    });
  }
});

// @route   GET /api/product-attributes/admin
// @desc    Tüm özellikleri getir (admin - aktif/pasif dahil)
// @access  Private/Admin
router.get('/admin', protect, admin, async (req, res) => {
  try {
    const attributes = await ProductAttribute.find()
      .sort({ order: 1, name: 1 });
    
    res.json({
      success: true,
      attributes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Özellikler getirilemedi',
      error: error.message
    });
  }
});

// @route   GET /api/product-attributes/:id
// @desc    Tek özellik getir
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const attribute = await ProductAttribute.findById(req.params.id);
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Özellik bulunamadı'
      });
    }
    
    res.json({
      success: true,
      attribute
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Özellik getirilemedi',
      error: error.message
    });
  }
});

// @route   POST /api/product-attributes
// @desc    Yeni özellik oluştur
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const { name, description, icon, color, type, order } = req.body;
    
    const attribute = await ProductAttribute.create({
      name,
      description,
      icon,
      color,
      type,
      order
    });
    
    res.status(201).json({
      success: true,
      attribute
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Bu isimde bir özellik zaten mevcut'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Özellik oluşturulamadı',
      error: error.message
    });
  }
});

// @route   PUT /api/product-attributes/:id
// @desc    Özellik güncelle
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { name, description, icon, color, type, order, isActive } = req.body;
    
    const attribute = await ProductAttribute.findByIdAndUpdate(
      req.params.id,
      { name, description, icon, color, type, order, isActive },
      { new: true, runValidators: true }
    );
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Özellik bulunamadı'
      });
    }
    
    res.json({
      success: true,
      attribute
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Özellik güncellenemedi',
      error: error.message
    });
  }
});

// @route   DELETE /api/product-attributes/:id
// @desc    Özellik sil
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const attribute = await ProductAttribute.findByIdAndDelete(req.params.id);
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Özellik bulunamadı'
      });
    }
    
    res.json({
      success: true,
      message: 'Özellik silindi'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Özellik silinemedi',
      error: error.message
    });
  }
});

module.exports = router;
