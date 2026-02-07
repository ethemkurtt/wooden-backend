const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Banner başlığı gerekli']
  },
  subtitle: {
    type: String
  },
  image: {
    type: String,
    required: [true, 'Banner görseli gerekli']
  },
  mobileImage: {
    type: String
  },
  link: {
    type: String
  },
  buttonText: {
    type: String,
    default: 'Keşfet'
  },
  order: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  position: {
    type: String,
    enum: ['hero', 'promo', 'category'],
    default: 'hero'
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Banner', bannerSchema);
