const mongoose = require('mongoose');

// Site genelindeki dinamik içerikler için model
const siteContentSchema = new mongoose.Schema({
  // İçerik anahtarı (benzersiz tanımlayıcı)
  key: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  // Başlık (admin panelde gösterim için)
  title: {
    type: String,
    required: true
  },
  // İçerik değeri
  value: {
    type: mongoose.Schema.Types.Mixed, // String, Object veya Array olabilir
    required: true
  },
  // İçerik tipi
  type: {
    type: String,
    enum: ['text', 'textarea', 'html', 'image', 'json', 'array'],
    default: 'text'
  },
  // Grup (organize etmek için)
  group: {
    type: String,
    enum: ['general', 'homepage', 'footer', 'header', 'contact', 'social', 'seo'],
    default: 'general'
  },
  // Açıklama
  description: {
    type: String
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

siteContentSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('SiteContent', siteContentSchema);
