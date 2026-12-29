import { MongoClient, Collection } from 'mongodb';
import fs from 'fs';
import path from 'path';

export interface PersistedWorkspaceState {
  beingMode?: 'MK-1' | 'MK-2' | 'MK-3';
  files?: any[];
  messages?: any[];
  projects?: any[];
  gitCatalog?: any[];
  digitalTwin?: {
    digitalTwinEnabled: boolean;
    digitalTwinAutonomous: boolean;
    immortalityUnlocked: boolean;
    gen0ImprintId: string;
    willpowerQuotient: number;
  };
  updatedAt: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_STORE_PATH = path.join(DATA_DIR, 'infinity-state.json');
const DOC_ID = 'operator-default';

let mongoClient: MongoClient | null = null;
let mongoCollection: Collection<any> | null = null;
let mongoAttempted = false;

async function getMongoCollection(): Promise<Collection<any> | null> {
  if (mongoCollection) return mongoCollection;
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.startsWith('MY_')) return null;
  if (mongoAttempted && !mongoCollection) return null;

  mongoAttempted = true;
  try {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 4000 });
    await client.connect();
    const dbName = process.env.MONGODB_DB?.trim() || 'prometheus_infinity';
    const db = client.db(dbName);
    mongoClient = client;
    mongoCollection = db.collection('workspace_state');
    return mongoCollection;
  } catch (err: any) {
    console.warn('MongoDB unavailable, using local durable JSON store:', err?.message);
    mongoClient = null;
    mongoCollection = null;
    return null;
  }
}

function readLocalStore(): PersistedWorkspaceState | null {
  try {
    if (!fs.existsSync(LOCAL_STORE_PATH)) return null;
    const raw = fs.readFileSync(LOCAL_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocalStore(state: PersistedWorkspaceState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${LOCAL_STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpPath, LOCAL_STORE_PATH);
}

export async function getPersistenceBackend(): Promise<'mongodb' | 'local-file'> {
  const col = await getMongoCollection();
  return col ? 'mongodb' : 'local-file';
}

export async function loadWorkspaceState(): Promise<{
  backend: 'mongodb' | 'local-file';
  state: PersistedWorkspaceState | null;
}> {
  const col = await getMongoCollection();
  if (col) {
    const doc = await col.findOne({ _id: DOC_ID });
    if (doc) {
      const { _id, ...rest } = doc;
      return { backend: 'mongodb', state: rest as PersistedWorkspaceState };
    }
    return { backend: 'mongodb', state: null };
  }
  return { backend: 'local-file', state: readLocalStore() };
}

export async function saveWorkspaceState(
  patch: Partial<PersistedWorkspaceState>
): Promise<{
  backend: 'mongodb' | 'local-file';
  state: PersistedWorkspaceState;
}> {
  const allowed: Partial<PersistedWorkspaceState> = {};
  if (patch.beingMode === 'MK-1' || patch.beingMode === 'MK-2' || patch.beingMode === 'MK-3') {
    allowed.beingMode = patch.beingMode;
  }
  if (Array.isArray(patch.files)) allowed.files = patch.files.slice(0, 120);
  if (Array.isArray(patch.messages)) allowed.messages = patch.messages.slice(-80);
  if (Array.isArray(patch.projects)) allowed.projects = patch.projects.slice(0, 40);
  if (Array.isArray(patch.gitCatalog)) allowed.gitCatalog = patch.gitCatalog.slice(0, 50);
  if (patch.digitalTwin && typeof patch.digitalTwin === 'object') {
    allowed.digitalTwin = patch.digitalTwin;
  }

  const col = await getMongoCollection();
  if (col) {
    const existing = await col.findOne({ _id: DOC_ID });
    const next: PersistedWorkspaceState = {
      ...(existing ? { ...existing, _id: undefined } : {}),
      ...allowed,
      updatedAt: Date.now(),
    };
    delete (next as any)._id;
    await col.updateOne({ _id: DOC_ID }, { $set: next }, { upsert: true });
    return { backend: 'mongodb', state: next };
  }

  const existing = readLocalStore() || { updatedAt: Date.now() };
  const next: PersistedWorkspaceState = {
    ...existing,
    ...allowed,
    updatedAt: Date.now(),
  };
  writeLocalStore(next);
  return { backend: 'local-file', state: next };
}
