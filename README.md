# Wooden Backend API

Node.js + Express + MongoDB backend API.

## Kurulum

```bash
npm install
```

## Ortam Değişkenleri

`.env.example` dosyasını `.env` olarak kopyalayın ve değerleri güncelleyin:

```bash
cp .env.example .env
```

## Çalıştırma

```bash
# Geliştirme
npm run dev

# Production
npm start
```

## API Endpoints

- `/api/auth` - Kimlik doğrulama
- `/api/products` - Ürünler
- `/api/categories` - Kategoriler
- `/api/orders` - Siparişler
- `/api/banners` - Bannerlar
- `/api/blog` - Blog
- `/api/pages` - Statik sayfalar
- `/api/campaigns` - Kampanyalar
- `/api/site-content` - Site içeriği
- `/api/product-attributes` - Ürün özellikleri
- `/api/upload` - Dosya yükleme
- `/api/admin` - Admin işlemleri

## CORS

Frontend farklı bir domain'de çalışıyorsa CORS ayarlarını güncelleyin (`index.js`).
