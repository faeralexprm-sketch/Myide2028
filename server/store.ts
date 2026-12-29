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

let memoryFallback: PersistedWorkspaceState | null = null;

function readLocalStore(): PersistedWorkspaceState | null {
  try {
    if (!fs.existsSync(LOCAL_STORE_PATH)) return memoryFallback;
    const raw = fs.readFileSync(LOCAL_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      memoryFallback = parsed as PersistedWorkspaceState;
      return memoryFallback;
    }
    return memoryFallback;
  } catch {
    return memoryFallback;
  }
}

function writeLocalStore(state: PersistedWorkspaceState): 'local-file' | 'memory' {
  memoryFallback = state;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${LOCAL_STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, LOCAL_STORE_PATH);
    return 'local-file';
  } catch {
    return 'memory';
  }
}

export async function getPersistenceBackend(): Promise<'local-file' | 'memory'> {
  return 'local-file';
}

export async function loadWorkspaceState(): Promise<{
  backend: 'local-file' | 'memory';
  state: PersistedWorkspaceState | null;
}> {
  return { backend: 'local-file', state: readLocalStore() };
}

export async function saveWorkspaceState(
  patch: Partial<PersistedWorkspaceState>
): Promise<{
  backend: 'local-file' | 'memory';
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

  const existing = readLocalStore() || { updatedAt: Date.now() };
  const next: PersistedWorkspaceState = {
    ...existing,
    ...allowed,
    updatedAt: Date.now(),
  };
  const backend = writeLocalStore(next);
  return { backend, state: next };
}
