#!/usr/bin/env python3
"""Excel'den MongoDB'ye ürün ve kategori aktarım scripti"""

import openpyxl
import re
import unicodedata
from datetime import datetime
from pymongo import MongoClient
from bson import ObjectId

# MongoDB bağlantısı
MONGO_URI = "mongodb+srv://elder:Ethem61.@woodencostumes.7muao1i.mongodb.net/wooden?retryWrites=true&w=majority&appName=woodencostumes"

def generate_slug(text):
    """Türkçe karakterleri de destekleyen slug üretici"""
    if not text:
        return ""
    text = text.lower().strip()
    # Türkçe karakter dönüşümleri
    tr_map = {
        'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
        'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u'
    }
    for tr_char, en_char in tr_map.items():
        text = text.replace(tr_char, en_char)
    # Unicode normalizasyonu
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode('ascii')
    # Alfanumerik olmayan karakterleri tire ile değiştir
    text = re.sub(r'[^a-z0-9]+', '-', text)
    text = re.sub(r'-+', '-', text)
    text = text.strip('-')
    return text

def main():
    print("MongoDB'ye bağlanılıyor...")
    client = MongoClient(MONGO_URI)
    db = client['wooden']
    
    # Test bağlantısı
    db.command('ping')
    print("✓ MongoDB bağlantısı başarılı")
    
    # Excel'i oku
    print("\nExcel dosyası okunuyor...")
    wb = openpyxl.load_workbook('web_import_hazir.xlsx')
    ws = wb['Sheet1']
    
    rows = list(ws.iter_rows(min_row=2, values_only=True))
    print(f"✓ {len(rows)} satır okundu")
    
    # ===== KATEGORİLER =====
    print("\n--- Kategoriler oluşturuluyor ---")
    
    # Benzersiz kategorileri topla
    category_names = set()
    for row in rows:
        if row[3]:  # Kategorisi sütunu
            category_names.add(row[3].strip())
    
    # Mevcut kategorileri kontrol et
    existing_cats = {cat['name']: cat for cat in db.categories.find()}
    print(f"Mevcut kategori sayısı: {len(existing_cats)}")
    
    category_map = {}  # isim -> ObjectId eşlemesi
    
    for i, cat_name in enumerate(sorted(category_names), 1):
        if cat_name in existing_cats:
            category_map[cat_name] = existing_cats[cat_name]['_id']
            print(f"  [{i}] {cat_name} - zaten mevcut")
        else:
            cat_doc = {
                'name': cat_name,
                'slug': generate_slug(cat_name),
                'description': '',
                'image': '',
                'isActive': True,
                'order': i,
                'createdAt': datetime.utcnow(),
                'updatedAt': datetime.utcnow()
            }
            result = db.categories.insert_one(cat_doc)
            category_map[cat_name] = result.inserted_id
            print(f"  [{i}] {cat_name} - eklendi (slug: {cat_doc['slug']})")
    
    print(f"\n✓ Toplam {len(category_map)} kategori hazır")
    
    # ===== ÜRÜNLER =====
    print("\n--- Ürünler oluşturuluyor ---")
    
    products = []
    skipped = 0
    slug_counter = {}  # Aynı slug'dan birden fazla olmasını engelle
    
    for idx, row in enumerate(rows, 1):
        urun_kodu = row[0]     # Ürün Kodu
        stok_kodu = row[1]     # Stok Kodu
        urun_adi = row[2]      # Ürün Adı
        kategori = row[3]      # Kategorisi
        alt_kategori = row[4]  # Alt Kategorisi
        marka = row[5]         # Marka
        fiyat = row[6]         # Fiyatı
        indirimli = row[7]     # İndirimli Fiyat
        stok = row[8]          # Stok
        vergi = row[9]         # Vergi Oranı
        min_siparis = row[10]  # Minimum Sipariş
        max_siparis = row[11]  # Maksimum Sipariş
        stok_uyari = row[12]   # Stok Uyarı Limiti
        aciklama = row[13]     # Açıklama
        yeni_urun = row[14]    # Yeni Ürün Etiketi
        anasayfa = row[15]     # Anasayfada Göster
        durum = row[16]        # Aktif/Pasif
        ucretsiz_kargo = row[17]  # Ücretsiz Kargo
        ozel_kargo = row[18]     # Özel Ücretsiz Kargo
        meta_baslik = row[19]    # Google Meta Başlık
        meta_aciklama = row[20]  # Google Meta Açıklama
        gorsel1 = row[21]        # Görsel
        gorsel2 = row[22]        # Görsel 2
        gorsel3 = row[23]        # Görsel 3
        
        if not urun_adi:
            skipped += 1
            continue
        
        # Slug oluştur
        base_slug = generate_slug(urun_adi)
        if not base_slug:
            base_slug = f"urun-{idx}"
        
        # Benzersiz slug yap
        if base_slug in slug_counter:
            slug_counter[base_slug] += 1
            slug = f"{base_slug}-{slug_counter[base_slug]}"
        else:
            slug_counter[base_slug] = 0
            slug = base_slug
        
        # Görselleri topla
        images = []
        for img in [gorsel1, gorsel2, gorsel3]:
            if img and str(img).strip():
                images.append(str(img).strip())
        
        # Açıklamayı düzenle (noktalı virgülle ayrılmış satırları birleştir)
        desc_text = ''
        if aciklama:
            desc_parts = str(aciklama).split(';')
            desc_text = '\n'.join(part.strip() for part in desc_parts if part.strip())
        
        # Fiyat kontrolü
        price = float(fiyat) if fiyat else 0
        sale_price = float(indirimli) if indirimli else None
        
        # İndirimli fiyat normal fiyatla aynıysa, indirim yok demektir
        if sale_price and sale_price >= price:
            sale_price = None
        
        # Kategori ObjectId
        cat_id = category_map.get(kategori.strip()) if kategori else None
        
        product_doc = {
            'name': urun_adi.strip(),
            'slug': slug,
            'sku': str(stok_kodu).strip() if stok_kodu else str(urun_kodu).strip() if urun_kodu else '',
            'productCode': str(urun_kodu).strip() if urun_kodu else '',
            'description': desc_text,
            'price': price,
            'images': images,
            'category': cat_id,
            'brand': str(marka).strip() if marka else 'WOODEN COSTUMES',
            'stock': int(stok) if stok else 0,
            'taxRate': int(vergi) if vergi else 0,
            'minOrderQty': int(min_siparis) if min_siparis else 1,
            'maxOrderQty': int(max_siparis) if max_siparis else None,
            'stockWarningLimit': int(stok_uyari) if stok_uyari else None,
            'isActive': str(durum).strip().lower() == 'aktif' if durum else True,
            'isNew': bool(yeni_urun),
            'featured': bool(anasayfa),
            'freeShipping': bool(ucretsiz_kargo),
            'metaTitle': str(meta_baslik).strip() if meta_baslik else '',
            'metaDescription': str(meta_aciklama).strip() if meta_aciklama else '',
            'views': 0,
            'rating': 0,
            'numReviews': 0,
            'reviews': [],
            'productAttributes': [],
            'createdAt': datetime.utcnow(),
            'updatedAt': datetime.utcnow()
        }
        
        # Sale price sadece gerçekten indirim varsa ekle
        if sale_price:
            product_doc['salePrice'] = sale_price
        
        products.append(product_doc)
    
    print(f"✓ {len(products)} ürün hazırlandı ({skipped} satır atlandı)")
    
    # Mevcut ürünleri kontrol et
    existing_count = db.products.count_documents({})
    print(f"Mevcut ürün sayısı: {existing_count}")
    
    if existing_count > 0:
        print("⚠ Mevcut ürünler temizleniyor...")
        db.products.delete_many({})
        print("✓ Mevcut ürünler silindi")
    
    # Toplu ekleme
    if products:
        result = db.products.insert_many(products)
        print(f"\n✓✓✓ {len(result.inserted_ids)} ürün MongoDB'ye başarıyla eklendi! ✓✓✓")
    
    # Özet
    print(f"\n{'='*50}")
    print(f"AKTARIM ÖZETİ")
    print(f"{'='*50}")
    print(f"Kategoriler: {db.categories.count_documents({})}")
    print(f"Ürünler: {db.products.count_documents({})}")
    print(f"Aktif ürünler: {db.products.count_documents({'isActive': True})}")
    print(f"Görsel sayısı: {sum(len(p['images']) for p in products)}")
    
    # Kategori bazında ürün dağılımı
    print(f"\nKategori bazında ürün dağılımı:")
    pipeline = [
        {'$lookup': {'from': 'categories', 'localField': 'category', 'foreignField': '_id', 'as': 'cat'}},
        {'$unwind': '$cat'},
        {'$group': {'_id': '$cat.name', 'count': {'$sum': 1}}},
        {'$sort': {'count': -1}}
    ]
    for item in db.products.aggregate(pipeline):
        print(f"  {item['_id']}: {item['count']} ürün")
    
    client.close()
    print("\n✓ Bağlantı kapatıldı. İşlem tamamlandı!")

if __name__ == '__main__':
    main()
