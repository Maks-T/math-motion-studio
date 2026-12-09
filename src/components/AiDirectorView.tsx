import React, { useState } from 'react';
import { Sparkles, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import {
  ScenarioManifest,
  SUBJECT_THEMES,
  SubjectId,
  ValidationIssue,
} from '../engine/dsl';
import { ScriptLibraryItem } from '../engine/presets';

interface AiDirectorViewProps {
  initialExpression: string;
  initialScript: string;
  initialTitle: string;
  initialSubject: SubjectId;
  library: ScriptLibraryItem[];
  onApplyManifest: (manifest: ScenarioManifest) => void;
}

export const AiDirectorView: React.FC<AiDirectorViewProps> = ({
  initialExpression,
  initialScript,
  initialTitle,
  initialSubject,
  library,
  onApplyManifest,
}) => {
  const [subject, setSubject] = useState<SubjectId>(initialSubject);
  const [baseExpression, setBaseExpression] = useState(initialExpression);
  const [titleHint, setTitleHint] = useState(initialTitle);
  const [targetDuration, setTargetDuration] = useState(28);
  const [script, setScript] = useState(initialScript);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<{
    manifest: ScenarioManifest;
    issues: ValidationIssue[];
  } | null>(null);

  const activeTheme = SUBJECT_THEMES[subject];

  const handleLoadFromLibrary = (code: string) => {
    const found = library.find((i) => i.code === code);
    if (!found) return;
    setSubject(found.subject);
    setBaseExpression(found.expression);
    setTitleHint(found.title);
    setTargetDuration(Math.round(found.durationSec));
    setScript(found.manifest.script);
    setError(null);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!baseExpression.trim() || !script.trim()) {
      setError('Заполните исходную формулу и текст озвучки.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGenerated(null);

    try {
      const resp = await fetch('/api/director/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          baseExpression: baseExpression.trim(),
          titleHint: titleHint.trim(),
          targetDurationSec: targetDuration,
          script: script.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || `Ошибка сервера (${resp.status})`);
      }
      setGenerated({
        manifest: data.manifest,
        issues: data.validationIssues ?? [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Сбой генерации сценария.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_440px] bg-[#0B0C10]">
      {/* Left: Input Brief Form */}
      <form
        onSubmit={handleGenerate}
        className="flex flex-col min-h-0 overflow-y-auto p-6 lg:p-8 border-r border-[#1E222E] space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-[#F5F7FA]">
              ИИ-Режиссёр сценариев (L3)
            </h1>
            <p className="text-xs text-[#8B93A7] mt-0.5">
              Преобразует химическую или алгебраическую формулу и текст озвучки в готовый JSON-манифест анимации
            </p>
          </div>

          <select
            aria-label="Подставить текст из библиотеки сценариев"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) handleLoadFromLibrary(e.target.value);
            }}
            className="h-9 px-3 text-xs bg-[#111319] text-[#D6DBE7] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
          >
            <option value="">Подставить из библиотеки ({library.length})...</option>
            {library.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code}. {item.title}
              </option>
            ))}
          </select>
        </div>

        {/* Subject Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-[#8B93A7]">Предмет и стиль:</span>
          <div
            role="group"
            aria-label="Предмет ИИ-Режиссёра"
            className="inline-flex items-center p-0.5 bg-[#111319] border border-[#242938] rounded-md"
          >
            {(['chemistry', 'algebra', 'physics'] as SubjectId[]).map((sid) => {
              const t = SUBJECT_THEMES[sid];
              const active = subject === sid;
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setSubject(sid)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    active ? 'text-[#07131A] font-semibold' : 'text-[#8B93A7] hover:text-white'
                  }`}
                  style={active ? { backgroundColor: t.uiAccent } : undefined}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1 space-y-1.5">
            <label
              htmlFor="director-expr"
              className="block text-xs font-medium text-[#8B93A7]"
            >
              Исходная формула
            </label>
            <input
              id="director-expr"
              type="text"
              required
              value={baseExpression}
              onChange={(e) => setBaseExpression(e.target.value)}
              placeholder={subject === 'chemistry' ? 'Mr(Al₂(SO₄)₃) или P[V] O[II]' : '5 - (3x - 2)'}
              className="w-full h-10 px-3 text-sm font-mono bg-[#111319] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          <div className="md:col-span-1 space-y-1.5">
            <label
              htmlFor="director-title"
              className="block text-xs font-medium text-[#8B93A7]"
            >
              Заголовок ролика
            </label>
            <input
              id="director-title"
              type="text"
              value={titleHint}
              onChange={(e) => setTitleHint(e.target.value)}
              placeholder={subject === 'chemistry' ? 'Молекулярная масса H₂SO₄' : 'Минус перед скобкой'}
              className="w-full h-10 px-3 text-sm bg-[#111319] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          <div className="md:col-span-1 space-y-1.5">
            <label
              htmlFor="director-dur"
              className="block text-xs font-medium text-[#8B93A7]"
            >
              Целевая длительность (сек)
            </label>
            <input
              id="director-dur"
              type="number"
              min={10}
              max={90}
              value={targetDuration}
              onChange={(e) => setTargetDuration(Number(e.target.value))}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#111319] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col space-y-1.5 min-h-[240px]">
          <label
            htmlFor="director-script"
            className="block text-xs font-medium text-[#8B93A7]"
          >
            Текст сценария озвучки
          </label>
          <textarea
            id="director-script"
            required
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Вставьте текст диктора..."
            className="flex-1 w-full p-3.5 text-sm leading-relaxed bg-[#111319] text-[#E6E8EE] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)] resize-none"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#FF5D6C]/10 border border-[#FF5D6C]/35 text-xs text-[#F5A8A8]">
            <AlertCircle className="w-4 h-4 text-[#FF5D6C] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 gap-3">
          <span className="text-xs text-[#7F889E]">
            Промпт включает Stylebook ({activeTheme.label}), Few-Shot эталоны и схему Zod
          </span>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 h-10 px-5 text-xs font-semibold text-[#07131A] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
            style={{ backgroundColor: activeTheme.uiAccent }}
          >
            <Sparkles className="w-4 h-4" />
            {isLoading ? 'Режиссируем кадры...' : 'Сгенерировать сценарий (L3)'}
          </button>
        </div>
      </form>

      {/* Right: Live Subject Stylebook Context & Generated Result */}
      <aside className="flex flex-col min-h-0 bg-[#111319] p-6 space-y-5 overflow-y-auto">
        <div>
          <h2 className="text-sm font-semibold text-[#F5F7FA]">
            Палитра Stylebook — {activeTheme.label}
          </h2>
          <dl className="mt-3 space-y-2.5 text-xs text-[#9AA3B8]">
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>{activeTheme.swatchLabels.orange.split(' (')[0]}</dt>
              <dd className="font-mono" style={{ color: activeTheme.colors.orange }}>
                {activeTheme.colors.orange}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>{activeTheme.swatchLabels.purple.split(' (')[0]}</dt>
              <dd className="font-mono" style={{ color: activeTheme.colors.purple }}>
                {activeTheme.colors.purple}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>{activeTheme.swatchLabels.lime.split(' (')[0]}</dt>
              <dd className="font-mono" style={{ color: activeTheme.colors.lime }}>
                {activeTheme.colors.lime}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>Контраст частой ошибки</dt>
              <dd className="font-mono" style={{ color: activeTheme.colors.coral }}>
                {activeTheme.colors.coral}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <dt>Few-Shot эталоны</dt>
              <dd className="font-mono text-[#D6DBE7]">
                {subject === 'chemistry'
                  ? 'Mr(Al₂(SO₄)₃) · P[V]O[II]'
                  : '5−(3x−2) · −(3x−2)'}
              </dd>
            </div>
          </dl>
        </div>

        {generated ? (
          <div className="pt-4 border-t border-[#1E222E] space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#2EE6B8]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Манифест готов: {generated.manifest.steps.length} шагов прошли Zod
              </span>
            </div>

            <div className="divide-y divide-[#1C202C] border border-[#222736] rounded-md bg-[#0B0C10] max-h-64 overflow-y-auto">
              {generated.manifest.steps.map((s, idx) => (
                <div key={s.id} className="px-3 py-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#E6E8EE]">
                      {idx + 1}. {s.headlineWhite} {s.headlineAccent}
                    </span>
                    <span className="font-mono tabular-nums text-[#7F889E]">
                      {s.startTime}–{s.endTime}с
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8B93A7] mt-0.5">
                    {s.action} · {s.caption}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onApplyManifest(generated.manifest)}
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-[#07131A] rounded-md transition-colors"
              style={{ backgroundColor: activeTheme.uiAccent }}
            >
              Загрузить в студию
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="pt-4 border-t border-[#1E222E] text-xs text-[#7F889E] leading-relaxed">
            {subject === 'chemistry'
              ? 'Поддерживаются химические индексы (Al₂(SO₄)₃), валентности над элементами (P[V] O[II], S[x]O[II]₃), дуги раскрытия скобок и стрелки крест-накрест.'
              : 'После генерации здесь появится пошаговый разбор с макросами L2, который можно в один клик загрузить на таймлайн и донастроить вручную.'}
          </div>
        )}
      </aside>
    </div>
  );
};
