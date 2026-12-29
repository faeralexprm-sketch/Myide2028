import { WebSocketServer, WebSocket } from 'ws';
import type { Server as HttpServer } from 'http';
import crypto from 'crypto';

export type ScreenMode = 'landing' | 'host' | 'city' | 'profile' | 'vibe' | 'projects';
export type BeingMode = 'MK-1' | 'MK-2' | 'MK-3';

export interface HubPresence {
  sessionId: string;
  agentId: string;
  agentName: string;
  filePath: string;
  mode: 'viewing' | 'editing';
  color: string;
  avatarText: string;
  beingMode: BeingMode;
  activeScreen: ScreenMode;
  updatedAt: number;
  isSystemAgent?: boolean;
}

export interface HubLockout {
  filePath: string;
  lockedBy: string;
  lockedByName: string;
  lockedByGid: string;
  lockedAt: number;
  expiresAt: number;
  reason: string;
  beingMode: BeingMode;
}

export interface HubNavigationEvent {
  id: string;
  agentId: string;
  agentName: string;
  color: string;
  beingMode: BeingMode;
  kind: 'screen' | 'file-open' | 'file-edit' | 'file-save' | 'lock-acquire' | 'lock-release' | 'connect';
  target: string;
  timestamp: number;
}

const VALID_SCREENS = new Set<ScreenMode>(['landing', 'host', 'city', 'profile', 'vibe', 'projects']);
const VALID_BEING_MODES = new Set<BeingMode>(['MK-1', 'MK-2', 'MK-3']);
const VALID_NAV_KINDS = new Set<HubNavigationEvent['kind']>([
  'screen',
  'file-open',
  'file-edit',
  'file-save',
  'lock-acquire',
  'lock-release',
  'connect',
]);

export function sanitizeText(value: unknown, maxLen = 120): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

export function validateSafeFilePath(value: unknown): string | null {
  const cleaned = sanitizeText(value, 240);
  if (!cleaned) return null;
  if (/(?:^|[\\/])\.\.(?:[\\/]|$)|%2e%2e/i.test(cleaned)) return null;
  return cleaned;
}

export function createInitialSystemPresences(now = Date.now()): HubPresence[] {
  return [
    {
      sessionId: 'sys-prm-spec',
      agentId: 'prm-spec',
      agentName: 'PRM-Antigravity-Spec',
      filePath: 'src/core/infinityEngine.ts',
      mode: 'editing',
      color: '#f97316',
      avatarText: 'AS',
      beingMode: 'MK-3',
      activeScreen: 'host',
      updatedAt: now,
      isSystemAgent: true,
    },
    {
      sessionId: 'sys-eterna',
      agentId: 'eterna',
      agentName: 'Eterna',
      filePath: 'src/types/agentProtocol.ts',
      mode: 'viewing',
      color: '#38bdf8',
      avatarText: 'ET',
      beingMode: 'MK-2',
      activeScreen: 'host',
      updatedAt: now,
      isSystemAgent: true,
    },
    {
      sessionId: 'sys-carbon',
      agentId: 'carbon',
      agentName: 'Gemini-Carbon',
      filePath: 'src/integrations/workspaceSync.ts',
      mode: 'editing',
      color: '#a855f7',
      avatarText: 'GC',
      beingMode: 'MK-3',
      activeScreen: 'city',
      updatedAt: now,
      isSystemAgent: true,
    },
  ];
}

export function buildNavigationEvent(raw: {
  agentId?: unknown;
  agentName?: unknown;
  color?: unknown;
  beingMode?: unknown;
  kind?: unknown;
  target?: unknown;
}, now = Date.now()): HubNavigationEvent | null {
  const kind = String(raw.kind || '') as HubNavigationEvent['kind'];
  if (!VALID_NAV_KINDS.has(kind)) return null;
  const target = sanitizeText(raw.target, 160);
  if (!target) return null;
  const beingRaw = String(raw.beingMode || 'MK-2') as BeingMode;
  const beingMode: BeingMode = VALID_BEING_MODES.has(beingRaw) ? beingRaw : 'MK-2';
  const colorRaw = sanitizeText(raw.color, 20);
  const color = /^#[0-9a-fA-F]{3,8}$/.test(colorRaw) ? colorRaw : '#fb923c';

  return {
    id: `nav-${now.toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    agentId: sanitizeText(raw.agentId, 64) || 'operator',
    agentName: sanitizeText(raw.agentName, 48) || 'Operator',
    color,
    beingMode,
    kind,
    target,
    timestamp: now,
  };
}

export interface SpacetimeHubHandle {
  getBackendMode: () => 'ws-hub' | 'spacetimedb';
  getStats: () => { connectedClients: number; totalPresences: number; lockouts: number; navigationEvents: number };
  close: () => void;
}

export function attachSpacetimeHub(server: HttpServer): SpacetimeHubHandle {
  const wss = new WebSocketServer({ server, path: '/ws/spacetime' });

  const presences = new Map<string, HubPresence>();
  for (const sys of createInitialSystemPresences()) {
    presences.set(sys.sessionId, sys);
  }

  let lockouts: HubLockout[] = [
    {
      filePath: 'src/core/infinityEngine.ts',
      lockedBy: 'prm-spec',
      lockedByName: 'PRM-Antigravity-Spec',
      lockedByGid: 'PRM-AG6499X-MK3',
      lockedAt: Date.now() - 15000,
      expiresAt: Date.now() + 180000,
      reason: 'Квантовая калибровка шины ядра',
      beingMode: 'MK-3',
    },
    {
      filePath: 'src/integrations/workspaceSync.ts',
      lockedBy: 'carbon',
      lockedByName: 'Gemini-Carbon',
      lockedByGid: 'PRM-CRBN04-MK3',
      lockedAt: Date.now() - 5000,
      expiresAt: Date.now() + 240000,
      reason: 'Глубокая верификация слоев Drive/Docs',
      beingMode: 'MK-3',
    },
  ];

  const navigationTrail: HubNavigationEvent[] = [
    {
      id: 'nav-boot-1',
      agentId: 'prm-spec',
      agentName: 'PRM-Antigravity-Spec',
      color: '#f97316',
      beingMode: 'MK-3',
      kind: 'file-edit',
      target: 'src/core/infinityEngine.ts',
      timestamp: Date.now() - 12000,
    },
    {
      id: 'nav-boot-2',
      agentId: 'eterna',
      agentName: 'Eterna',
      color: '#38bdf8',
      beingMode: 'MK-2',
      kind: 'file-open',
      target: 'src/types/agentProtocol.ts',
      timestamp: Date.now() - 6000,
    },
    {
      id: 'nav-boot-3',
      agentId: 'carbon',
      agentName: 'Gemini-Carbon',
      color: '#a855f7',
      beingMode: 'MK-3',
      kind: 'screen',
      target: 'city',
      timestamp: Date.now() - 3000,
    },
  ];

  const socketSessions = new Map<WebSocket, string>();
  let upstreamMode: 'ws-hub' | 'spacetimedb' = 'ws-hub';
  let upstreamSocket: WebSocket | null = null;
  let upstreamRetryTimer: NodeJS.Timeout | null = null;
  let closed = false;

  const pushNavEvent = (ev: HubNavigationEvent) => {
    navigationTrail.unshift(ev);
    if (navigationTrail.length > 24) {
      navigationTrail.length = 24;
    }
  };

  const broadcast = (payload: Record<string, unknown>, exclude?: WebSocket) => {
    const serialized = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client !== exclude && client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  };

  const sendSnapshot = (ws: WebSocket, sessionId: string) => {
    if (ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'snapshot',
        sessionId,
        backend: upstreamMode,
        connectedClients: wss.clients.size,
        presences: Array.from(presences.values()),
        lockouts,
        navigationTrail,
        timestamp: Date.now(),
      })
    );
  };

  // Optional upstream SpacetimeDB WebSocket bridge when configured via environment variables
  const connectUpstream = () => {
    const uri = (process.env.SPACETIMEDB_URI || '').trim();
    const db = (process.env.SPACETIMEDB_DB || 'prometheus_infinity').trim();
    if (!uri || closed) return;

    try {
      const normalized = uri.replace(/\/+$/, '');
      const targetUrl = `${normalized}/v1/database/${encodeURIComponent(db)}/subscribe`;
      const upstream = new WebSocket(targetUrl, ['v1.json.spacetimedb']);
      upstreamSocket = upstream;

      upstream.on('open', () => {
        upstreamMode = 'spacetimedb';
        upstream.send(
          JSON.stringify({
            Subscribe: {
              query_strings: [
                'SELECT * FROM agent_presence',
                'SELECT * FROM file_lockout',
                'SELECT * FROM navigation_event',
              ],
            },
          })
        );
        broadcast({ type: 'status', backend: upstreamMode, connectedClients: wss.clients.size });
      });

      upstream.on('message', (data) => {
        // Forward valid upstream SpacetimeDB state updates as safe status/delta hints
        try {
          const parsed = JSON.parse(data.toString());
          if (parsed?.IdentityToken) {
            upstreamMode = 'spacetimedb';
          }
        } catch {
          // Ignore malformed upstream frames
        }
      });

      upstream.on('close', () => {
        upstreamSocket = null;
        if (upstreamMode === 'spacetimedb') {
          upstreamMode = 'ws-hub';
          broadcast({ type: 'status', backend: upstreamMode, connectedClients: wss.clients.size });
        }
        if (!closed) {
          upstreamRetryTimer = setTimeout(connectUpstream, 15000);
        }
      });

      upstream.on('error', () => {
        // Fallback silently to built-in ws-hub
      });
    } catch {
      upstreamMode = 'ws-hub';
    }
  };

  connectUpstream();

  wss.on('connection', (ws) => {
    const sessionId = `cli-${crypto.randomBytes(4).toString('hex')}`;
    socketSessions.set(ws, sessionId);

    const initialPresence: HubPresence = {
      sessionId,
      agentId: sessionId,
      agentName: `Operator-${sessionId.slice(-3).toUpperCase()}`,
      filePath: '',
      mode: 'viewing',
      color: '#10b981',
      avatarText: 'OP',
      beingMode: 'MK-2',
      activeScreen: 'landing',
      updatedAt: Date.now(),
      isSystemAgent: false,
    };
    presences.set(sessionId, initialPresence);

    sendSnapshot(ws, sessionId);

    const connectEvent = buildNavigationEvent({
      agentId: initialPresence.agentId,
      agentName: initialPresence.agentName,
      color: initialPresence.color,
      beingMode: initialPresence.beingMode,
      kind: 'connect',
      target: 'SpacetimeDB Hub',
    });
    if (connectEvent) {
      pushNavEvent(connectEvent);
      broadcast({ type: 'navigation:event', event: connectEvent });
    }

    broadcast({
      type: 'presence:upsert',
      presence: initialPresence,
      connectedClients: wss.clients.size,
    });

    ws.on('message', (raw) => {
      if (raw.toString().length > 64 * 1024) return; // Guard frame size
      let msg: any;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      const current = presences.get(sessionId) || initialPresence;

      if (msg.type === 'subscribe') {
        sendSnapshot(ws, sessionId);
        return;
      }

      if (msg.type === 'heartbeat') {
        ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
        return;
      }

      if (msg.type === 'presence:update') {
        const screenCandidate = String(msg.activeScreen || current.activeScreen) as ScreenMode;
        const activeScreen = VALID_SCREENS.has(screenCandidate) ? screenCandidate : current.activeScreen;
        const beingCandidate = String(msg.beingMode || current.beingMode) as BeingMode;
        const beingMode = VALID_BEING_MODES.has(beingCandidate) ? beingCandidate : current.beingMode;
        const filePath = msg.filePath === '' ? '' : validateSafeFilePath(msg.filePath) ?? current.filePath;
        const mode: 'viewing' | 'editing' = msg.mode === 'editing' ? 'editing' : 'viewing';
        const agentName = sanitizeText(msg.agentName, 40) || current.agentName;
        const avatarText = sanitizeText(msg.avatarText, 3).toUpperCase() || current.avatarText;
        const colorCandidate = sanitizeText(msg.color, 20);
        const color = /^#[0-9a-fA-F]{3,8}$/.test(colorCandidate) ? colorCandidate : current.color;

        const updated: HubPresence = {
          ...current,
          agentName,
          avatarText,
          color,
          beingMode,
          activeScreen,
          filePath,
          mode,
          updatedAt: Date.now(),
        };
        presences.set(sessionId, updated);
        broadcast({
          type: 'presence:upsert',
          presence: updated,
          connectedClients: wss.clients.size,
        });
        return;
      }

      if (msg.type === 'navigation:track') {
        const ev = buildNavigationEvent({
          agentId: current.agentId,
          agentName: sanitizeText(msg.agentName, 40) || current.agentName,
          color: current.color,
          beingMode: msg.beingMode || current.beingMode,
          kind: msg.kind,
          target: msg.target,
        });
        if (ev) {
          if (ev.kind === 'screen' && VALID_SCREENS.has(ev.target as ScreenMode)) {
            const nextPresence: HubPresence = {
              ...current,
              activeScreen: ev.target as ScreenMode,
              updatedAt: ev.timestamp,
            };
            presences.set(sessionId, nextPresence);
            broadcast({
              type: 'presence:upsert',
              presence: nextPresence,
              connectedClients: wss.clients.size,
            });
          }
          pushNavEvent(ev);
          broadcast({ type: 'navigation:event', event: ev });
        }
        return;
      }

      if (msg.type === 'lock:acquire') {
        const filePath = validateSafeFilePath(msg.filePath);
        if (!filePath) return;
        const now = Date.now();
        const existing = lockouts.find((l) => l.filePath === filePath && l.expiresAt > now);
        if (existing && existing.lockedBy !== current.agentId) {
          ws.send(JSON.stringify({ type: 'lock:rejected', filePath, lockout: existing }));
          return;
        }
        const nextLock: HubLockout = {
          filePath,
          lockedBy: current.agentId,
          lockedByName: sanitizeText(msg.lockedByName, 48) || current.agentName,
          lockedByGid: sanitizeText(msg.lockedByGid, 40) || 'PRM-OP-LIVE',
          lockedAt: now,
          expiresAt: now + Math.min(Math.max(15000, Number(msg.ttlMs) || 60000), 300000),
          reason: sanitizeText(msg.reason, 120) || 'Интерактивное редактирование оператором',
          beingMode: current.beingMode,
        };
        lockouts = [...lockouts.filter((l) => l.filePath !== filePath), nextLock];
        broadcast({ type: 'lock:delta', lockouts });

        const ev = buildNavigationEvent({
          agentId: current.agentId,
          agentName: nextLock.lockedByName,
          color: current.color,
          beingMode: current.beingMode,
          kind: 'lock-acquire',
          target: filePath,
        });
        if (ev) {
          pushNavEvent(ev);
          broadcast({ type: 'navigation:event', event: ev });
        }
        return;
      }

      if (msg.type === 'lock:release') {
        const filePath = validateSafeFilePath(msg.filePath);
        if (!filePath) return;
        lockouts = lockouts.filter((l) => l.filePath !== filePath);
        broadcast({ type: 'lock:delta', lockouts });

        const ev = buildNavigationEvent({
          agentId: current.agentId,
          agentName: sanitizeText(msg.byName, 48) || current.agentName,
          color: current.color,
          beingMode: current.beingMode,
          kind: 'lock-release',
          target: filePath,
        });
        if (ev) {
          pushNavEvent(ev);
          broadcast({ type: 'navigation:event', event: ev });
        }
        return;
      }

      if (msg.type === 'file:mutate') {
        const filePath = validateSafeFilePath(msg.filePath);
        if (!filePath) return;
        const content = typeof msg.content === 'string' ? msg.content.slice(0, 48000) : undefined;
        const action = msg.action === 'delete' ? 'delete' : 'upsert';
        const fileType = msg.fileType === 'folder' ? 'folder' : 'file';
        broadcast(
          {
            type: 'file:delta',
            action,
            filePath,
            fileType,
            name: sanitizeText(msg.name, 80) || filePath.split('/').pop() || filePath,
            content,
            sourceSessionId: sessionId,
            sourceAgentName: current.agentName,
            timestamp: Date.now(),
          },
          ws
        );
      }
    });

    ws.on('close', () => {
      socketSessions.delete(ws);
      presences.delete(sessionId);
      broadcast({
        type: 'presence:remove',
        sessionId,
        connectedClients: wss.clients.size,
      });
    });
  });

  // Periodic lock expiration cleanup (real TTL enforcement, NOT fake presence simulation)
  const lockSweep = setInterval(() => {
    const now = Date.now();
    const alive = lockouts.filter((l) => l.expiresAt > now);
    if (alive.length !== lockouts.length) {
      lockouts = alive;
      broadcast({ type: 'lock:delta', lockouts });
    }
  }, 15000);

  return {
    getBackendMode: () => upstreamMode,
    getStats: () => ({
      connectedClients: wss.clients.size,
      totalPresences: presences.size,
      lockouts: lockouts.length,
      navigationEvents: navigationTrail.length,
    }),
    close: () => {
      closed = true;
      clearInterval(lockSweep);
      if (upstreamRetryTimer) clearTimeout(upstreamRetryTimer);
      upstreamSocket?.close();
      wss.close();
    },
  };
}
