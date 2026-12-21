import { Bookmark, Download, Layers, Search, Trash2, Volume2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LangMode, StudyPreferences, Topic, VocabWord } from '../types';
import {
  downloadWordsCsv,
  getPrimaryHanzi,
  isSpeechSupported,
  normalizeQuery,
  speakMandarin,
} from '../utils/study';

interface BookmarksViewProps {
  words: VocabWord[];
  topicMap: Map<number, Topic>;
  bookmarks: Set<string>;
  onToggleBookmark: (wordId: string) => void;
  onClearBookmarks: () => void;
  prefs: StudyPreferences;
  onStudyBookmarks: () => void;
  onQuizBookmarks: () => void;
  onGoBrowse: () => void;
}

export default function BookmarksView({
  words,
  topicMap,
  bookmarks,
  onToggleBookmark,
  onClearBookmarks,
  prefs,
  onStudyBookmarks,
  onQuizBookmarks,
  onGoBrowse,
}: BookmarksViewProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const speechAvailable = useMemo(() => isSpeechSupported(), []);

  const savedWords = useMemo(() => {
    const q = normalizeQuery(query);
    const qCompact = q.replace(/\s+/g, '');
    return words.filter((word) => {
      if (!bookmarks.has(word.id)) return false;
      if (!q) return true;
      return (
        word.simplified.includes(query.trim()) ||
        word.traditional.includes(query.trim()) ||
        word.pinyinPlain.includes(q) ||
        (qCompact && word.pinyinCompact.includes(qCompact)) ||
        word.en.toLowerCase().includes(q) ||
        word.ru.toLowerCase().includes(q)
      );
    });
  }, [words, bookmarks, query]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-5 border-b border-[#E2E5EB] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280] tabular-nums">
            <span>{bookmarks.size.toLocaleString()} saved locally</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] sm:text-4xl">
            Bookmarks
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563]">
            Review difficult terms saved in this browser, practice them as flashcards, or export them to CSV.
          </p>
        </div>

        {bookmarks.size > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStudyBookmarks}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#E2E5EB] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6] whitespace-nowrap"
            >
              <Layers className="h-4 w-4 text-[#4B5563]" />
              Study Flashcards
            </button>
            <button
              type="button"
              onClick={onQuizBookmarks}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-[#111827] px-4 text-sm font-medium text-white hover:bg-[#1F2937] whitespace-nowrap"
            >
              Quiz Saved
            </button>
          </div>
        )}
      </section>

      {bookmarks.size === 0 ? (
        <div className="rounded-lg border border-[#E2E5EB] bg-white px-6 py-16 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-[#9CA3AF]" />
          <h2 className="font-display mt-4 text-xl font-medium text-[#111827]">No bookmarks yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#6B7280]">
            Click the bookmark icon on any vocabulary row or flashcard to build your personal review list.
          </p>
          <button
            type="button"
            onClick={onGoBrowse}
            className="mt-5 cursor-pointer rounded-md bg-[#B33224] px-4 py-2 text-sm font-medium text-white hover:bg-[#96271C]"
          >
            Browse Vocabulary
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved words..."
                aria-label="Search saved words"
                className="h-10 w-full rounded-md border border-[#D8DCE4] bg-white pr-8 pl-9 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#B33224] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#6B7280] hover:text-[#111827]"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-4 text-xs font-medium">
              <button
                type="button"
                onClick={() => downloadWordsCsv(savedWords, topicMap, 'hsk-7-9-bookmarks.csv')}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[#111827] hover:text-[#B33224]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>

              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <span className="text-[#4B5563]">Clear all?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearBookmarks();
                      setConfirmClear(false);
                    }}
                    className="cursor-pointer font-semibold text-[#B33224] hover:underline"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="cursor-pointer text-[#6B7280] hover:text-[#111827]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[#6B7280] hover:text-[#B33224]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-[#EEF0F4] overflow-hidden rounded-lg border border-[#E2E5EB] bg-white">
            {savedWords.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-[#6B7280]">
                No saved words match “{query}”.
              </p>
            ) : (
              savedWords.map((word) => {
                const topic = topicMap.get(word.topicId);
                return (
                  <div
                    key={word.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="font-hanzi text-2xl font-medium text-[#111827]">
                        {getPrimaryHanzi(word, prefs.script)}
                      </span>
                      <span className="text-sm font-medium text-[#B33224]">{word.pinyin}</span>
                      <div className="text-sm text-[#1F2937]">
                        {(prefs.lang === LangMode.Both || prefs.lang === LangMode.En) && (
                          <span className="font-medium">{word.en}</span>
                        )}
                        {prefs.lang === LangMode.Both && (
                          <span className="mx-2 text-[#9CA3AF]" aria-hidden="true">
                            ·
                          </span>
                        )}
                        {(prefs.lang === LangMode.Both || prefs.lang === LangMode.Ru) && (
                          <span className="text-[#4B5563]">{word.ru}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {topic && (
                        <span className="mr-2 text-xs text-[#6B7280] tabular-nums">
                          {topic.code} · {topic.titleEn}
                        </span>
                      )}
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() => speakMandarin(word.simplified)}
                          aria-label={`Pronounce ${word.simplified}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(word.id)}
                        aria-label={`Remove ${word.simplified} from bookmarks`}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded px-2.5 text-xs font-medium text-[#B33224] hover:bg-[#FBF2F1]"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
