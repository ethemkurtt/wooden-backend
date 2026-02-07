const mongoose = require('mongoose');

// Statik sayfalar için model (Hakkımızda, İletişim, SSS vs.)
const pageSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Sayfa başlığı gerekli'],
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  content: {
    type: String,
    required: [true, 'Sayfa içeriği gerekli']
  },
  excerpt: {
    type: String // Kısa açıklama
  },
  featuredImage: {
    type: String
  },
  // SEO
  metaTitle: {
    type: String
  },
  metaDescription: {
    type: String
  },
  metaKeywords: {
    type: String
  },
  // Sayfa tipi
  pageType: {
    type: String,
    enum: ['about', 'contact', 'faq', 'privacy', 'terms', 'shipping', 'returns', 'custom'],
    default: 'custom'
  },
  // Görünürlük
  isActive: {
    type: Boolean,
    default: true
  },
  // Menüde göster
  showInMenu: {
    type: Boolean,
    default: false
  },
  menuOrder: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Slug oluşturma
pageSchema.pre('save', function() {
  if (this.isModified('title')) {
    this.slug = this.title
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
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Page', pageSchema);
