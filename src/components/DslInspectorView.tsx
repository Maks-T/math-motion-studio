import React, { useEffect, useState } from 'react';
import { Check, AlertTriangle, RotateCcw } from 'lucide-react';
import { CompiledTimeline, ScenarioManifest } from '../engine/dsl';
import { validateManifest } from '../engine/compiler';

interface DslInspectorViewProps {
  timeline: CompiledTimeline;
  onApplyManifest: (manifest: ScenarioManifest) => void;
}

export const DslInspectorView: React.FC<DslInspectorViewProps> = ({
  timeline,
  onApplyManifest,
}) => {
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(timeline.manifest, null, 2)
  );
  const [parseError, setParseError] = useState<string | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  useEffect(() => {
    setJsonText(JSON.stringify(timeline.manifest, null, 2));
    setParseError(null);
  }, [timeline.manifest]);

  const handleApply = () => {
    setParseError(null);
    setAppliedNotice(null);
    try {
      const parsed = JSON.parse(jsonText);
      const { manifest, issues } = validateManifest(parsed);
      if (!manifest) {
        setParseError(issues.map((i) => i.message).join(' | '));
        return;
      }
      onApplyManifest(manifest);
      setAppliedNotice('Манифест L3 скомпилирован и применён к студии.');
      setTimeout(() => setAppliedNotice(null), 2600);
    } catch (err) {
      setParseError(
        err instanceof Error ? `Синтаксическая ошибка JSON: ${err.message}` : 'Некорректный JSON'
      );
    }
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 bg-[#0B0C10]">
      {/* Left: L3 Manifest JSON Editor */}
      <div className="flex flex-col min-h-0 border-r border-[#1E222E]">
        <div className="px-6 py-3.5 border-b border-[#1E222E] flex items-center justify-between gap-3 bg-[#111319]">
          <div>
            <h1 className="text-sm font-semibold text-[#F5F7FA]">
              Уровень L3 — Сценарный манифест (JSON)
            </h1>
            <p className="text-xs text-[#8B93A7]">
              Прямое редактирование со строгой проверкой схемы Zod
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setJsonText(JSON.stringify(timeline.manifest, null, 2));
                setParseError(null);
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs text-[#B6BECF] bg-[#181C26] hover:bg-[#232939] border border-[#262C3D] rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Сбросить
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[#07131A] rounded-md transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              Применить JSON
            </button>
          </div>
        </div>

        {parseError && (
          <div className="px-6 py-2.5 bg-[#FF5D6C]/12 border-b border-[#FF5D6C]/30 text-xs text-[#F5A8A8] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#FF5D6C] shrink-0" />
            <span>{parseError}</span>
          </div>
        )}
        {appliedNotice && (
          <div className="px-6 py-2.5 bg-white/5 border-b border-[var(--studio-accent)]/30 text-xs text-[var(--studio-accent)]">
            {appliedNotice}
          </div>
        )}

        <textarea
          aria-label="Редактор JSON манифеста уровня L3"
          spellCheck={false}
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          className="flex-1 w-full p-5 font-mono text-xs leading-relaxed bg-[#0B0C10] text-[#D8DFEE] focus:outline-none resize-none"
        />
      </div>

      {/* Right: Compiled L2 -> L1 AST Output */}
      <div className="flex flex-col min-h-0 bg-[#111319]">
        <div className="px-6 py-3.5 border-b border-[#1E222E]">
          <h2 className="text-sm font-semibold text-[#F5F7FA]">
            Скомпилированный граф L2 → L1 (AST Animation Compiler)
          </h2>
          <p className="text-xs text-[#8B93A7]">
            Слоты плашек, параболические траектории, дуги переноса, крест-накрест и токены
          </p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#1C202C]">
          {timeline.compiledSteps.map((cs, idx) => (
            <div key={cs.step.id} className="px-6 py-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#F5F7FA]">
                  {String(idx + 1).padStart(2, '0')}. {cs.step.headlineWhite}{' '}
                  {cs.step.headlineAccent}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#8B93A7]">
                  {cs.step.startTime.toFixed(1)}–{cs.step.endTime.toFixed(1)}с ·{' '}
                  <span className="text-[var(--studio-secondary)]">{cs.step.action}</span>
                </span>
              </div>

              <div className="text-[11px] font-mono text-[#9AA3B8] flex flex-wrap gap-x-3 gap-y-1">
                <span>Токенов: {cs.baseTokens.length}</span>
                <span>Слотов L1: {cs.cards.length}</span>
                <span>Дуг: {cs.arcs.length}</span>
                {cs.crossArrows.length > 0 && (
                  <span className="text-[var(--studio-accent)]">
                    Крест-накрест: {cs.crossArrows.length}
                  </span>
                )}
                <span>Подчёркиваний: {cs.underlines.length}</span>
                {cs.wrongBranch && (
                  <span className="text-[#FF5D6C]">
                    cross_out({cs.wrongBranch.expression})
                  </span>
                )}
              </div>

              {cs.cards.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {cs.cards.map((kf) => (
                    <div
                      key={kf.id}
                      className="px-2.5 py-1.5 bg-[#0B0C10] border border-[#222736] rounded text-[11px] font-mono flex items-center justify-between gap-2"
                    >
                      <span className="text-[#E6E8EE] truncate">
                        [{kf.text}] ({kf.color})
                      </span>
                      <span className="text-[#7F889E] tabular-nums shrink-0">
                        x:{Math.round(kf.toSlot.x)}
                        {kf.arcOffsetY !== 0 ? ` · arc:${kf.arcOffsetY}` : ''}
                        {kf.isMorphResult ? ' · morph' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
