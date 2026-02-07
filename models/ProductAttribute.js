const mongoose = require('mongoose');

// Ürün özellikleri için model (yıkanabilir, el yapımı, antika, vs.)
const productAttributeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Özellik adı gerekli'],
    trim: true,
    unique: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  description: {
    type: String
  },
  icon: {
    type: String, // Tabler icon adı (örn: IconWash, IconClock)
    default: 'IconCheck'
  },
  color: {
    type: String,
    default: '#8B4513' // Varsayılan kahverengi
  },
  // Özellik tipi
  type: {
    type: String,
    enum: ['badge', 'text', 'icon'], // badge: rozet şeklinde, text: yazı, icon: sadece ikon
    default: 'badge'
  },
  // Gösterim sırası
  order: {
    type: Number,
    default: 0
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
productAttributeSchema.pre('save', function() {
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

module.exports = mongoose.model('ProductAttribute', productAttributeSchema);
