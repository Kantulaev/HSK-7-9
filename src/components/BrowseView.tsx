import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Layers,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  ExamplesMap,
  LangMode,
  MasteryStatus,
  ScriptMode,
  StudyPreferences,
  Topic,
  VocabWord,
} from '../types';
import ExamplesPanel from './ExamplesPanel';
import {
  downloadWordsCsv,
  getPrimaryHanzi,
  isSpeechSupported,
  normalizeQuery,
  speakMandarin,
} from '../utils/study';

interface BrowseViewProps {
  topics: Topic[];
  words: VocabWord[];
  topicMap: Map<number, Topic>;
  selectedTopicId: number | 'all';
  onSelectTopic: (topicId: number | 'all') => void;
  bookmarks: Set<string>;
  onToggleBookmark: (wordId: string) => void;
  mastery: Record<string, MasteryStatus>;
  onSetMastery: (wordId: string, status: MasteryStatus) => void;
  prefs: StudyPreferences;
  onUpdatePrefs: (patch: Partial<StudyPreferences>) => void;
  examplesMap: ExamplesMap;
  onStudyFlashcards: (topicId: number | 'all') => void;
  onStartQuiz: (topicId: number | 'all') => void;
}

const PAGE_SIZE = 50;

export default function BrowseView({
  topics,
  words,
  topicMap,
  selectedTopicId,
  onSelectTopic,
  bookmarks,
  onToggleBookmark,
  mastery,
  onSetMastery,
  prefs,
  onUpdatePrefs,
  examplesMap,
  onStudyFlashcards,
  onStartQuiz,
}: BrowseViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MasteryStatus>('all');
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const speechAvailable = useMemo(() => isSpeechSupported(), []);

  const toggleExpanded = (wordId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(wordId)) next.delete(wordId);
      else next.add(wordId);
      return next;
    });
  };

  useEffect(() => {
    setPage(1);
  }, [search, selectedTopicId, statusFilter]);

  const activeTopic = selectedTopicId === 'all' ? null : topicMap.get(selectedTopicId) ?? null;

  const filteredWords = useMemo(() => {
    const q = normalizeQuery(search);
    const qCompact = q.replace(/\s+/g, '');

    return words.filter((word) => {
      if (selectedTopicId !== 'all' && word.topicId !== selectedTopicId) {
        return false;
      }
      const wordStatus = mastery[word.id] ?? MasteryStatus.Unseen;
      if (statusFilter !== 'all' && wordStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;

      if (word.simplified.includes(search.trim()) || word.traditional.includes(search.trim())) {
        return true;
      }
      if (qCompact && word.pinyinCompact.includes(qCompact)) {
        return true;
      }
      if (word.pinyinPlain.includes(q)) {
        return true;
      }
      if (word.en.toLowerCase().includes(q) || word.ru.toLowerCase().includes(q)) {
        return true;
      }
      const topic = topicMap.get(word.topicId);
      if (
        topic &&
        (topic.titleEn.toLowerCase().includes(q) ||
          topic.titleRu.toLowerCase().includes(q) ||
          topic.code === q)
      ) {
        return true;
      }
      return false;
    });
  }, [words, search, selectedTopicId, statusFilter, mastery, topicMap]);

  const totalPages = Math.max(1, Math.ceil(filteredWords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageWords = filteredWords.slice(pageStart, pageStart + PAGE_SIZE);

  const scopeWordsCount = useMemo(() => {
    if (selectedTopicId === 'all') return words.length;
    return activeTopic?.wordCount ?? 0;
  }, [selectedTopicId, words.length, activeTopic]);

  const scopeMasteredCount = useMemo(() => {
    let count = 0;
    for (const w of words) {
      if (selectedTopicId !== 'all' && w.topicId !== selectedTopicId) continue;
      if (mastery[w.id] === MasteryStatus.Mastered) count += 1;
    }
    return count;
  }, [words, selectedTopicId, mastery]);

  const cycleMastery = (wordId: string) => {
    const current = mastery[wordId] ?? MasteryStatus.Unseen;
    const next =
      current === MasteryStatus.Unseen
        ? MasteryStatus.Learning
        : current === MasteryStatus.Learning
          ? MasteryStatus.Mastered
          : MasteryStatus.Unseen;
    onSetMastery(wordId, next);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-5 border-b border-[#E2E5EB] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6B7280] tabular-nums">
            <span>{activeTopic ? `Topic ${activeTopic.code}` : `${topics.length} topics`}</span>
            <span aria-hidden="true">·</span>
            <span>{scopeWordsCount.toLocaleString()} entries</span>
            <span aria-hidden="true">·</span>
            <span>{scopeMasteredCount.toLocaleString()} mastered</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] sm:text-4xl">
            {activeTopic ? `${activeTopic.titleEn}` : 'Chinese–Russian–English Lexicon'}
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563]">
            {activeTopic
              ? activeTopic.titleRu
              : 'Search simplified or traditional characters, tone-insensitive pinyin, Russian, or English definitions across the full HSK 7–9 word list.'}
          </p>
          {activeTopic && (activeTopic.sourceEn || activeTopic.sourceRu) && (
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#6B7280]">
              {activeTopic.sourceEn && (
                <a
                  href={activeTopic.sourceEn}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#111827] hover:underline"
                >
                  Source (EN) <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {activeTopic.sourceRu && (
                <a
                  href={activeTopic.sourceRu}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#111827] hover:underline"
                >
                  Источник (RU) <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onSelectTopic('all')}
                className="cursor-pointer font-medium text-[#B33224] hover:underline"
              >
                Show all topics
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onStudyFlashcards(selectedTopicId)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#E2E5EB] bg-white px-4 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F3F4F6] whitespace-nowrap shrink-0"
          >
            <Layers className="h-4 w-4 text-[#4B5563]" />
            Study Flashcards
          </button>
          <button
            type="button"
            onClick={() => onStartQuiz(selectedTopicId)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-[#111827] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] whitespace-nowrap shrink-0"
          >
            Quiz This Set
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Hanzi, pinyin (e.g. baozhu), Russian, or English..."
              aria-label="Search vocabulary"
              className="h-11 w-full rounded-md border border-[#D8DCE4] bg-white pr-10 pl-10 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#B33224] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedTopicId === 'all' ? 'all' : String(selectedTopicId)}
              onChange={(e) => {
                const val = e.target.value;
                onSelectTopic(val === 'all' ? 'all' : Number.parseInt(val, 10));
              }}
              aria-label="Filter by topic"
              className="h-11 w-full rounded-md border border-[#D8DCE4] bg-white px-3 text-sm text-[#111827] focus:border-[#B33224] focus:outline-none"
            >
              <option value="all">All 132 topics</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.code}. {topic.titleEn} ({topic.wordCount})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | MasteryStatus)}
              aria-label="Filter by progress status"
              className="h-11 w-full rounded-md border border-[#D8DCE4] bg-white px-3 text-sm text-[#111827] focus:border-[#B33224] focus:outline-none"
            >
              <option value="all">All progress states</option>
              <option value={MasteryStatus.Unseen}>Unseen</option>
              <option value={MasteryStatus.Learning}>Learning</option>
              <option value={MasteryStatus.Mastered}>Mastered</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex rounded-md border border-[#E2E5EB] bg-[#ECEFF3] p-0.5"
              role="group"
              aria-label="Script mode"
            >
              {(
                [
                  { id: ScriptMode.Simplified, label: 'Simplified' },
                  { id: ScriptMode.Traditional, label: 'Traditional' },
                  { id: ScriptMode.Both, label: 'Both' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ script: option.id })}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    prefs.script === option.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div
              className="inline-flex rounded-md border border-[#E2E5EB] bg-[#ECEFF3] p-0.5"
              role="group"
              aria-label="Translation language"
            >
              {(
                [
                  { id: LangMode.Both, label: 'RU + EN' },
                  { id: LangMode.En, label: 'EN' },
                  { id: LangMode.Ru, label: 'RU' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ lang: option.id })}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    prefs.lang === option.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ showPinyin: !prefs.showPinyin })}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                prefs.showPinyin
                  ? 'border-[#111827] bg-white text-[#111827]'
                  : 'border-[#E2E5EB] bg-transparent text-[#6B7280] hover:text-[#111827]'
              }`}
              aria-pressed={prefs.showPinyin}
            >
              {prefs.showPinyin ? 'Pinyin: On' : 'Pinyin: Off'}
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#6B7280] tabular-nums">
            <span>{filteredWords.length.toLocaleString()} results</span>
            <button
              type="button"
              onClick={() => {
                const name = activeTopic
                  ? `hsk-7-9-topic-${activeTopic.code}.csv`
                  : 'hsk-7-9-filtered.csv';
                downloadWordsCsv(filteredWords, topicMap, name);
              }}
              disabled={filteredWords.length === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#111827] hover:text-[#B33224] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#E2E5EB] bg-white">
        {pageWords.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="font-display text-xl font-medium text-[#111827]">No matching entries</p>
            <p className="mt-1 max-w-md text-sm text-[#6B7280]">
              Try searching with a different keyword, clearing the tone filter, or switching back to all 132 topics.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                onSelectTopic('all');
              }}
              className="mt-5 cursor-pointer rounded-md border border-[#D8DCE4] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E5EB] bg-[#FAFAFB] text-xs font-medium text-[#6B7280]">
                  <th className="w-16 py-3 pl-4 pr-2 font-medium tabular-nums">No.</th>
                  <th className="w-44 py-3 px-3 font-medium">Hanzi</th>
                  {prefs.showPinyin && <th className="w-36 py-3 px-3 font-medium">Pinyin</th>}
                  <th className="py-3 px-3 font-medium">Translation</th>
                  <th className="w-48 py-3 px-3 font-medium">Topic</th>
                  <th className="w-56 py-3 pl-2 pr-4 text-right font-medium">Study</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageWords.map((word) => {
                  const topic = topicMap.get(word.topicId);
                  const isSaved = bookmarks.has(word.id);
                  const status = mastery[word.id] ?? MasteryStatus.Unseen;
                  const primaryHanzi = getPrimaryHanzi(word, prefs.script);
                  const showTraditionalSecondary =
                    prefs.script === ScriptMode.Both && word.traditional !== word.simplified;
                  const wordExamples = examplesMap[word.id];
                  const isExpanded = expandedIds.has(word.id);
                  const colSpan = prefs.showPinyin ? 6 : 5;

                  return (
                    <Fragment key={word.id}>
                      <tr className="align-middle transition-colors hover:bg-[#F9FAFB]">
                        <td className="py-3.5 pl-4 pr-2 font-mono text-xs text-[#6B7280] tabular-nums">
                          {topic?.code ?? String(word.topicId).padStart(3, '0')}.{String(word.index).padStart(2, '0')}
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-baseline gap-2">
                            <span className="font-hanzi text-2xl font-medium tracking-wide text-[#111827]">
                              {primaryHanzi}
                            </span>
                            {showTraditionalSecondary && (
                              <span className="font-hanzi text-sm text-[#6B7280]">
                                {word.traditional}
                              </span>
                            )}
                          </div>
                        </td>

                        {prefs.showPinyin && (
                          <td className="py-3.5 px-3 text-sm font-medium text-[#B33224]">
                            {word.pinyin}
                          </td>
                        )}

                        <td className="py-3.5 px-3 text-sm leading-relaxed text-[#1F2937]">
                          {(prefs.lang === LangMode.Both || prefs.lang === LangMode.En) && (
                            <div className="font-medium text-[#111827]">{word.en}</div>
                          )}
                          {(prefs.lang === LangMode.Both || prefs.lang === LangMode.Ru) && (
                            <div className={prefs.lang === LangMode.Both ? 'mt-0.5 text-[#4B5563]' : 'font-medium text-[#111827]'}>
                              {word.ru}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-xs text-[#6B7280]">
                          {topic && (
                            <button
                              type="button"
                              onClick={() => onSelectTopic(topic.id)}
                              className="cursor-pointer text-left hover:text-[#111827] hover:underline"
                            >
                              {topic.titleEn}
                            </button>
                          )}
                        </td>

                        <td className="py-3.5 pl-2 pr-4">
                          <div className="flex items-center justify-end gap-1">
                            {wordExamples && wordExamples.length > 0 && (
                              <button
                                type="button"
                                onClick={() => toggleExpanded(word.id)}
                                aria-expanded={isExpanded}
                                title="Show example sentences"
                                className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                                  isExpanded
                                    ? 'bg-[#FBF2F1] text-[#B33224]'
                                    : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                                }`}
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                <span>{isExpanded ? 'Hide' : 'Examples'}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => cycleMastery(word.id)}
                              title="Cycle status: Unseen, Learning, Mastered"
                              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                                status === MasteryStatus.Mastered
                                  ? 'text-[#065F46] hover:bg-[#ECFDF5]'
                                  : status === MasteryStatus.Learning
                                    ? 'text-[#92400E] hover:bg-[#FFFBEB]'
                                    : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]'
                              }`}
                            >
                              {status === MasteryStatus.Mastered && <Check className="h-3.5 w-3.5" />}
                              {status === MasteryStatus.Learning && <Clock className="h-3.5 w-3.5" />}
                              <span>
                                {status === MasteryStatus.Mastered
                                  ? 'Mastered'
                                  : status === MasteryStatus.Learning
                                    ? 'Learning'
                                    : 'Mark'}
                              </span>
                            </button>

                            {speechAvailable && (
                              <button
                                type="button"
                                onClick={() => speakMandarin(word.simplified)}
                                aria-label={`Pronounce ${word.simplified}`}
                                title="Listen (Mandarin)"
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onToggleBookmark(word.id)}
                              aria-label={isSaved ? `Remove ${word.simplified} from bookmarks` : `Bookmark ${word.simplified}`}
                              aria-pressed={isSaved}
                              className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded transition-colors ${
                                isSaved
                                  ? 'text-[#B33224] hover:bg-[#FBF2F1]'
                                  : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]'
                              }`}
                            >
                              <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && wordExamples && wordExamples.length > 0 && (
                        <tr className="bg-[#FAFAFB]">
                          <td colSpan={colSpan} className="px-6 py-5 sm:px-10">
                            <ExamplesPanel examples={wordExamples} targetHanzi={word.simplified} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredWords.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E5EB] bg-[#FAFAFB] px-4 py-3 text-xs text-[#4B5563] tabular-nums">
            <span>
              Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filteredWords.length)} of{' '}
              {filteredWords.length.toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded border border-[#D8DCE4] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="px-2 font-mono text-xs text-[#111827]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded border border-[#D8DCE4] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
