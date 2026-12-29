import { RecursivePlan, PlanStep } from '../types/infinity';

let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeEndCb: (() => void) | null = null;

export function stopSpeaking() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = '';
    } catch (_) {}
    activeAudio = null;
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch (_) {}
    activeObjectUrl = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
  if (typeof activeEndCb === 'function') {
    const cb = activeEndCb;
    activeEndCb = null;
    cb();
  }
}

function pcmBase64ToWavBlob(base64: string, sampleRate = 24000, numChannels = 1, bitsPerSample = 16): Blob {
  const binary = atob(base64);
  const pcmLen = binary.length;
  const buffer = new ArrayBuffer(44 + pcmLen);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, (sampleRate * numChannels * bitsPerSample) / 8, true);
  view.setUint16(32, (numChannels * bitsPerSample) / 8, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmLen, true);

  const bytes = new Uint8Array(buffer, 44);
  for (let i = 0; i < pcmLen; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([buffer], { type: 'audio/wav' });
}

export function speakWithBrowser(
  text: string,
  opts?: { gender?: string; onStart?: () => void; onEnd?: () => void }
) {
  if (typeof window === 'undefined' || !window.speechSynthesis || !text) {
    opts?.onEnd?.();
    return;
  }
  try {
    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices() || [];
    const ru = voices.filter((v) => /ru/i.test(v.lang));
    const pool = ru.length ? ru : voices;
    const femRe = /(female|женск|milena|katya|alena|google русский)/i;
    const malRe = /(male|мужск|yuri|pavel)/i;
    const picked =
      pool.find((v) => (opts?.gender === 'male' ? malRe.test(v.name) : femRe.test(v.name))) || pool[0];

    if (picked) {
      u.voice = picked;
      u.lang = picked.lang;
    } else {
      u.lang = 'ru-RU';
    }
    u.pitch = opts?.gender === 'male' ? 0.9 : 1.06;

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (activeEndCb === done) activeEndCb = null;
      opts?.onEnd?.();
    };
    activeEndCb = done;

    u.onstart = () => opts?.onStart?.();
    u.onend = done;
    u.onerror = done;

    window.speechSynthesis.speak(u);
  } catch (_) {
    opts?.onEnd?.();
  }
}

export async function speakText(
  text: string,
  opts?: {
    voice?: string;
    gender?: string;
    onStart?: () => void;
    onEnd?: () => void;
  }
) {
  if (!text || !text.trim()) return;
  stopSpeaking();

  try {
    const res = await fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: opts?.voice || 'Kore' }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.ok && data.audioBase64) {
        const blob = pcmBase64ToWavBlob(data.audioBase64, data.sampleRate || 24000);
        const url = URL.createObjectURL(blob);
        activeObjectUrl = url;

        const audio = new Audio(url);
        activeAudio = audio;

        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          if (activeObjectUrl === url) {
            URL.revokeObjectURL(url);
            activeObjectUrl = null;
          }
          if (activeAudio === audio) activeAudio = null;
          if (activeEndCb === done) activeEndCb = null;
          opts?.onEnd?.();
        };
        activeEndCb = done;

        audio.onplay = () => opts?.onStart?.();
        audio.onended = done;
        audio.onerror = done;

        await audio.play();
        return;
      }
    }
  } catch (_) {}

  speakWithBrowser(text, opts);
}

export async function requestRecursivePlan(
  prompt: string,
  depth = 0,
  filesContext: any[] = []
): Promise<{ ok: boolean; plan: RecursivePlan; source: string }> {
  const res = await fetch('/api/ai/recursive-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, depth, filesContext }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} при вызове планировщика`);
  const data = await res.json();
  return {
    ok: data.ok,
    source: data.source || 'gemini',
    plan: {
      ...data.plan,
      id: `plan-${depth}-${Date.now().toString(36)}`,
      status: 'pending',
      createdAt: Date.now(),
    },
  };
}

export async function requestGenerateCode(
  prompt: string,
  target: string,
  stepLabel: string,
  existingCode?: string
): Promise<{ ok: boolean; code: string; model?: string }> {
  const res = await fetch('/api/ai/generate-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, target, stepLabel, existingCode }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} при генерации кода`);
  return await res.json();
}

export async function sendChatMessage(
  message: string,
  opts?: { systemInstruction?: string; enableSearch?: boolean }
): Promise<{ ok: boolean; text: string; model?: string }> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      systemInstruction: opts?.systemInstruction,
      enableSearch: opts?.enableSearch,
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} при вызове чата`);
  return await res.json();
}

export async function syncWorkspaceService(
  service: string,
  payload: any
): Promise<{ ok: boolean; taskId: string; service: string; status: string; timestamp: number }> {
  const res = await fetch('/api/workspace/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ service, payload }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} при синхронизации ${service}`);
  return await res.json();
}

export async function requestCodeReview(
  filePath: string,
  content: string,
  beingMode: string = 'MK-2'
): Promise<any> {
  const res = await fetch('/api/ai/code-review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filePath, content, beingMode }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} при аудите кода`);
  return await res.json();
}

export async function requestSuggestedIntegrations(): Promise<any> {
  const res = await fetch('/api/ai/suggest-integrations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} при загрузке каталога модулей`);
  return await res.json();
}

export async function requestAuditModule(moduleName: string, repoUrl: string, code?: string): Promise<any> {
  const res = await fetch('/api/ai/security-audit-module', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ moduleName, repoUrl, code }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} при аудите модуля`);
  return await res.json();
}

export async function importGitHubRepo(repoUrl: string): Promise<any> {
  const res = await fetch('/api/github/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repoUrl }),
  });
  const data = await res.json();
  if (!res.ok && !data.findings) {
    throw new Error(data.error || `HTTP ${res.status} при импорте GitHub`);
  }
  return data;
}

const LOCAL_STORAGE_STATE_KEY = 'prometheus_infinity_state_v1';

function readBrowserState(): any | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeBrowserState(patch: Record<string, any>): void {
  try {
    const prev = readBrowserState() || {};
    window.localStorage.setItem(
      LOCAL_STORAGE_STATE_KEY,
      JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() })
    );
  } catch {
    // ignore quota / storage errors
  }
}

export async function loadPersistedState(): Promise<{ ok: boolean; backend: string; state: any }> {
  try {
    const res = await fetch('/api/state');
    if (res.ok) {
      const data = await res.json();
      if (data?.state) return data;
    }
  } catch {
    // fall back to browser localStorage
  }
  const local = readBrowserState();
  return { ok: true, backend: 'local-browser', state: local };
}

export async function savePersistedState(patch: Record<string, any>): Promise<void> {
  writeBrowserState(patch);
  try {
    await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  } catch {
    // browser copy already saved
  }
}

export async function exportProjectToZip(
  projectName: string,
  files: Array<{ path: string; content?: string; type: 'file' | 'folder' }>
): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();

  files.forEach((f) => {
    if (f.type === 'file') {
      zip.file(f.path, f.content || '');
    } else if (f.type === 'folder') {
      zip.folder(f.path);
    }
  });

  // Include project metadata manifest
  const manifest = {
    project: projectName,
    system: 'Prometheus Project: Infinity OS',
    exportedAt: new Date().toISOString(),
    epoch: Date.now(),
    filesCount: files.filter((f) => f.type === 'file').length,
    securityGrade: 'SENTINEL-ZERO-TRUST-VERIFIED',
  };
  zip.file('prometheus-project.json', JSON.stringify(manifest, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });

  // Trigger browser download
  if (typeof window !== 'undefined') {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}-infinity.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return blob;
}
