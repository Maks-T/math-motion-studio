import React, { useMemo, useState } from 'react';
import { Search, Play, Sparkles } from 'lucide-react';
import { SUBJECT_THEMES, SubjectId } from '../core/dsl';
import { getSubject } from '../core/plugin';
import { ScriptLibraryItem } from '../catalog';

interface ScriptLibraryViewProps {
  library: ScriptLibraryItem[];
  activeManifestId: string;
  onOpenInStudio: (item: ScriptLibraryItem) => void;
  onSendToDirector: (item: ScriptLibraryItem) => void;
}

export const ScriptLibraryView: React.FC<ScriptLibraryViewProps> = ({
  library,
  activeManifestId,
  onOpenInStudio,
  onSendToDirector,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('chemistry');
  const [query, setQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState<string>(library[0]?.code ?? 'Х-01');

  const chemCount = useMemo(
    () => library.filter((i) => i.subject === 'chemistry').length,
    [library]
  );
  const algCount = useMemo(
    () => library.filter((i) => i.subject === 'algebra').length,
    [library]
  );

  const filtered = useMemo(() => {
    const bySubject =
      subjectFilter === 'all'
        ? library
        : library.filter((item) => item.subject === subjectFilter);

    const q = query.trim().toLowerCase();
    if (!q) return bySubject;
    return bySubject.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.expression.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.manifest.script.toLowerCase().includes(q)
    );
  }, [library, subjectFilter, query]);

  const groupedModules = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        subject: SubjectId;
        title: string;
        textbookRef?: string;
        order: number;
        items: ScriptLibraryItem[];
      }
    >();

    for (const item of filtered) {
      const key = `${item.subject}/${item.module}`;
      let group = groups.get(key);
      if (!group) {
        const mod = getSubject(item.subject).modules.find((m) => m.id === item.module);
        group = {
          key,
          subject: item.subject,
          title: mod?.title ?? item.module,
          textbookRef: mod?.textbookRef,
          order: mod?.order ?? 999,
          items: [],
        };
        groups.set(key, group);
      }
      group.items.push(item);
    }

    const subjectRank: Record<SubjectId, number> = { chemistry: 0, algebra: 1, physics: 2 };
    return Array.from(groups.values()).sort(
      (a, b) => subjectRank[a.subject] - subjectRank[b.subject] || a.order - b.order
    );
  }, [filtered]);

  const activePreview =
    filtered.find((i) => i.code === selectedCode) ?? filtered[0] ?? null;

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_420px] bg-[#0B0C10]">
      {/* Left: High-Density Table of Scripts */}
      <div className="flex flex-col min-h-0 border-r border-[#1E222E]">
        <div className="px-6 py-4 border-b border-[#1E222E] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-[#F5F7FA]">
              Библиотека сценариев
            </h1>
            <p className="text-xs text-[#8B93A7] mt-0.5">
              Химия (§7–§9 учебника: {chemCount} роликов) · Алгебра ({algCount} роликов)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Фильтр библиотеки по предмету"
              className="inline-flex items-center p-0.5 bg-[#111319] border border-[#242938] rounded-md"
            >
              {(
                [
                  { id: 'chemistry', label: `Химия (${chemCount})` },
                  { id: 'algebra', label: `Алгебра (${algCount})` },
                  { id: 'all', label: `Все (${library.length})` },
                ] as const
              ).map((tab) => {
                const active = subjectFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSubjectFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--studio-accent)] text-[#07131A] font-semibold'
                        : 'text-[#8B93A7] hover:text-[#E6E8EE]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-60">
              <Search className="w-3.5 h-3.5 text-[#7F889E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по теме или формуле..."
                aria-label="Поиск по сценариям"
                className="w-full h-9 pl-8 pr-3 text-xs bg-[#111319] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8B93A7]">
              По запросу «{query}» сценариев не найдено.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#111319] border-b border-[#1E222E] text-[11px] font-medium text-[#8B93A7]">
                <tr>
                  <th className="py-2.5 pl-6 pr-3 w-16">№</th>
                  <th className="py-2.5 px-3">Сценарий</th>
                  <th className="py-2.5 px-3">Формула</th>
                  <th className="py-2.5 px-3 text-right">Длит.</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181B25] text-sm">
                {groupedModules.map((group) => {
                  const groupTheme = SUBJECT_THEMES[group.subject];
                  return (
                    <React.Fragment key={group.key}>
                      <tr className="bg-[#0E1017]">
                        <td
                          colSpan={5}
                          className="py-2 pl-6 pr-6 text-[11px] font-semibold uppercase tracking-wider text-[#8B93A7]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2">
                              <span
                                className="inline-block w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: groupTheme.uiAccent }}
                                aria-hidden="true"
                              />
                              {subjectFilter === 'all' && (
                                <span style={{ color: groupTheme.uiAccent }}>
                                  {groupTheme.label} ·
                                </span>
                              )}
                              {group.textbookRef && (
                                <span className="text-[#CBD2E1]">{group.textbookRef}</span>
                              )}
                              <span className="text-[#CBD2E1]">{group.title}</span>
                            </span>
                            <span className="font-mono tabular-nums text-[#6E778C]">
                              {group.items.length}
                            </span>
                          </div>
                        </td>
                      </tr>
                      {group.items.map((item) => {
                        const isActive = item.manifest.id === activeManifestId;
                        const isFocused = activePreview?.code === item.code;
                        const itemTheme = SUBJECT_THEMES[item.subject];
                        return (
                          <tr
                            key={item.code}
                            onClick={() => setSelectedCode(item.code)}
                            className={`cursor-pointer transition-colors ${
                              isFocused ? 'bg-[#151924]' : 'hover:bg-[#11141D]'
                            }`}
                          >
                            <td className="py-3 pl-6 pr-3 font-mono tabular-nums text-xs text-[#8B93A7]">
                              {item.code}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-medium text-[#F5F7FA] text-sm">
                                {item.title}
                              </div>
                              <div className="text-xs text-[#7F889E] flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span style={{ color: itemTheme.uiAccent }}>{itemTheme.label}</span>
                                <span aria-hidden="true">·</span>
                                <span>{item.topic}</span>
                                {item.hasReferenceVideo && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#D4F32A]">Есть видео-референс</span>
                                  </>
                                )}
                                {isActive && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[var(--studio-secondary)]">
                                      Открыт в студии
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td
                              className="py-3 px-3 font-mono text-xs"
                              style={{ color: itemTheme.colors.orange }}
                            >
                              {item.expression}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[#8B93A7]">
                              {item.durationSec.toFixed(0)}с
                            </td>
                            <td className="py-3 pl-3 pr-6 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenInStudio(item);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F5F7FA] bg-[#1C212F] hover:bg-[#262D40] border border-[#2B3347] rounded-md transition-colors whitespace-nowrap"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                Открыть
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Right: Script Text Preview */}
      <aside className="flex flex-col min-h-0 bg-[#111319] p-6">
        {activePreview ? (
          <>
            <div className="pb-4 border-b border-[#1E222E]">
              <div className="flex items-center gap-2 text-xs text-[#8B93A7] font-mono">
                <span style={{ color: SUBJECT_THEMES[activePreview.subject].uiAccent }}>
                  {SUBJECT_THEMES[activePreview.subject].categoryLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{activePreview.fileName}</span>
              </div>
              <h2 className="text-base font-semibold text-[#F5F7FA] mt-1">
                {activePreview.title}
              </h2>
              <div
                className="text-sm font-mono mt-1.5"
                style={{ color: SUBJECT_THEMES[activePreview.subject].uiSecondary }}
              >
                {activePreview.expression}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 text-sm leading-relaxed text-[#CBD2E1] whitespace-pre-line">
              {activePreview.manifest.script}
            </div>

            <div className="pt-4 border-t border-[#1E222E] flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenInStudio(activePreview)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[#07131A] rounded-md transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Открыть в студии
              </button>
              <button
                type="button"
                onClick={() => onSendToDirector(activePreview)}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-medium text-[#E6E8EE] bg-[#1A1F2B] hover:bg-[#232A3A] border border-[#2C3346] rounded-md transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--studio-secondary)]" />
                В ИИ-Режиссёр
              </button>
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
};
