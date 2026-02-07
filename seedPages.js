const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Page = require('./models/Page');
const SiteContent = require('./models/SiteContent');

dotenv.config();

const defaultPages = [
  {
    title: 'Hakkımızda',
    slug: 'hakkimizda',
    pageType: 'about',
    excerpt: 'Wooden Costumes hakkında bilgi edinin',
    content: `
      <h2>Biz Kimiz?</h2>
      <p>Wooden Costumes, 2020 yılında kurulan ve el yapımı ahşap aksesuarlar üreten bir markadır. Misyonumuz, doğanın güzelliğini modern tasarımlarla birleştirerek benzersiz ürünler sunmaktır.</p>
      
      <h2>Vizyonumuz</h2>
      <p>El yapımı ahşap aksesuarları dünya genelinde tanıtmak ve sürdürülebilir moda anlayışını yaygınlaştırmak en büyük hedefimizdir.</p>
      
      <h2>Değerlerimiz</h2>
      <ul>
        <li><strong>Kalite:</strong> Her ürünümüz titizlikle üretilir ve kalite kontrolden geçer.</li>
        <li><strong>Sürdürülebilirlik:</strong> Çevre dostu malzemeler ve üretim süreçleri kullanıyoruz.</li>
        <li><strong>Özgünlük:</strong> Her parça benzersizdir ve el işçiliğiyle üretilir.</li>
        <li><strong>Müşteri Memnuniyeti:</strong> Müşterilerimizin mutluluğu bizim önceliğimizdir.</li>
      </ul>
      
      <h2>Ekibimiz</h2>
      <p>Deneyimli ustalardan oluşan ekibimiz, geleneksel ahşap işleme tekniklerini modern tasarım anlayışıyla birleştirerek size en iyi ürünleri sunmak için çalışıyor.</p>
    `,
    metaTitle: 'Hakkımızda | Wooden Costumes',
    metaDescription: 'El yapımı ahşap aksesuarlar üreten Wooden Costumes markası hakkında bilgi edinin.',
    isActive: true,
    showInMenu: true,
    menuOrder: 1
  },
  {
    title: 'İletişim',
    slug: 'iletisim',
    pageType: 'contact',
    excerpt: 'Bizimle iletişime geçin',
    content: `
      <h2>Bize Ulaşın</h2>
      <p>Sorularınız, önerileriniz veya özel siparişleriniz için bizimle iletişime geçebilirsiniz.</p>
      
      <h3>İletişim Bilgileri</h3>
      <ul>
        <li><strong>E-posta:</strong> info@woodencostumes.com</li>
        <li><strong>Telefon:</strong> +90 555 123 45 67</li>
        <li><strong>Adres:</strong> İstanbul, Türkiye</li>
      </ul>
      
      <h3>Çalışma Saatleri</h3>
      <p>Pazartesi - Cuma: 09:00 - 18:00<br>Cumartesi: 10:00 - 14:00<br>Pazar: Kapalı</p>
      
      <h3>Sosyal Medya</h3>
      <p>Bizi sosyal medyada takip edin ve yeni ürünlerimizden ilk siz haberdar olun!</p>
    `,
    metaTitle: 'İletişim | Wooden Costumes',
    metaDescription: 'Wooden Costumes ile iletişime geçin. E-posta, telefon ve adres bilgilerimiz.',
    isActive: true,
    showInMenu: true,
    menuOrder: 2
  },
  {
    title: 'Sıkça Sorulan Sorular',
    slug: 'sss',
    pageType: 'faq',
    excerpt: 'Sıkça sorulan sorular ve cevapları',
    content: `
      <h2>Sıkça Sorulan Sorular</h2>
      
      <h3>Siparişimle ilgili</h3>
      
      <h4>Siparişimi nasıl takip edebilirim?</h4>
      <p>Siparişiniz kargoya verildiğinde size e-posta ile kargo takip numarası gönderilecektir. Ayrıca hesabınıza giriş yaparak "Siparişlerim" bölümünden de takip edebilirsiniz.</p>
      
      <h4>Sipariş iptal edebilir miyim?</h4>
      <p>Siparişiniz henüz hazırlanmaya başlanmadıysa iptal edebilirsiniz. Bunun için müşteri hizmetlerimizle iletişime geçmeniz gerekmektedir.</p>
      
      <h3>Ürünler hakkında</h3>
      
      <h4>Ürünler gerçekten el yapımı mı?</h4>
      <p>Evet! Tüm ürünlerimiz usta zanaatkarlarımız tarafından el işçiliğiyle üretilmektedir.</p>
      
      <h4>Hangi ahşap türleri kullanılıyor?</h4>
      <p>Ceviz, kiraz, meşe ve zeytin gibi kaliteli ahşap türleri kullanıyoruz. Her ürünün detaylarında kullanılan ahşap türü belirtilmektedir.</p>
      
      <h3>Kargo ve Teslimat</h3>
      
      <h4>Kargo ücretsiz mi?</h4>
      <p>500 TL ve üzeri siparişlerde kargo ücretsizdir.</p>
      
      <h4>Teslimat süresi ne kadar?</h4>
      <p>Siparişiniz 2-5 iş günü içinde teslim edilir. El yapımı özel siparişlerde bu süre uzayabilir.</p>
    `,
    metaTitle: 'SSS | Wooden Costumes',
    metaDescription: 'Wooden Costumes hakkında sıkça sorulan sorular ve cevapları.',
    isActive: true,
    showInMenu: true,
    menuOrder: 3
  },
  {
    title: 'İade Politikası',
    slug: 'iade-politikasi',
    pageType: 'returns',
    excerpt: 'İade ve değişim koşulları',
    content: `
      <h2>İade ve Değişim Politikası</h2>
      
      <h3>İade Koşulları</h3>
      <p>Ürünlerinizi, teslim aldığınız tarihten itibaren 14 gün içinde iade edebilirsiniz.</p>
      
      <h4>İade için gerekli şartlar:</h4>
      <ul>
        <li>Ürün kullanılmamış ve orijinal ambalajında olmalıdır</li>
        <li>Etiketler çıkarılmamış olmalıdır</li>
        <li>Fatura veya sipariş belgesi bulunmalıdır</li>
      </ul>
      
      <h3>İade Süreci</h3>
      <ol>
        <li>Müşteri hizmetlerimize iade talebinizi bildirin</li>
        <li>Ürünü orijinal ambalajıyla kargoya verin</li>
        <li>Ürün tarafımıza ulaştıktan sonra 3-5 iş günü içinde iade işlemi tamamlanır</li>
      </ol>
      
      <h3>Değişim</h3>
      <p>Farklı bir ürünle değişim yapmak isterseniz, iade sürecini başlatıp yeni siparişinizi ayrıca verebilirsiniz.</p>
      
      <h3>Hasarlı Ürünler</h3>
      <p>Kargo sırasında hasar gören ürünler için lütfen teslimat anında tutanak tutturun ve bizimle iletişime geçin.</p>
    `,
    metaTitle: 'İade Politikası | Wooden Costumes',
    metaDescription: 'Wooden Costumes iade ve değişim koşulları hakkında bilgi alın.',
    isActive: true,
    showInMenu: true,
    menuOrder: 4
  },
  {
    title: 'Kargo Bilgileri',
    slug: 'kargo-bilgileri',
    pageType: 'shipping',
    excerpt: 'Kargo ve teslimat bilgileri',
    content: `
      <h2>Kargo ve Teslimat</h2>
      
      <h3>Kargo Ücretleri</h3>
      <ul>
        <li><strong>500 TL ve üzeri:</strong> Ücretsiz kargo</li>
        <li><strong>500 TL altı:</strong> 49.90 TL sabit kargo ücreti</li>
      </ul>
      
      <h3>Teslimat Süreleri</h3>
      <p>Siparişleriniz genellikle 2-5 iş günü içinde teslim edilir.</p>
      <ul>
        <li>İstanbul içi: 1-2 iş günü</li>
        <li>Diğer iller: 2-5 iş günü</li>
        <li>Özel siparişler: 7-15 iş günü</li>
      </ul>
      
      <h3>Kargo Firmaları</h3>
      <p>Yurtiçi Kargo ve Aras Kargo ile çalışmaktayız.</p>
      
      <h3>Teslimat Noktası</h3>
      <p>Siparişiniz adresinize teslim edilir. Teslimat sırasında evde olmazsanız, kargo firması size ulaşarak yeniden teslimat planlar.</p>
      
      <h3>Sipariş Takibi</h3>
      <p>Siparişiniz kargoya verildiğinde size SMS ve e-posta ile bilgilendirme yapılır. Kargo takip numaranızla siparişinizi takip edebilirsiniz.</p>
    `,
    metaTitle: 'Kargo Bilgileri | Wooden Costumes',
    metaDescription: 'Wooden Costumes kargo ücretleri, teslimat süreleri ve kargo firmaları hakkında bilgi.',
    isActive: true,
    showInMenu: true,
    menuOrder: 5
  },
  {
    title: 'Gizlilik Politikası',
    slug: 'gizlilik-politikasi',
    pageType: 'privacy',
    excerpt: 'Gizlilik ve veri koruma politikamız',
    content: `
      <h2>Gizlilik Politikası</h2>
      
      <p>Bu gizlilik politikası, Wooden Costumes web sitesini kullandığınızda kişisel bilgilerinizin nasıl toplandığını, kullanıldığını ve korunduğunu açıklar.</p>
      
      <h3>Toplanan Bilgiler</h3>
      <p>Aşağıdaki bilgileri toplayabiliriz:</p>
      <ul>
        <li>Ad, soyad ve iletişim bilgileri</li>
        <li>Teslimat ve fatura adresi</li>
        <li>E-posta adresi ve telefon numarası</li>
        <li>Sipariş geçmişi</li>
      </ul>
      
      <h3>Bilgilerin Kullanımı</h3>
      <p>Topladığımız bilgileri şu amaçlarla kullanıyoruz:</p>
      <ul>
        <li>Siparişlerinizi işlemek ve teslim etmek</li>
        <li>Müşteri hizmetleri sunmak</li>
        <li>Ürün ve kampanyalar hakkında bilgilendirmek (izninizle)</li>
        <li>Web sitemizi geliştirmek</li>
      </ul>
      
      <h3>Bilgi Güvenliği</h3>
      <p>Kişisel bilgilerinizi korumak için gerekli teknik ve idari önlemleri alıyoruz. Verileriniz şifreleme teknolojileriyle korunmaktadır.</p>
      
      <h3>Çerezler</h3>
      <p>Web sitemiz, deneyiminizi geliştirmek için çerezler kullanmaktadır. Tarayıcı ayarlarınızdan çerezleri devre dışı bırakabilirsiniz.</p>
    `,
    metaTitle: 'Gizlilik Politikası | Wooden Costumes',
    metaDescription: 'Wooden Costumes gizlilik politikası ve kişisel veri koruma bilgileri.',
    isActive: true,
    showInMenu: true,
    menuOrder: 6
  },
  {
    title: 'Kullanım Koşulları',
    slug: 'kullanim-kosullari',
    pageType: 'terms',
    excerpt: 'Web sitesi kullanım koşulları',
    content: `
      <h2>Kullanım Koşulları</h2>
      
      <p>Bu web sitesini kullanarak aşağıdaki koşulları kabul etmiş sayılırsınız.</p>
      
      <h3>Genel Kurallar</h3>
      <ul>
        <li>Web sitesini yalnızca yasal amaçlarla kullanabilirsiniz</li>
        <li>Sahte veya yanıltıcı bilgi vermek yasaktır</li>
        <li>Başkalarının hesaplarını kullanmak yasaktır</li>
      </ul>
      
      <h3>Fikri Mülkiyet</h3>
      <p>Web sitesindeki tüm içerik, görseller ve tasarımlar Wooden Costumes'a aittir ve izinsiz kullanılamaz.</p>
      
      <h3>Ürün Bilgileri</h3>
      <p>Ürün bilgileri, fiyatlar ve stok durumları güncellenebilir. Olası hatalar için sorumluluk kabul etmiyoruz.</p>
      
      <h3>Sipariş ve Ödeme</h3>
      <p>Siparişinizi onayladıktan sonra bir satış sözleşmesi oluşur. Ödeme bilgileriniz güvenli şekilde işlenir.</p>
      
      <h3>Sorumluluk Sınırı</h3>
      <p>Web sitesinin kesintisiz çalışacağını garanti etmiyoruz. Teknik arızalardan kaynaklanan zararlardan sorumlu değiliz.</p>
    `,
    metaTitle: 'Kullanım Koşulları | Wooden Costumes',
    metaDescription: 'Wooden Costumes web sitesi kullanım koşulları ve şartları.',
    isActive: true,
    showInMenu: true,
    menuOrder: 7
  }
];

const defaultContents = [
  { key: 'site_name', title: 'Site Adı', value: 'Wooden Costumes', type: 'text', group: 'general' },
  { key: 'site_description', title: 'Site Açıklaması', value: 'El yapımı ahşap aksesuarlar', type: 'text', group: 'general' },
  { key: 'contact_email', title: 'İletişim E-posta', value: 'info@woodencostumes.com', type: 'text', group: 'contact' },
  { key: 'contact_phone', title: 'Telefon', value: '+90 555 123 45 67', type: 'text', group: 'contact' },
  { key: 'contact_address', title: 'Adres', value: 'İstanbul, Türkiye', type: 'text', group: 'contact' },
  { key: 'social_facebook', title: 'Facebook', value: 'https://facebook.com/woodencostumes', type: 'text', group: 'social' },
  { key: 'social_instagram', title: 'Instagram', value: 'https://instagram.com/woodencostumes', type: 'text', group: 'social' },
  { key: 'social_twitter', title: 'Twitter', value: 'https://twitter.com/woodencostumes', type: 'text', group: 'social' },
  { key: 'homepage_hero_title', title: 'Anasayfa Hero Başlık', value: 'El Yapımı Ahşap Aksesuarlar', type: 'text', group: 'homepage' },
  { key: 'homepage_hero_subtitle', title: 'Anasayfa Hero Alt Başlık', value: 'Doğanın güzelliğini tarzınıza yansıtın', type: 'text', group: 'homepage' },
  { key: 'footer_copyright', title: 'Footer Telif Hakkı', value: '© 2024 Wooden Costumes. Tüm hakları saklıdır.', type: 'text', group: 'footer' }
];

async function seedPages() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB bağlantısı başarılı');

    // Sayfaları ekle
    for (const page of defaultPages) {
      const exists = await Page.findOne({ slug: page.slug });
      if (!exists) {
        await Page.create(page);
        console.log(`Sayfa oluşturuldu: ${page.title}`);
      } else {
        console.log(`Sayfa zaten var: ${page.title}`);
      }
    }

    // Site içeriklerini ekle
    for (const content of defaultContents) {
      const exists = await SiteContent.findOne({ key: content.key });
      if (!exists) {
        await SiteContent.create(content);
        console.log(`İçerik oluşturuldu: ${content.title}`);
      } else {
        console.log(`İçerik zaten var: ${content.title}`);
      }
    }

    console.log('\nSeed işlemi tamamlandı!');
    process.exit(0);
  } catch (error) {
    console.error('Hata:', error);
    process.exit(1);
  }
}

seedPages();
