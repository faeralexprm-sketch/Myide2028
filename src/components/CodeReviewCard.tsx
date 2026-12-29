import React, { useState } from 'react';
import { CodeReviewReport } from '../types/infinity';
import {
  ShieldAlert,
  ShieldCheck,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Terminal,
  Sparkles,
  GitCompare,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface CodeReviewCardProps {
  report: CodeReviewReport;
  onApplyFix?: () => void;
}

export const CodeReviewCard: React.FC<CodeReviewCardProps> = ({ report, onApplyFix }) => {
  const isSecurityPass = report.securityStatus === 'pass';
  const isFsdPass = report.fsdStatus === 'pass';
  const diffPatch = report.diffPatch || [];
  const hasPatch = diffPatch.length > 0 && Boolean(report.patchedContent);
  const [showDiff, setShowDiff] = useState(hasPatch && !report.patchApplied);

  return (
    <div className="flex flex-col gap-[2px] rounded-lg border border-orange-500/40 bg-stone-950/90 p-2.5 shadow-[0_0_20px_rgba(255,140,0,0.12)]">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-[2px] border-b border-orange-500/20 pb-1.5">
        <div className="flex items-center gap-[2px]">
          {isSecurityPass ? (
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
          )}
          <span className="text-xs font-mono font-bold text-orange-200 break-all">
            SENTINEL CODE AUDIT · {report.filePath}
          </span>
        </div>
        <div className="flex items-center gap-[2px]">
          <span className="rounded-sm border border-orange-500/30 bg-orange-500/10 px-1.5 py-0.5 text-[10px] font-mono text-orange-300">
            Оценка: {report.overallScore}/100
          </span>
          <span className="rounded-sm border border-stone-700 bg-stone-900 px-1.5 py-0.5 text-[10px] font-mono text-stone-400">
            {report.auditorModel}
          </span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-[2px] py-0.5">
        <div
          className={`rounded-sm border p-1.5 text-center ${
            report.securityStatus === 'pass'
              ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
              : report.securityStatus === 'warn'
              ? 'border-amber-500/30 bg-amber-950/20 text-amber-300'
              : 'border-red-500/30 bg-red-950/20 text-red-300'
          }`}
        >
          <div className="text-[9px] font-mono opacity-80">Безопасность Zero-Trust</div>
          <div className="text-xs font-mono font-bold uppercase">{report.securityStatus}</div>
        </div>

        <div
          className={`rounded-sm border p-1.5 text-center ${
            isFsdPass
              ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
              : 'border-amber-500/30 bg-amber-950/20 text-amber-300'
          }`}
        >
          <div className="text-[9px] font-mono opacity-80">FSD Архитектура</div>
          <div className="text-xs font-mono font-bold uppercase">
            {report.fsdAdherence.layer} · {report.fsdAdherence.score}%
          </div>
        </div>

        <div
          className={`rounded-sm border p-1.5 text-center ${
            report.syntaxStatus === 'pass'
              ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
              : 'border-red-500/30 bg-red-950/20 text-red-300'
          }`}
        >
          <div className="text-[9px] font-mono opacity-80">Синтаксис & TS</div>
          <div className="text-xs font-mono font-bold uppercase">{report.syntaxStatus}</div>
        </div>
      </div>

      {/* Security Vulnerabilities */}
      {report.securityVulnerabilities.length > 0 ? (
        <div className="flex flex-col gap-[2px] rounded-sm border border-red-500/25 bg-red-950/15 p-2">
          <div className="flex items-center gap-[2px] text-[11px] font-mono font-bold text-red-400">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Обнаружены инциденты безопасности ({report.securityVulnerabilities.length}):</span>
          </div>
          {report.securityVulnerabilities.map((v, idx) => (
            <div key={idx} className="flex items-start justify-between gap-[2px] text-xs text-stone-300 pl-2 border-l border-red-500/40">
              <div>
                <span className="font-bold text-red-200">{v.title}</span>
                {v.line && <span className="font-mono text-red-400 text-[10px] ml-1">[строка {v.line}]</span>}
                <p className="text-[11px] text-stone-400">{v.description}</p>
              </div>
              <span
                className={`text-[9px] font-mono px-1 py-0.5 rounded uppercase font-bold shrink-0 ${
                  v.severity === 'critical' ? 'bg-red-500/30 text-red-300' : 'bg-amber-500/30 text-amber-300'
                }`}
              >
                {v.severity}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-[2px] text-xs text-emerald-400/90 py-0.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>Критических уязвимостей и утечек секретов не обнаружено.</span>
        </div>
      )}

      {/* Unified Diff View (Auto-Fix Patch Preview) */}
      {hasPatch && (
        <div className="flex flex-col rounded-sm border border-orange-500/30 bg-[#080503] overflow-hidden">
          <button
            onClick={() => setShowDiff((prev) => !prev)}
            className="flex items-center justify-between px-2 py-1 text-[10px] font-mono font-bold text-orange-300 hover:bg-orange-500/10 transition"
          >
            <span className="flex items-center gap-[2px]">
              <GitCompare className="h-3 w-3 text-orange-400" />
              <span>Diff-патч автоисправления ({diffPatch.length})</span>
            </span>
            {showDiff ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          {showDiff && (
            <div className="flex flex-col gap-[2px] border-t border-orange-500/20 p-1.5 font-mono text-[10px] overflow-x-auto">
              {diffPatch.map((hunk, i) => (
                <div key={i} className="rounded-sm border border-stone-800/80 bg-black/60 overflow-hidden">
                  <div className="px-1.5 py-0.5 text-[9px] text-stone-400 border-b border-stone-800/80 bg-stone-950">
                    @@ строка {hunk.line} · {hunk.reason}
                  </div>
                  {hunk.removed && (
                    <pre className="px-1.5 py-0.5 bg-red-950/35 text-red-300 whitespace-pre-wrap break-all">
                      - {hunk.removed}
                    </pre>
                  )}
                  <pre className="px-1.5 py-0.5 bg-emerald-950/35 text-emerald-300 whitespace-pre-wrap break-all">
                    + {hunk.added}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* FSD Details */}
      <div className="flex flex-col gap-[2px] rounded-sm border border-orange-500/15 bg-black/40 p-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-[2px] text-[11px] font-mono text-orange-300">
          <div className="flex items-center gap-[2px] font-bold">
            <Layers className="h-3.5 w-3.5 text-orange-400" />
            <span>Feature-Sliced Design Срез: {report.fsdAdherence.layer.toUpperCase()}</span>
          </div>
          <span className="text-[10px] text-stone-400">
            Public API: {report.fsdAdherence.publicApiCompliant ? 'Соответствует' : 'Требует index.ts'}
          </span>
        </div>
        <ul className="list-disc pl-4 text-[11px] text-stone-300 space-y-0.5">
          {report.fsdAdherence.suggestions.map((s, idx) => (
            <li key={idx}>{s}</li>
          ))}
        </ul>
      </div>

      {/* Remediation & One-Click Auto-Fix Action */}
      <div className="flex flex-wrap items-center justify-between gap-[2px] pt-1 border-t border-orange-500/20 text-xs">
        <div className="flex items-center gap-[2px] text-[11px] text-stone-300">
          <Terminal className="h-3 w-3 text-orange-400 shrink-0" />
          <span>{report.remediation}</span>
        </div>
        {report.patchApplied ? (
          <span className="flex items-center gap-[2px] rounded-sm border border-emerald-500/40 bg-emerald-950/30 px-2 py-1 text-[10px] font-mono font-bold text-emerald-300">
            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
            <span>Патч применён</span>
          </span>
        ) : (
          onApplyFix && (
            <button
              onClick={onApplyFix}
              className="flex items-center gap-[2px] rounded-sm border border-orange-500/50 bg-orange-500/20 px-2 py-1 text-[10px] font-mono font-bold text-orange-200 hover:bg-orange-500/30 transition shadow-[0_0_10px_rgba(255,140,0,0.2)]"
            >
              <Sparkles className="h-3 w-3 text-orange-400" />
              <span>{hasPatch ? 'Применить патч' : 'Внедрить инвариант'}</span>
            </button>
          )
        )}
      </div>
    </div>
  );
};
