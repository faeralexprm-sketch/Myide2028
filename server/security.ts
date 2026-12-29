export interface StaticFinding {
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  line: number;
}

export interface DiffHunk {
  line: number;
  removed: string;
  added: string;
  reason: string;
}

export const DANGEROUS_RULES: Array<{
  regex: RegExp;
  severity: 'critical' | 'high' | 'medium';
  title: string;
  label: string;
  patchLine?: (line: string) => string;
  patchReason?: string;
}> = [
  {
    regex: /\beval\s*\(/,
    severity: 'critical',
    title: 'Опасный вызов eval()',
    label: 'Обнаружен опасный вызов eval() (риск RCE).',
    patchLine: (line) =>
      line.replace(/\beval\s*\(([^)]*)\)/g, '/* SENTINEL BLOCKED eval($1) */ undefined'),
    patchReason: 'Заблокирован небезопасный вызов eval() (Zero-Trust RCE защита).',
  },
  {
    regex: /\bnew\s+Function\s*\(/,
    severity: 'critical',
    title: 'Динамический конструктор new Function()',
    label: 'Обнаружен динамический конструктор new Function().',
    patchLine: (line) =>
      line.replace(/\bnew\s+Function\s*\([^)]*\)/g, '(() => undefined /* SENTINEL BLOCKED */)'),
    patchReason: 'Удалён динамический конструктор new Function().',
  },
  {
    regex: /\bchild_process\b|\bexecSync\s*\(/,
    severity: 'high',
    title: 'Доступ к системной оболочке',
    label: 'Обнаружен доступ к системной оболочке (child_process).',
    patchLine: (line) => `// SENTINEL BLOCKED shell execution: ${line.trim()}`,
    patchReason: 'Изолирован вызов системной оболочки child_process.',
  },
  {
    regex: /dangerouslySetInnerHTML/,
    severity: 'high',
    title: 'Прямая инъекция HTML',
    label: 'Потенциальная XSS-инъекция (dangerouslySetInnerHTML).',
    patchLine: (line) =>
      line.replace(/dangerouslySetInnerHTML\s*=\s*\{\{[^}]*\}\}/g, '/* SENTINEL: use safe text binding */'),
    patchReason: 'Удалён небезопасный HTML sink dangerouslySetInnerHTML.',
  },
  {
    regex: /innerHTML\s*=|document\.write\s*\(/,
    severity: 'high',
    title: 'Небезопасный DOM sink',
    label: 'Потенциальная XSS-инъекция (innerHTML / document.write).',
    patchLine: (line) =>
      line.replace(/innerHTML\s*=/g, 'textContent =').replace(/document\.write\s*\(/g, '/* SENTINEL BLOCKED */ void('),
    patchReason: 'Заменён небезопасный DOM sink на безопасный textContent.',
  },
  {
    regex: /(?:api[_-]?key|secret|token)\s*[:=]\s*['"][a-zA-Z0-9_\-]{8,}['"]/i,
    severity: 'critical',
    title: 'Хардкод секрета в коде',
    label: 'Обнаружен захардкоженный секрет или API-ключ.',
    patchLine: (line) =>
      line.replace(/(['"])[a-zA-Z0-9_\-]{8,}\1/, 'process.env.SENTINEL_SECRET ?? ""'),
    patchReason: 'Секрет вынесен в переменную окружения process.env.',
  },
  {
    regex: /(?:sk-[a-zA-Z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/,
    severity: 'critical',
    title: 'Утечка приватного ключа или токена',
    label: 'Обнаружен захардкоженный секрет или приватный ключ.',
    patchLine: () => '// SENTINEL REDACTED: secret removed — move to server .env',
    patchReason: 'Скомпрометированный токен/ключ удалён из исходного кода.',
  },
  {
    regex: /localStorage\.setItem\s*\(\s*['"](?:token|secret|password)['"]/i,
    severity: 'medium',
    title: 'Хранение чувствительных данных в localStorage',
    label: 'Хранение токена/пароля в localStorage небезопасно.',
    patchLine: (line) => `// SENTINEL: store credentials in HttpOnly session cookie instead\n// ${line.trim()}`,
    patchReason: 'Убрана запись чувствительных данных в localStorage.',
  },
  {
    regex: /rm\s+-rf\s+\/|javascript:/i,
    severity: 'critical',
    title: 'Деструктивный шаблон или javascript:-схема',
    label: 'Обнаружен деструктивный шаблон или javascript:-схема.',
  },
];

export function scanCodeSecurity(content: string): StaticFinding[] {
  const findings: StaticFinding[] = [];
  const lines = String(content || '').split('\n');
  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    for (const rule of DANGEROUS_RULES) {
      if (rule.regex.test(line)) {
        findings.push({
          severity: rule.severity,
          title: rule.title,
          description: rule.label,
          line: lineNum,
        });
      }
    }
  });
  return findings;
}

export function buildAutoFixPatch(
  content: string,
  filePath: string
): { diffPatch: DiffHunk[]; patchedContent: string } {
  const originalLines = String(content || '').split('\n');
  const nextLines = [...originalLines];
  const diffPatch: DiffHunk[] = [];

  originalLines.forEach((line, idx) => {
    let updated = line;
    const reasons: string[] = [];
    for (const rule of DANGEROUS_RULES) {
      if (rule.regex.test(updated) && rule.patchLine) {
        const candidate = rule.patchLine(updated);
        if (candidate !== updated) {
          updated = candidate;
          if (rule.patchReason) reasons.push(rule.patchReason);
        }
      }
    }
    if (updated !== line) {
      nextLines[idx] = updated;
      diffPatch.push({
        line: idx + 1,
        removed: line,
        added: updated,
        reason: reasons.join(' '),
      });
    }
  });

  // FSD Public API invariant: ensure TS/JS module exports something
  const isCodeModule = /\.(ts|tsx|js|jsx|mjs)$/.test(filePath);
  const joined = nextLines.join('\n');
  const hasExport = /\bexport\s+(?:default|const|function|interface|type|class|\{)/.test(joined);
  if (isCodeModule && joined.trim().length > 0 && !hasExport) {
    const exportLine = 'export {}; // FSD Public API boundary';
    nextLines.push(exportLine);
    diffPatch.push({
      line: nextLines.length,
      removed: '',
      added: exportLine,
      reason: 'Добавлен явный экспорт Public API для соответствия FSD.',
    });
  }

  return { diffPatch, patchedContent: nextLines.join('\n') };
}

export function parseGitHubRepoUrl(rawUrl: string): { owner: string; repo: string } | null {
  try {
    const trimmed = String(rawUrl || '').trim();
    if (/(?:^|[\\/])\.\.(?:[\\/]|$)|%2e%2e/i.test(trimmed)) return null;
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') return null;
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!/^[a-zA-Z0-9._-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(repo)) return null;
    if (owner.includes('..') || repo.includes('..')) return null;
    return { owner, repo };
  } catch {
    return null;
  }
}
