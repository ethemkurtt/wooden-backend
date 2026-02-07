const express = require('express');
const router = express.Router();
const Campaign = require('../models/Campaign');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/campaigns
// @desc    Aktif kampanyaları getir (public)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const campaigns = await Campaign.find({
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now }
    })
      .populate('categories', 'name slug')
      .populate('products', 'name slug images price')
      .sort({ priority: -1 });
    
    res.json({
      success: true,
      campaigns
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kampanyalar getirilemedi',
      error: error.message
    });
  }
});

// @route   GET /api/campaigns/admin
// @desc    Tüm kampanyaları getir (admin)
// @access  Private/Admin
router.get('/admin', protect, admin, async (req, res) => {
  try {
    const campaigns = await Campaign.find()
      .populate('categories', 'name slug')
      .populate('products', 'name slug images price')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      campaigns
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kampanyalar getirilemedi',
      error: error.message
    });
  }
});

// @route   GET /api/campaigns/:id
// @desc    Tek kampanya getir
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id)
      .populate('categories', 'name slug')
      .populate('products', 'name slug images price');
    
    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Kampanya bulunamadı'
      });
    }
    
    res.json({
      success: true,
      campaign
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kampanya getirilemedi',
      error: error.message
    });
  }
});

// @route   POST /api/campaigns
// @desc    Yeni kampanya oluştur
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const campaign = await Campaign.create(req.body);
    
    res.status(201).json({
      success: true,
      campaign
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Bu kampanya kodu zaten kullanılıyor'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Kampanya oluşturulamadı',
      error: error.message
    });
  }
});

// @route   PUT /api/campaigns/:id
// @desc    Kampanya güncelle
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('categories', 'name slug')
      .populate('products', 'name slug images price');
    
    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Kampanya bulunamadı'
      });
    }
    
    res.json({
      success: true,
      campaign
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kampanya güncellenemedi',
      error: error.message
    });
  }
});

// @route   DELETE /api/campaigns/:id
// @desc    Kampanya sil
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const campaign = await Campaign.findByIdAndDelete(req.params.id);
    
    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Kampanya bulunamadı'
      });
    }
    
    res.json({
      success: true,
      message: 'Kampanya silindi'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kampanya silinemedi',
      error: error.message
    });
  }
});

// @route   POST /api/campaigns/validate
// @desc    Kampanya kodu doğrula
// @access  Private
router.post('/validate', protect, async (req, res) => {
  try {
    const { code, cartTotal, items } = req.body;
    const now = new Date();
    
    const campaign = await Campaign.findOne({
      code: code.toUpperCase(),
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now }
    })
      .populate('categories')
      .populate('products');
    
    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Geçersiz veya süresi dolmuş kampanya kodu'
      });
    }
    
    // Kullanım limiti kontrolü
    if (campaign.usageLimit && campaign.usedCount >= campaign.usageLimit) {
      return res.status(400).json({
        success: false,
        message: 'Bu kampanyanın kullanım limiti dolmuş'
      });
    }
    
    // Kullanıcı başına limit kontrolü
    const userUsageCount = req.user.usedCampaigns?.filter(
      uc => uc.campaign.toString() === campaign._id.toString()
    ).length || 0;
    
    if (userUsageCount >= campaign.perUserLimit) {
      return res.status(400).json({
        success: false,
        message: 'Bu kampanyayı daha önce kullandınız'
      });
    }
    
    // Minimum sepet tutarı kontrolü
    if (campaign.minCartAmount && cartTotal < campaign.minCartAmount) {
      return res.status(400).json({
        success: false,
        message: `Bu kampanya için minimum sepet tutarı ${campaign.minCartAmount} TL olmalıdır`
      });
    }
    
    // İndirim hesapla
    let discount = 0;
    
    switch (campaign.type) {
      case 'percentage':
        discount = (cartTotal * campaign.discountValue) / 100;
        if (campaign.maxDiscount && discount > campaign.maxDiscount) {
          discount = campaign.maxDiscount;
        }
        break;
      case 'fixed':
        discount = campaign.discountValue;
        break;
      case 'free_shipping':
        discount = 0; // Kargo ücreti ayrı hesaplanacak
        break;
    }
    
    res.json({
      success: true,
      campaign: {
        _id: campaign._id,
        name: campaign.name,
        type: campaign.type,
        discountValue: campaign.discountValue
      },
      discount,
      message: `${campaign.name} kampanyası uygulandı`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Kampanya doğrulanamadı',
      error: error.message
    });
  }
});

module.exports = router;
