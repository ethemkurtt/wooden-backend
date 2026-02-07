require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Banner = require('./models/Banner');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing data
    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Banner.deleteMany({});

    console.log('Existing data cleared');

    // Create admin user
    const adminUser = await User.create({
      name: 'Admin',
      email: 'admin@wooden.com',
      password: 'admin123',
      role: 'admin'
    });
    console.log('Admin user created: admin@wooden.com / admin123');

    // Create test user
    const testUser = await User.create({
      name: 'Test Kullanıcı',
      email: 'test@wooden.com',
      password: 'test123',
      role: 'user'
    });
    console.log('Test user created: test@wooden.com / test123');

    // Create categories one by one (to trigger pre-save hook for slug)
    const cat1 = await Category.create({
      name: 'El Yapımı',
      description: 'Özenle el yapımı benzersiz ürünler',
      image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
      order: 1
    });

    const cat2 = await Category.create({
      name: 'Ahşap Sanat',
      description: 'Doğal ahşaptan üretilen sanat eserleri',
      image: 'https://images.unsplash.com/photo-1611486212355-d276af4581c0?w=400',
      order: 2
    });

    const cat3 = await Category.create({
      name: 'Seramik',
      description: 'El yapımı seramik ürünler',
      image: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=400',
      order: 3
    });

    const cat4 = await Category.create({
      name: 'Antika',
      description: 'Özel koleksiyonlardan antika parçalar',
      image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
      order: 4
    });

    const cat5 = await Category.create({
      name: 'Takı',
      description: 'El yapımı takı ve aksesuar',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400',
      order: 5
    });

    const cat6 = await Category.create({
      name: 'Dekorasyon',
      description: 'Ev dekorasyon ürünleri',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400',
      order: 6
    });

    console.log('Categories created');

    // Create products one by one
    await Product.create({
      name: 'El Yapımı Ahşap Sunum Tepsisi',
      description: 'Ceviz ağacından özenle işlenmiş el yapımı sunum tepsisi. Her parça benzersizdir.',
      price: 450,
      salePrice: 399,
      stock: 15,
      category: cat2._id,
      images: [
        'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=800',
        'https://images.unsplash.com/photo-1611486212355-d276af4581c0?w=800'
      ],
      featured: true,
      isNew: true
    });

    await Product.create({
      name: 'Seramik Kahve Fincanı Seti',
      description: '6 adet el yapımı seramik kahve fincanı. Doğal sırlarla kaplı.',
      price: 680,
      stock: 25,
      category: cat3._id,
      images: [
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800'
      ],
      featured: true,
      isNew: true
    });

    await Product.create({
      name: 'Vintage Pirinç Masa Lambası',
      description: '1960 yapımı orijinal pirinç masa lambası. Tam çalışır durumda.',
      price: 1250,
      salePrice: 999,
      stock: 3,
      category: cat4._id,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
      ],
      featured: true
    });

    await Product.create({
      name: 'El Yapımı Deri Bileklik',
      description: 'Doğal dana derisinden üretilmiş ayarlanabilir bileklik.',
      price: 180,
      stock: 50,
      category: cat5._id,
      images: [
        'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800'
      ],
      isNew: true
    });

    await Product.create({
      name: 'Makrome Duvar Süsü',
      description: 'Pamuk ipten el yapımı makrome duvar süsü. 60x80 cm boyutlarında.',
      price: 350,
      stock: 10,
      category: cat1._id,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
      ],
      featured: true
    });

    await Product.create({
      name: 'Ahşap Kesme Tahtası',
      description: 'Zeytin ağacından doğal kesme tahtası. 40x25 cm.',
      price: 280,
      stock: 20,
      category: cat2._id,
      images: [
        'https://images.unsplash.com/photo-1611486212355-d276af4581c0?w=800'
      ],
      isNew: true
    });

    await Product.create({
      name: 'Seramik Vazo Set',
      description: '3 parça dekoratif seramik vazo seti. Modern tasarım.',
      price: 520,
      salePrice: 449,
      stock: 8,
      category: cat3._id,
      images: [
        'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=800'
      ],
      featured: true
    });

    await Product.create({
      name: 'Antika Duvar Saati',
      description: 'Orijinal 1920 yapımı mekanik duvar saati. Restore edilmiş.',
      price: 2500,
      stock: 1,
      category: cat4._id,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
      ]
    });

    await Product.create({
      name: 'El Yapımı Gümüş Kolye',
      description: '925 ayar gümüşten el yapımı kolye. Doğal taş süslemeli.',
      price: 450,
      stock: 15,
      category: cat5._id,
      images: [
        'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800'
      ],
      featured: true,
      isNew: true
    });

    await Product.create({
      name: 'Dekoratif Ahşap Raf',
      description: 'Duvar tipi dekoratif ahşap raf. 3 raflı tasarım.',
      price: 380,
      stock: 12,
      category: cat6._id,
      images: [
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800'
      ],
      isNew: true
    });

    console.log('Products created');

    // Create banners
    await Banner.create({
      title: 'El Yapımı Sanat Eserleri',
      subtitle: 'Benzersiz tasarımlar, özel koleksiyonlar',
      image: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=1600',
      link: '/urunler',
      buttonText: 'Keşfet',
      order: 1,
      position: 'hero'
    });

    await Banner.create({
      title: 'Ahşap Sanatı',
      subtitle: 'Doğanın sıcaklığını evinize taşıyın',
      image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=1600',
      link: '/kategori/ahsap-sanat',
      buttonText: 'İncele',
      order: 2,
      position: 'hero'
    });

    await Banner.create({
      title: 'Seramik Koleksiyonu',
      subtitle: 'Zanaatkarlarımızdan el yapımı seramikler',
      image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=1600',
      link: '/kategori/seramik',
      buttonText: 'Alışverişe Başla',
      order: 3,
      position: 'hero'
    });

    console.log('Banners created');

    console.log('\n✅ Seed completed successfully!');
    console.log('\nYou can now login with:');
    console.log('Admin: admin@wooden.com / admin123');
    console.log('User: test@wooden.com / test123');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedData();
