const mongoose = require('mongoose');

// Blog yazıları için model
const blogPostSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Yazı başlığı gerekli'],
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  content: {
    type: String,
    required: [true, 'Yazı içeriği gerekli']
  },
  excerpt: {
    type: String // Kısa özet
  },
  featuredImage: {
    type: String
  },
  // Kategori
  category: {
    type: String,
    enum: ['haberler', 'rehber', 'ipuclari', 'urun-tanitim', 'diger'],
    default: 'diger'
  },
  tags: [{
    type: String
  }],
  // Yazar
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  authorName: {
    type: String
  },
  // SEO
  metaTitle: {
    type: String
  },
  metaDescription: {
    type: String
  },
  // İstatistikler
  views: {
    type: Number,
    default: 0
  },
  // Durum
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  // Tarihler
  publishedAt: {
    type: Date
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
blogPostSchema.pre('save', function() {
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
  
  // Yayınlandığında tarih ata
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = Date.now();
  }
});

// Indexes
blogPostSchema.index({ status: 1, publishedAt: -1 });
blogPostSchema.index({ category: 1 });
blogPostSchema.index({ tags: 1 });

module.exports = mongoose.model('BlogPost', blogPostSchema);
