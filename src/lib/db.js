import { MongoClient } from 'mongodb';

/**
 * Her request için yeni MongoDB bağlantısı oluşturur.
 * Workers ortamında TCP soketleri idle'da kapatıldığı için
 * cache yerine taze bağlantı daha güvenilirdir.
 */
export async function getDb(mongoUri) {
  const client = new MongoClient(mongoUri, {
    maxPoolSize: 1,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 15000,
    serverMonitoringMode: 'poll',
    heartbeatFrequencyMS: 30000,
  });

  await client.connect();
  const db = client.db();

  // Cleanup fonksiyonu - request bitince bağlantıyı kapat
  db._client = client;
  return db;
}

export function closeDb(db) {
  if (db && db._client) {
    try { db._client.close(true); } catch {}
  }
}
