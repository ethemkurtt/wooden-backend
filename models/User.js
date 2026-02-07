const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Teslimat adresi şeması
const addressSchema = new mongoose.Schema({
  title: { type: String, required: true }, // Ev, İş vs.
  fullName: { type: String, required: true },
  phone: { type: String, required: true },
  city: { type: String, required: true },
  district: { type: String, required: true },
  neighborhood: { type: String }, // Mahalle
  address: { type: String, required: true },
  postalCode: { type: String },
  isDefault: { type: Boolean, default: false }
});

// Fatura adresi şeması
const billingAddressSchema = new mongoose.Schema({
  type: { 
    type: String, 
    enum: ['individual', 'corporate'], // Bireysel veya Kurumsal
    default: 'individual' 
  },
  // Bireysel fatura
  fullName: { type: String },
  tcNo: { type: String }, // TC Kimlik No
  // Kurumsal fatura
  companyName: { type: String },
  taxOffice: { type: String }, // Vergi Dairesi
  taxNumber: { type: String }, // Vergi No
  // Ortak alanlar
  phone: { type: String },
  city: { type: String },
  district: { type: String },
  address: { type: String },
  postalCode: { type: String },
  // Teslimat adresiyle aynı mı
  sameAsDelivery: { type: Boolean, default: true },
  isDefault: { type: Boolean, default: false }
});

const userSchema = new mongoose.Schema({
  // Temel bilgiler
  name: {
    type: String,
    required: [true, 'İsim gerekli']
  },
  surname: {
    type: String
  },
  email: {
    type: String,
    required: [true, 'Email gerekli'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Geçerli bir email girin']
  },
  password: {
    type: String,
    required: [true, 'Şifre gerekli'],
    minlength: 6,
    select: false
  },
  // Kişisel bilgiler
  phone: {
    type: String
  },
  tcNo: {
    type: String // TC Kimlik No (11 haneli)
  },
  birthDate: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say']
  },
  // Rol
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  // Adresler
  addresses: [addressSchema],
  billingAddresses: [billingAddressSchema],
  // Favoriler
  favorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  // Kullanılan kampanyalar
  usedCampaigns: [{
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign'
    },
    usedAt: {
      type: Date,
      default: Date.now
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    }
  }],
  // Email doğrulama
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpire: Date,
  // Şifre sıfırlama
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  // Pazarlama tercihleri
  marketingConsent: {
    email: { type: Boolean, default: false },
    sms: { type: Boolean, default: false },
    push: { type: Boolean, default: false }
  },
  // Son giriş
  lastLogin: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Şifre hashleme
userSchema.pre('save', async function() {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Şifre karşılaştırma
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
