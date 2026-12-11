import React from 'react';
import { Plus, Trash2, CheckCircle2, AlertTriangle, Slash } from 'lucide-react';
import {
  AccentMode,
  CardDescriptor,
  MacroAction,
  ScenarioStep,
  SUBJECT_THEMES,
  SubjectId,
  SubjectTheme,
  TokenColor,
  TransitionStyle,
  ValidationIssue,
} from '../core/dsl';

interface InspectorPanelProps {
  step: ScenarioStep | null;
  stepIndex: number;
  totalSteps: number;
  baseExpression: string;
  theme: SubjectTheme;
  validationIssues: ValidationIssue[];
  onChangeBaseExpression: (expr: string) => void;
  onChangeSubject: (subject: SubjectId) => void;
  onUpdateStep: (stepId: string, patch: Partial<ScenarioStep>) => void;
  onDeleteStep: (stepId: string) => void;
}

const MACRO_OPTIONS: Array<{ value: MacroAction; label: string }> = [
  { value: 'intro', label: 'Вступление (intro)' },
  { value: 'show_valence', label: 'Химия: валентность над элементами (show_valence)' },
  { value: 'cross_valence', label: 'Химия: правило крест-накрест (cross_valence)' },
  { value: 'expand_brackets', label: 'Химия: индекс за скобкой ×N (expand_brackets)' },
  { value: 'substitute_mass', label: 'Химия: подстановка Ar / атомы (substitute_mass)' },
  { value: 'simplify_indices', label: 'Химия: сокращение индексов (simplify_indices)' },
  { value: 'highlight_sign', label: 'Подсветить знак / коэффициент (highlight_sign)' },
  { value: 'show_wrong_branch', label: 'Частая ошибка (show_wrong_branch)' },
  { value: 'highlight_terms', label: 'Подсветить элементы / слагаемые (highlight_terms)' },
  { value: 'reveal_hidden_plus', label: 'Скрытый плюс (reveal_hidden_plus)' },
  { value: 'reveal_hidden_factor', label: 'Скрытый множитель (reveal_hidden_factor)' },
  { value: 'show_distribution_arcs', label: 'Дуги раскрытия (show_distribution_arcs)' },
  { value: 'drop_term', label: 'Спустить карточку (drop_term)' },
  { value: 'apply_distributive_minus', label: 'Минус меняет знак (apply_distributive_minus)' },
  { value: 'apply_distributive_multiply', label: 'Умножение слагаемого (apply_distributive_multiply)' },
  { value: 'show_error_card', label: 'Перечёркнутая карточка (show_error_card)' },
  { value: 'group_terms', label: 'Переставить карточки (group_terms)' },
  { value: 'collect_constants', label: 'Сложить и схлопнуть (collect_constants)' },
  { value: 'swap_terms', label: 'Поменять местами (swap_terms)' },
  { value: 'show_final_answer', label: 'Итоговый ответ (show_final_answer)' },
];

const TRANSITION_OPTIONS: Array<{ value: TransitionStyle; label: string }> = [
  { value: 'morph', label: 'Схлопнуть' },
  { value: 'fade', label: 'Плавно' },
  { value: 'slide', label: 'Сдвиг' },
  { value: 'pop', label: 'Появление' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  step,
  stepIndex,
  totalSteps,
  baseExpression,
  theme,
  validationIssues,
  onChangeBaseExpression,
  onChangeSubject,
  onUpdateStep,
  onDeleteStep,
}) => {
  if (!step) {
    return (
      <aside className="flex flex-col h-full bg-[#111319] border-l border-[#1E222E] p-5 text-sm text-[#8B93A7]">
        Выберите шаг на таймлайне слева, чтобы отредактировать его параметры.
      </aside>
    );
  }

  const cards = step.cards ?? [];

  const cardSwatches: Array<{ color: TokenColor; label: string; hex: string }> = [
    { color: 'orange', label: theme.swatchLabels.orange, hex: theme.colors.orange },
    { color: 'purple', label: theme.swatchLabels.purple, hex: theme.colors.purple },
    { color: 'lime', label: theme.swatchLabels.lime, hex: theme.colors.lime },
    { color: 'coral', label: theme.swatchLabels.coral, hex: theme.colors.coral },
  ];

  const updateCard = (idx: number, patch: Partial<CardDescriptor>) => {
    const next = cards.map((c, i) => (i === idx ? { ...c, ...patch } : c));
    onUpdateStep(step.id, { cards: next });
  };

  const addCard = () => {
    const next: CardDescriptor[] = [
      ...cards,
      {
        id: `c_${Date.now().toString(36)}`,
        text: theme.id === 'neon-mint' ? 'H₂O' : '+ 1',
        color: theme.id === 'neon-mint' ? 'purple' : 'orange',
      },
    ];
    onUpdateStep(step.id, { cards: next });
  };

  const removeCard = (idx: number) => {
    const next = cards.filter((_, i) => i !== idx);
    onUpdateStep(step.id, { cards: next });
  };

  const errorCount = validationIssues.filter((i) => i.severity === 'error').length;
  const warningCount = validationIssues.filter((i) => i.severity === 'warning').length;

  return (
    <aside
      aria-label="Инспектор сценария"
      className="flex flex-col h-full min-h-0 overflow-hidden bg-[#111319] border-l border-[#1E222E] min-w-0"
    >
      {/* Inspector Header */}
      <div className="px-4 py-3.5 border-b border-[#1E222E] flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#F5F7FA]">
            Шаг {stepIndex + 1} из {totalSteps}
          </h2>
          <p className="text-xs text-[#8B93A7] font-mono tabular-nums">
            {step.startTime.toFixed(1)}с — {step.endTime.toFixed(1)}с
          </p>
        </div>

        <button
          type="button"
          onClick={() => onDeleteStep(step.id)}
          disabled={totalSteps <= 1}
          aria-label="Удалить выбранный шаг"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#FF5D6C] hover:bg-[#FF5D6C]/10 disabled:opacity-35 rounded-md transition-colors whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Удалить
        </button>
      </div>

      {/* Scrollable Inspector Controls */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Subject Palette & Base Expression */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#8B93A7]">
              Предмет и палитра ролика
            </span>
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#0B0C10] border border-[#242938] rounded-md">
              {(['chemistry', 'algebra', 'physics'] as SubjectId[]).map((sid) => {
                const subTheme = SUBJECT_THEMES[sid];
                const isSelected = theme.id === subTheme.id;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => onChangeSubject(sid)}
                    className={`py-1.5 px-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'text-[#07131A] font-semibold'
                        : 'text-[#8B93A7] hover:text-white'
                    }`}
                    style={isSelected ? { backgroundColor: subTheme.uiAccent } : undefined}
                  >
                    {subTheme.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="base-expr-input"
              className="block text-xs font-medium text-[#8B93A7]"
            >
              Базовая формула / выражение
            </label>
            <input
              id="base-expr-input"
              type="text"
              value={baseExpression}
              onChange={(e) => onChangeBaseExpression(e.target.value)}
              placeholder={theme.id === 'neon-mint' ? 'Mr(Al₂(SO₄)₃) или P[V] O[II]' : '5 - (3x - 2)'}
              className="w-full h-9 px-3 text-sm font-mono bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>
        </div>

        {/* Headlines + Accent Mode */}
        <div className="space-y-2.5 pt-3 border-t border-[#1D212D]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#D6DBE7]">Заголовок кадра</span>
            <div className="inline-flex items-center p-0.5 bg-[#0B0C10] border border-[#242938] rounded-md">
              {(['lime', 'coral'] as AccentMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateStep(step.id, { accentMode: mode })}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    step.accentMode === mode
                      ? mode === 'lime'
                        ? 'bg-[var(--studio-accent)] text-[#07131A]'
                        : 'bg-[#FF5D6C] text-[#07131A]'
                      : 'text-[#8B93A7] hover:text-white'
                  }`}
                >
                  {mode === 'lime' ? 'Норма' : 'Ошибка'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="headline-white-input"
                className="block text-[11px] text-[#8B93A7] mb-1"
              >
                Строка 1 (белая)
              </label>
              <input
                id="headline-white-input"
                type="text"
                value={step.headlineWhite}
                onChange={(e) => onUpdateStep(step.id, { headlineWhite: e.target.value })}
                className="w-full h-8 px-2.5 text-xs bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
            <div>
              <label
                htmlFor="headline-accent-input"
                className="block text-[11px] text-[#8B93A7] mb-1"
              >
                Строка 2 (акцент)
              </label>
              <input
                id="headline-accent-input"
                type="text"
                value={step.headlineAccent}
                onChange={(e) => onUpdateStep(step.id, { headlineAccent: e.target.value })}
                className="w-full h-8 px-2.5 text-xs bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
          </div>
        </div>

        {/* L2 Macro & Transition Style */}
        <div className="space-y-3 pt-3 border-t border-[#1D212D]">
          <div>
            <label
              htmlFor="macro-action-select"
              className="block text-xs font-medium text-[#8B93A7] mb-1"
            >
              Макрос анимации (L2)
            </label>
            <select
              id="macro-action-select"
              value={step.action}
              onChange={(e) =>
                onUpdateStep(step.id, { action: e.target.value as MacroAction })
              }
              className="w-full h-9 px-2.5 text-xs bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            >
              {MACRO_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#8B93A7] mb-1.5">
              Тип перехода карточек
            </span>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B0C10] border border-[#242938] rounded-md">
              {TRANSITION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateStep(step.id, { transitionStyle: opt.value })}
                  className={`py-1 px-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap truncate ${
                    step.transitionStyle === opt.value
                      ? 'bg-[#222838] text-[#F5F7FA]'
                      : 'text-[#8B93A7] hover:text-[#D6DBE7]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Timing & Trigger Word */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="step-start-input"
                className="block text-[11px] text-[#8B93A7] mb-1"
              >
                Старт (сек)
              </label>
              <input
                id="step-start-input"
                type="number"
                step={0.1}
                min={0}
                value={step.startTime}
                onChange={(e) =>
                  onUpdateStep(step.id, { startTime: Math.max(0, Number(e.target.value)) })
                }
                className="w-full h-8 px-2.5 text-xs font-mono tabular-nums bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
            <div>
              <label
                htmlFor="step-end-input"
                className="block text-[11px] text-[#8B93A7] mb-1"
              >
                Конец (сек)
              </label>
              <input
                id="step-end-input"
                type="number"
                step={0.1}
                min={0.2}
                value={step.endTime}
                onChange={(e) =>
                  onUpdateStep(step.id, { endTime: Math.max(0.2, Number(e.target.value)) })
                }
                className="w-full h-8 px-2.5 text-xs font-mono tabular-nums bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="trigger-word-input"
              className="block text-[11px] text-[#8B93A7] mb-1"
            >
              Ключевая фраза голоса (triggerWord)
            </label>
            <input
              id="trigger-word-input"
              type="text"
              value={step.triggerWord}
              onChange={(e) => onUpdateStep(step.id, { triggerWord: e.target.value })}
              className="w-full h-8 px-2.5 text-xs bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          {step.action === 'show_wrong_branch' && (
            <div>
              <label
                htmlFor="wrong-expr-input"
                className="block text-[11px] text-[#FF5D6C] mb-1"
              >
                Ошибочное выражение (перечёркивается ✕)
              </label>
              <input
                id="wrong-expr-input"
                type="text"
                value={step.wrongExpression ?? ''}
                onChange={(e) => onUpdateStep(step.id, { wrongExpression: e.target.value })}
                className="w-full h-8 px-2.5 text-xs font-mono bg-[#0B0C10] text-[#F5F7FA] border border-[#FF5D6C]/50 rounded-md focus:outline-none focus:border-[#FF5D6C]"
              />
            </div>
          )}
        </div>

        {/* L1 Cards One-Click Editor */}
        <div className="space-y-2.5 pt-3 border-t border-[#1D212D]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#D6DBE7]">
              Плашки слотов (L1)
            </span>
            <button
              type="button"
              onClick={addCard}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-[var(--studio-accent)] hover:bg-white/5 rounded transition-colors whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              Плашка
            </button>
          </div>

          {cards.length === 0 ? (
            <p className="text-xs text-[#7F889E]">
              На этом шаге плашки не отображаются. Нажмите «+ Плашка», чтобы добавить слот.
            </p>
          ) : (
            <div className="space-y-2">
              {cards.map((card, idx) => (
                <div
                  key={`${card.id}_${idx}`}
                  className="flex items-center gap-2 p-2 bg-[#0B0C10] border border-[#222736] rounded-md"
                >
                  <input
                    type="text"
                    aria-label={`Текст плашки ${idx + 1}`}
                    value={card.text}
                    onChange={(e) => updateCard(idx, { text: e.target.value })}
                    className="w-24 h-7 px-2 text-xs font-mono font-semibold bg-[#141720] text-[#F5F7FA] border border-[#282E3F] rounded focus:outline-none focus:border-[var(--studio-accent)]"
                  />

                  <div className="flex items-center gap-1 flex-1">
                    {cardSwatches.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        aria-label={`Цвет плашки ${card.text}: ${sw.label}`}
                        title={sw.label}
                        onClick={() => updateCard(idx, { color: sw.color })}
                        style={{ backgroundColor: sw.hex }}
                        className={`w-5 h-5 rounded-sm transition-transform ${
                          card.color === sw.color
                            ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0B0C10] scale-105'
                            : 'opacity-55 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    aria-label={`Перечеркнуть плашку ${card.text}`}
                    title="Перечеркнуть как ошибку"
                    onClick={() =>
                      updateCard(idx, {
                        crossedOut: !card.crossedOut,
                        errorLabel: !card.crossedOut ? 'ошибка' : undefined,
                      })
                    }
                    className={`w-7 h-7 inline-flex items-center justify-center rounded transition-colors ${
                      card.crossedOut
                        ? 'bg-[#FF5D6C]/20 text-[#FF5D6C]'
                        : 'text-[#7F889E] hover:text-white'
                    }`}
                  >
                    <Slash className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    aria-label={`Удалить плашку ${card.text}`}
                    onClick={() => removeCard(idx)}
                    className="w-7 h-7 inline-flex items-center justify-center rounded text-[#7F889E] hover:text-[#FF5D6C] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Captions & Annotations */}
        <div className="space-y-2.5 pt-3 border-t border-[#1D212D]">
          <span className="block text-xs font-semibold text-[#D6DBE7]">Подписи и аннотации</span>
          <div>
            <label htmlFor="caption-1-input" className="block text-[11px] text-[#8B93A7] mb-1">
              Нижняя подпись (строка 1)
            </label>
            <input
              id="caption-1-input"
              type="text"
              value={step.caption}
              onChange={(e) => onUpdateStep(step.id, { caption: e.target.value })}
              className="w-full h-8 px-2.5 text-xs bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>
          <div>
            <label htmlFor="caption-2-input" className="block text-[11px] text-[#8B93A7] mb-1">
              Нижняя подпись (строка 2)
            </label>
            <input
              id="caption-2-input"
              type="text"
              value={step.captionAccent ?? ''}
              onChange={(e) => onUpdateStep(step.id, { captionAccent: e.target.value })}
              className="w-full h-8 px-2.5 text-xs bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#B6BECF] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(step.captionAccentColored)}
              onChange={(e) =>
                onUpdateStep(step.id, { captionAccentColored: e.target.checked })
              }
              className="accent-[var(--studio-accent)] rounded"
            />
            Выделить вторую строку акцентным цветом
          </label>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label htmlFor="sub-eq-input" className="block text-[11px] text-[#8B93A7] mb-1">
                Промежуточная строка
              </label>
              <input
                id="sub-eq-input"
                type="text"
                placeholder="например, = или II · 3 = 6"
                value={step.subEquation ?? ''}
                onChange={(e) =>
                  onUpdateStep(step.id, {
                    subEquation: e.target.value || undefined,
                  })
                }
                className="w-full h-8 px-2.5 text-xs font-mono bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
            <div>
              <label htmlFor="annot-input" className="block text-[11px] text-[#8B93A7] mb-1">
                Выноска под токеном
              </label>
              <input
                id="annot-input"
                type="text"
                placeholder="умножаем ×3 / всегда II"
                value={step.annotationText ?? ''}
                onChange={(e) =>
                  onUpdateStep(step.id, {
                    annotationText: e.target.value || undefined,
                  })
                }
                className="w-full h-8 px-2.5 text-xs bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Real Zod & AST Validation Footer */}
      <div className="px-4 py-2.5 border-t border-[#1E222E] bg-[#0E1016] text-xs">
        {errorCount === 0 && warningCount === 0 ? (
          <div className="flex items-center gap-2 text-[#2EE6B8]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Схема Zod и токены формулы проверены</span>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#FFBE42]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                Ошибок: {errorCount} · Предупреждений: {warningCount}
              </span>
            </div>
            <p className="text-[11px] text-[#9AA3B8] truncate">
              {validationIssues[0]?.message}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
