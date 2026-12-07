import React, { useState } from 'react';
import { Sparkles, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { ScenarioManifest, ValidationIssue } from '../engine/dsl';
import { ScriptLibraryItem } from '../engine/presets';

interface AiDirectorViewProps {
  initialExpression: string;
  initialScript: string;
  initialTitle: string;
  library: ScriptLibraryItem[];
  onApplyManifest: (manifest: ScenarioManifest) => void;
}

export const AiDirectorView: React.FC<AiDirectorViewProps> = ({
  initialExpression,
  initialScript,
  initialTitle,
  library,
  onApplyManifest,
}) => {
  const [baseExpression, setBaseExpression] = useState(initialExpression);
  const [titleHint, setTitleHint] = useState(initialTitle);
  const [targetDuration, setTargetDuration] = useState(32);
  const [script, setScript] = useState(initialScript);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<{
    manifest: ScenarioManifest;
    issues: ValidationIssue[];
  } | null>(null);

  const handleLoadFromLibrary = (code: string) => {
    const found = library.find((i) => i.code === code);
    if (!found) return;
    setBaseExpression(found.expression);
    setTitleHint(found.title);
    setTargetDuration(Math.round(found.durationSec));
    setScript(found.manifest.script);
    setError(null);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!baseExpression.trim() || !script.trim()) {
      setError('Заполните математическое выражение и текст озвучки.');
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
              Преобразует формулу и черновик озвучки в валидный JSON-манифест анимации по Stylebook эталонов
            </p>
          </div>

          <select
            aria-label="Подставить текст из библиотеки сценариев"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) handleLoadFromLibrary(e.target.value);
            }}
            className="h-9 px-3 text-xs bg-[#111319] text-[#D6DBE7] border border-[#242938] rounded-md focus:outline-none focus:border-[#D4F32A]"
          >
            <option value="">Подставить из библиотеки (13)...</option>
            {library.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code}. {item.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1 space-y-1.5">
            <label
              htmlFor="director-expr"
              className="block text-xs font-medium text-[#8B93A7]"
            >
              Исходное выражение
            </label>
            <input
              id="director-expr"
              type="text"
              required
              value={baseExpression}
              onChange={(e) => setBaseExpression(e.target.value)}
              placeholder="5 - (3x - 2)"
              className="w-full h-10 px-3 text-sm font-mono bg-[#111319] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[#D4F32A]"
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
              placeholder="Минус перед скобкой"
              className="w-full h-10 px-3 text-sm bg-[#111319] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[#D4F32A]"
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
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#111319] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[#D4F32A]"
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
            className="flex-1 w-full p-3.5 text-sm leading-relaxed bg-[#111319] text-[#E6E8EE] border border-[#242938] rounded-md focus:outline-none focus:border-[#D4F32A] resize-none"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#F06464]/10 border border-[#F06464]/35 text-xs text-[#F5A8A8]">
            <AlertCircle className="w-4 h-4 text-[#F06464] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-[#7F889E]">
            В системный промпт вшиты Stylebook, Few-Shot (видео 1 и 2) и схема Zod
          </span>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 h-10 px-5 text-xs font-semibold bg-[#D4F32A] hover:bg-[#c5e41f] disabled:opacity-50 text-[#0B0C10] rounded-md transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {isLoading ? 'Режиссируем кадры...' : 'Сгенерировать сценарий (L3)'}
          </button>
        </div>
      </form>

      {/* Right: Stylebook Context & Generated Result */}
      <aside className="flex flex-col min-h-0 bg-[#111319] p-6 space-y-5 overflow-y-auto">
        <div>
          <h2 className="text-sm font-semibold text-[#F5F7FA]">
            Правила Stylebook и валидация
          </h2>
          <dl className="mt-3 space-y-2.5 text-xs text-[#9AA3B8]">
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>Константы / свободные числа</dt>
              <dd className="font-mono text-[#F6A665]">#F6A665 (orange)</dd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>Слагаемые с переменными</dt>
              <dd className="font-mono text-[#9F8DF7]">#9F8DF7 (purple)</dd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>Активный знак / множитель</dt>
              <dd className="font-mono text-[#D4F32A]">#D4F32A (lime)</dd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#1D212D]">
              <dt>Контраст частой ошибки</dt>
              <dd className="font-mono text-[#F06464]">#F06464 (coral)</dd>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <dt>Few-Shot эталоны в промпте</dt>
              <dd className="font-mono text-[#D6DBE7]">5−(3x−2) · −(3x−2)</dd>
            </div>
          </dl>
        </div>

        {generated ? (
          <div className="pt-4 border-t border-[#1E222E] space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#8FE097]">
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
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold bg-[#D4F32A] hover:bg-[#c5e41f] text-[#0B0C10] rounded-md transition-colors"
            >
              Загрузить в студию
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="pt-4 border-t border-[#1E222E] text-xs text-[#7F889E] leading-relaxed">
            После генерации здесь появится пошаговый разбор с макросами L2, который можно в один клик загрузить на таймлайн и донастроить вручную.
          </div>
        )}
      </aside>
    </div>
  );
};
