const mongoose = require('mongoose');

// Kampanya modeli
const campaignSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Kampanya adı gerekli'],
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  description: {
    type: String
  },
  // Kampanya tipi
  type: {
    type: String,
    enum: [
      'percentage',      // Yüzdelik indirim
      'fixed',           // Sabit tutar indirim
      'buy_x_get_y',     // X al Y öde (2. ürüne indirim gibi)
      'min_cart',        // Minimum sepet tutarı üzeri indirim
      'free_shipping'    // Ücretsiz kargo
    ],
    required: true
  },
  // İndirim değeri (yüzde veya sabit tutar)
  discountValue: {
    type: Number,
    required: true,
    min: 0
  },
  // Buy X Get Y için
  buyQuantity: {
    type: Number,
    default: 2 // Örn: 2 al
  },
  getQuantity: {
    type: Number,
    default: 1 // Örn: 1'i indirimli
  },
  getDiscountPercent: {
    type: Number,
    default: 50 // 2. ürüne %50 indirim gibi
  },
  // Minimum sepet tutarı
  minCartAmount: {
    type: Number,
    default: 0
  },
  // Maksimum indirim tutarı (yüzdelik indirimlerde)
  maxDiscount: {
    type: Number,
    default: null
  },
  // Kampanya kapsamı
  scope: {
    type: String,
    enum: ['all', 'category', 'product', 'user'],
    default: 'all'
  },
  // Seçili kategoriler
  categories: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  // Seçili ürünler
  products: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  // Kampanya kodu (opsiyonel)
  code: {
    type: String,
    unique: true,
    sparse: true,
    uppercase: true
  },
  // Kullanım limiti
  usageLimit: {
    type: Number,
    default: null // null = sınırsız
  },
  // Kullanılma sayısı
  usedCount: {
    type: Number,
    default: 0
  },
  // Kullanıcı başına kullanım limiti
  perUserLimit: {
    type: Number,
    default: 1
  },
  // Başlangıç tarihi
  startDate: {
    type: Date,
    required: true
  },
  // Bitiş tarihi
  endDate: {
    type: Date,
    required: true
  },
  // Öncelik (birden fazla kampanya uygulanabilirse)
  priority: {
    type: Number,
    default: 0
  },
  // Diğer kampanyalarla birleştirilebilir mi
  combinable: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Slug oluşturma
campaignSchema.pre('save', function() {
  if (this.isModified('name')) {
    this.slug = this.name
      .toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
});

// Kampanya aktif mi kontrol et
campaignSchema.methods.isValidNow = function() {
  const now = new Date();
  return this.isActive && 
         this.startDate <= now && 
         this.endDate >= now &&
         (this.usageLimit === null || this.usedCount < this.usageLimit);
};

// Indexes
campaignSchema.index({ startDate: 1, endDate: 1 });
campaignSchema.index({ isActive: 1 });
campaignSchema.index({ code: 1 });

module.exports = mongoose.model('Campaign', campaignSchema);
