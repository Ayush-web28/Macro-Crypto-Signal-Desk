import { promises as fs } from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';
import type { BriefingReport } from '@/types';
import { validateBriefingPayload } from './validation';

const LOCAL_DATA_DIR = path.join(process.cwd(), '.data');
const LOCAL_BRIEFINGS_FILE = path.join(LOCAL_DATA_DIR, 'briefings.json');

export type StorageBackend = 'mongodb-atlas' | 'local-json';

declare global {
  var __mcsdMongoClientPromise: Promise<MongoClient> | undefined;
}

function getMongoUri(): string | null {
  const uri = process.env.MONGODB_URI?.trim();
  return uri && uri.length > 0 ? uri : null;
}

function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || 'macro_crypto_signal_desk';
}

async function getMongoCollection() {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }

  if (!globalThis.__mcsdMongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    globalThis.__mcsdMongoClientPromise = client.connect();
  }

  const client = await globalThis.__mcsdMongoClientPromise;
  const db = client.db(getMongoDbName());
  const collection = db.collection<BriefingReport>('briefings');
  await collection.createIndex({ generatedAt: -1 });
  await collection.createIndex({ id: 1 }, { unique: true });
  return collection;
}

async function readLocalBriefings(): Promise<BriefingReport[]> {
  try {
    const raw = await fs.readFile(LOCAL_BRIEFINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BriefingReport[]) : [];
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

async function writeLocalBriefings(items: BriefingReport[]): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(LOCAL_BRIEFINGS_FILE, JSON.stringify(items, null, 2), 'utf8');
}

export async function saveBriefing(
  briefing: BriefingReport
): Promise<{ briefing: BriefingReport; backend: StorageBackend }> {
  const check = validateBriefingPayload(briefing);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid briefing payload');
  }

  if (getMongoUri()) {
    const col = await getMongoCollection();
    await col.updateOne(
      { id: briefing.id },
      { $set: briefing },
      { upsert: true }
    );
    return { briefing, backend: 'mongodb-atlas' };
  }

  const existing = await readLocalBriefings();
  const filtered = existing.filter((item) => item.id !== briefing.id);
  const updated = [briefing, ...filtered]
    .sort((a, b) => Date.parse(b.generatedAt) - Date.parse(a.generatedAt))
    .slice(0, 50);

  await writeLocalBriefings(updated);
  return { briefing, backend: 'local-json' };
}

export async function listLatestBriefings(
  limit = 10
): Promise<{ items: BriefingReport[]; backend: StorageBackend }> {
  const safeLimit = Math.max(1, Math.min(limit, 25));

  if (getMongoUri()) {
    const col = await getMongoCollection();
    const docs = await col
      .find({}, { projection: { _id: 0 } })
      .sort({ generatedAt: -1 })
      .limit(safeLimit)
      .toArray();
    return { items: docs as BriefingReport[], backend: 'mongodb-atlas' };
  }

  const existing = await readLocalBriefings();
  const sorted = [...existing]
    .sort((a, b) => Date.parse(b.generatedAt) - Date.parse(a.generatedAt))
    .slice(0, safeLimit);

  return { items: sorted, backend: 'local-json' };
}

export async function getLatestBriefing(): Promise<BriefingReport | null> {
  const { items } = await listLatestBriefings(1);
  return items[0] ?? null;
}

export async function getBriefingById(
  id: string
): Promise<{ item: BriefingReport | null; backend: StorageBackend }> {
  if (!id || typeof id !== 'string') {
    return { item: null, backend: getMongoUri() ? 'mongodb-atlas' : 'local-json' };
  }

  if (getMongoUri()) {
    const col = await getMongoCollection();
    const doc = await col.findOne({ id }, { projection: { _id: 0 } });
    return { item: (doc as BriefingReport | null) ?? null, backend: 'mongodb-atlas' };
  }

  const existing = await readLocalBriefings();
  const match = existing.find((b) => b.id === id) ?? null;
  return { item: match, backend: 'local-json' };
}
