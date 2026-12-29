import {
  AgentSessionPresence,
  BeingMode,
  FileLockout,
  NavigationEvent,
  ScreenMode,
  SpacetimeConnectionStatus,
} from '../types/infinity';

export interface FileDeltaPayload {
  action: 'upsert' | 'delete';
  filePath: string;
  fileType: 'file' | 'folder';
  name: string;
  content?: string;
  sourceSessionId: string;
  sourceAgentName: string;
  timestamp: number;
}

export interface SpacetimeSnapshotState {
  status: SpacetimeConnectionStatus;
  sessionId: string | null;
  connectedClients: number;
  presences: AgentSessionPresence[];
  lockouts: FileLockout[];
  navigationTrail: NavigationEvent[];
}

type StateListener = (state: SpacetimeSnapshotState) => void;
type FileDeltaListener = (delta: FileDeltaPayload) => void;

const MAX_RECONNECT_DELAY_MS = 10000;

class SpacetimeClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private reconnectAttempt = 0;
  private shouldRun = false;
  private pendingQueue: string[] = [];

  private state: SpacetimeSnapshotState = {
    status: 'offline',
    sessionId: null,
    connectedClients: 0,
    presences: [],
    lockouts: [],
    navigationTrail: [],
  };

  private stateListeners = new Set<StateListener>();
  private fileDeltaListeners = new Set<FileDeltaListener>();

  public getState(): SpacetimeSnapshotState {
    return this.state;
  }

  public subscribe(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.state);
    this.start();
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public onFileDelta(listener: FileDeltaListener): () => void {
    this.fileDeltaListeners.add(listener);
    this.start();
    return () => {
      this.fileDeltaListeners.delete(listener);
    };
  }

  public start() {
    if (this.shouldRun || typeof window === 'undefined') return;
    this.shouldRun = true;
    this.connect();
  }

  public stop() {
    this.shouldRun = false;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.updateState({ status: 'offline' });
  }

  private emit() {
    for (const listener of this.stateListeners) {
      listener(this.state);
    }
  }

  private updateState(patch: Partial<SpacetimeSnapshotState>) {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  private getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws/spacetime`;
  }

  private connect() {
    if (!this.shouldRun || this.ws) return;
    this.updateState({ status: 'connecting' });

    let socket: WebSocket;
    try {
      socket = new WebSocket(this.getWsUrl());
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws = socket;

    socket.onopen = () => {
      this.reconnectAttempt = 0;
      socket.send(JSON.stringify({ type: 'subscribe' }));
      while (this.pendingQueue.length > 0 && socket.readyState === WebSocket.OPEN) {
        const queued = this.pendingQueue.shift();
        if (queued) socket.send(queued);
      }
      if (this.heartbeatTimer) window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = window.setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'heartbeat' }));
        }
      }, 20000);
    };

    socket.onmessage = (event) => {
      let msg: any;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'snapshot') {
        this.updateState({
          status: msg.backend === 'spacetimedb' ? 'spacetimedb' : 'ws-hub',
          sessionId: msg.sessionId || this.state.sessionId,
          connectedClients: Number(msg.connectedClients) || 1,
          presences: Array.isArray(msg.presences) ? msg.presences : [],
          lockouts: Array.isArray(msg.lockouts) ? msg.lockouts : [],
          navigationTrail: Array.isArray(msg.navigationTrail) ? msg.navigationTrail : [],
        });
        return;
      }

      if (msg.type === 'status') {
        this.updateState({
          status: msg.backend === 'spacetimedb' ? 'spacetimedb' : 'ws-hub',
          connectedClients: Number(msg.connectedClients) || this.state.connectedClients,
        });
        return;
      }

      if (msg.type === 'presence:upsert' && msg.presence) {
        const incoming: AgentSessionPresence = msg.presence;
        const next = [
          ...this.state.presences.filter((p) => p.sessionId !== incoming.sessionId),
          incoming,
        ];
        this.updateState({
          presences: next,
          connectedClients: Number(msg.connectedClients) || this.state.connectedClients,
        });
        return;
      }

      if (msg.type === 'presence:remove' && msg.sessionId) {
        this.updateState({
          presences: this.state.presences.filter((p) => p.sessionId !== msg.sessionId),
          connectedClients: Number(msg.connectedClients) || this.state.connectedClients,
        });
        return;
      }

      if (msg.type === 'lock:delta' && Array.isArray(msg.lockouts)) {
        this.updateState({ lockouts: msg.lockouts });
        return;
      }

      if (msg.type === 'navigation:event' && msg.event) {
        const nextTrail = [msg.event as NavigationEvent, ...this.state.navigationTrail.filter((e) => e.id !== msg.event.id)].slice(0, 24);
        this.updateState({ navigationTrail: nextTrail });
        return;
      }

      if (msg.type === 'file:delta' && msg.filePath) {
        const delta: FileDeltaPayload = {
          action: msg.action === 'delete' ? 'delete' : 'upsert',
          filePath: String(msg.filePath),
          fileType: msg.fileType === 'folder' ? 'folder' : 'file',
          name: String(msg.name || msg.filePath.split('/').pop() || msg.filePath),
          content: typeof msg.content === 'string' ? msg.content : undefined,
          sourceSessionId: String(msg.sourceSessionId || ''),
          sourceAgentName: String(msg.sourceAgentName || 'Agent'),
          timestamp: Number(msg.timestamp) || Date.now(),
        };
        for (const cb of this.fileDeltaListeners) {
          cb(delta);
        }
      }
    };

    socket.onclose = () => {
      if (this.heartbeatTimer) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      this.ws = null;
      this.updateState({ status: 'offline' });
      this.scheduleReconnect();
    };

    socket.onerror = () => {
      // onclose handles reconnect
    };
  }

  private scheduleReconnect() {
    if (!this.shouldRun || this.reconnectTimer) return;
    const delay = Math.min(1000 * Math.pow(1.6, this.reconnectAttempt), MAX_RECONNECT_DELAY_MS);
    this.reconnectAttempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private sendRaw(payload: Record<string, unknown>) {
    const serialized = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(serialized);
    } else if (this.pendingQueue.length < 25) {
      this.pendingQueue.push(serialized);
      this.start();
    }
  }

  public sendPresence(payload: {
    agentName?: string;
    avatarText?: string;
    color?: string;
    beingMode?: BeingMode;
    activeScreen?: ScreenMode;
    filePath?: string;
    mode?: 'viewing' | 'editing';
  }) {
    this.sendRaw({ type: 'presence:update', ...payload });
  }

  public sendNavigation(payload: {
    kind: NavigationEvent['kind'];
    target: string;
    beingMode?: BeingMode;
    agentName?: string;
  }) {
    this.sendRaw({ type: 'navigation:track', ...payload });
  }

  public sendLockAcquire(payload: {
    filePath: string;
    lockedByName?: string;
    lockedByGid?: string;
    reason?: string;
    ttlMs?: number;
  }) {
    this.sendRaw({ type: 'lock:acquire', ...payload });
  }

  public sendLockRelease(filePath: string, byName?: string) {
    this.sendRaw({ type: 'lock:release', filePath, byName });
  }

  public sendFileMutate(payload: {
    action: 'upsert' | 'delete';
    filePath: string;
    fileType?: 'file' | 'folder';
    name?: string;
    content?: string;
  }) {
    this.sendRaw({ type: 'file:mutate', ...payload });
  }
}

export const spacetimeClient = new SpacetimeClient();
