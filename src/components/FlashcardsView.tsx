import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExamplesMap,
  LangMode,
  MasteryStatus,
  ScriptMode,
  StudyPreferences,
  StudyScope,
  Topic,
  VocabWord,
} from '../types';
import ExamplesPanel from './ExamplesPanel';
import {
  getPrimaryHanzi,
  isSpeechSupported,
  shuffleArray,
  speakMandarin,
} from '../utils/study';

interface FlashcardsViewProps {
  topics: Topic[];
  words: VocabWord[];
  topicMap: Map<number, Topic>;
  scope: StudyScope;
  onChangeScope: (scope: StudyScope) => void;
  bookmarks: Set<string>;
  onToggleBookmark: (wordId: string) => void;
  mastery: Record<string, MasteryStatus>;
  onSetMastery: (wordId: string, status: MasteryStatus) => void;
  prefs: StudyPreferences;
  onUpdatePrefs: (patch: Partial<StudyPreferences>) => void;
  examplesMap: ExamplesMap;
}

function scopeToSelectValue(scope: StudyScope): string {
  if (scope.kind === 'topic') return `topic:${scope.topicId}`;
  if (scope.kind === 'bookmarks') return 'bookmarks';
  if (scope.kind === 'status') return `status:${scope.status}`;
  return 'all';
}

function selectValueToScope(value: string): StudyScope {
  if (value.startsWith('topic:')) {
    return { kind: 'topic', topicId: Number.parseInt(value.slice(6), 10) };
  }
  if (value === 'bookmarks') return { kind: 'bookmarks' };
  if (value === 'status:learning') return { kind: 'status', status: MasteryStatus.Learning };
  if (value === 'status:unseen') return { kind: 'status', status: MasteryStatus.Unseen };
  return { kind: 'all' };
}

export default function FlashcardsView({
  topics,
  words,
  topicMap,
  scope,
  onChangeScope,
  bookmarks,
  onToggleBookmark,
  mastery,
  onSetMastery,
  prefs,
  onUpdatePrefs,
  examplesMap,
}: FlashcardsViewProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const speechAvailable = useMemo(() => isSpeechSupported(), []);

  const deck = useMemo(() => {
    const filtered = words.filter((word) => {
      if (scope.kind === 'topic') return word.topicId === scope.topicId;
      if (scope.kind === 'bookmarks') return bookmarks.has(word.id);
      if (scope.kind === 'status') return (mastery[word.id] ?? MasteryStatus.Unseen) === scope.status;
      return true;
    });
    return shuffleSeed > 0 ? shuffleArray(filtered) : filtered;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, scope, shuffleSeed, scope.kind === 'bookmarks' ? bookmarks : null]);

  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
    setShowExamples(false);
  }, [scope, shuffleSeed]);

  useEffect(() => {
    setShowExamples(false);
  }, [cardIndex]);

  const safeIndex = deck.length > 0 ? Math.min(cardIndex, deck.length - 1) : 0;
  const currentWord = deck[safeIndex] ?? null;
  const currentTopic = currentWord ? topicMap.get(currentWord.topicId) : null;
  const currentStatus = currentWord ? mastery[currentWord.id] ?? MasteryStatus.Unseen : MasteryStatus.Unseen;
  const currentExamples = currentWord ? examplesMap[currentWord.id] : undefined;

  const masteredInDeck = useMemo(
    () => deck.reduce((acc, w) => acc + (mastery[w.id] === MasteryStatus.Mastered ? 1 : 0), 0),
    [deck, mastery]
  );

  const goPrev = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setCardIndex((prev) => (prev > 0 ? prev - 1 : deck.length - 1));
  }, [deck.length]);

  const goNext = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1 < deck.length ? prev + 1 : 0));
  }, [deck.length]);

  const markAndAdvance = useCallback(
    (status: MasteryStatus) => {
      if (!currentWord) return;
      onSetMastery(currentWord.id, status);
      if (deck.length > 1) {
        setIsFlipped(false);
        setCardIndex((prev) => (prev + 1 < deck.length ? prev + 1 : 0));
      }
    },
    [currentWord, deck.length, onSetMastery]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (!currentWord) return;

      if (event.code === 'Space') {
        event.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === '1') {
        markAndAdvance(MasteryStatus.Unseen);
      } else if (event.key === '2') {
        markAndAdvance(MasteryStatus.Learning);
      } else if (event.key === '3') {
        markAndAdvance(MasteryStatus.Mastered);
      } else if ((event.key === 'a' || event.key === 'A') && speechAvailable) {
        speakMandarin(currentWord.simplified);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentWord, goNext, goPrev, markAndAdvance, speechAvailable]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="flex flex-col gap-4 border-b border-[#E2E5EB] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280] tabular-nums">
            <span>{deck.length.toLocaleString()} cards in deck</span>
            <span aria-hidden="true">·</span>
            <span>{masteredInDeck.toLocaleString()} mastered</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] sm:text-4xl">
            Flashcards
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={scopeToSelectValue(scope)}
            onChange={(e) => onChangeScope(selectValueToScope(e.target.value))}
            aria-label="Flashcard deck scope"
            className="h-10 max-w-xs rounded-md border border-[#D8DCE4] bg-white px-3 text-sm text-[#111827] focus:border-[#B33224] focus:outline-none"
          >
            <option value="all">All 132 topics ({words.length})</option>
            <option value="bookmarks">Bookmarks ({bookmarks.size})</option>
            <option value="status:learning">Learning queue</option>
            <option value="status:unseen">Unseen only</option>
            <optgroup label="By Topic">
              {topics.map((t) => (
                <option key={t.id} value={`topic:${t.id}`}>
                  {t.code}. {t.titleEn} ({t.wordCount})
                </option>
              ))}
            </optgroup>
          </select>

          <button
            type="button"
            onClick={() => setShuffleSeed((s) => s + 1)}
            disabled={deck.length < 2}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md border border-[#D8DCE4] bg-white px-3.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Shuffle className="h-4 w-4 text-[#4B5563]" />
            Shuffle
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex rounded-md border border-[#E2E5EB] bg-[#ECEFF3] p-0.5"
            role="group"
            aria-label="Character script"
          >
            {(
              [
                { id: ScriptMode.Simplified, label: 'Simplified' },
                { id: ScriptMode.Traditional, label: 'Traditional' },
                { id: ScriptMode.Both, label: 'Both' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdatePrefs({ script: opt.id })}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  prefs.script === opt.id ? 'bg-white text-[#111827] shadow-xs' : 'text-[#4B5563]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onUpdatePrefs({ showPinyin: !prefs.showPinyin })}
            className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              prefs.showPinyin
                ? 'border-[#111827] bg-white text-[#111827]'
                : 'border-[#E2E5EB] text-[#6B7280]'
            }`}
            aria-pressed={prefs.showPinyin}
          >
            {prefs.showPinyin ? 'Front Pinyin: On' : 'Front Pinyin: Off'}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#6B7280] tabular-nums">
          {deck.length > 0 && (
            <span>
              Card {safeIndex + 1} of {deck.length.toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {!currentWord ? (
        <div className="rounded-lg border border-[#E2E5EB] bg-white px-6 py-20 text-center">
          <p className="font-display text-xl font-medium text-[#111827]">This deck is empty</p>
          <p className="mt-1 text-sm text-[#6B7280]">
            Pick another topic or add bookmarks from Browse to study here.
          </p>
          <button
            type="button"
            onClick={() => onChangeScope({ kind: 'all' })}
            className="mt-5 cursor-pointer rounded-md bg-[#B33224] px-4 py-2 text-sm font-medium text-white hover:bg-[#96271C]"
          >
            Study All Words
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flashcard-perspective">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setIsFlipped((prev) => !prev);
                }
              }}
              aria-label={isFlipped ? 'Show card front' : 'Reveal translation'}
              className={`flashcard-inner relative h-80 w-full cursor-pointer sm:h-96 ${
                isFlipped ? 'is-flipped' : ''
              }`}
            >
              {/* Front Face */}
              <div className="flashcard-face absolute inset-0 flex flex-col justify-between rounded-xl border border-[#D8DCE4] bg-white p-6 shadow-xs sm:p-8">
                <div className="flex items-center justify-between gap-3 text-xs text-[#6B7280]">
                  <span className="truncate tabular-nums">
                    {currentTopic ? `${currentTopic.code} · ${currentTopic.titleEn}` : ''}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {speechAvailable && (
                      <button
                        type="button"
                        onClick={() => speakMandarin(currentWord.simplified)}
                        aria-label={`Pronounce ${currentWord.simplified}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(currentWord.id)}
                      aria-label={
                        bookmarks.has(currentWord.id) ? 'Remove bookmark' : 'Add bookmark'
                      }
                      aria-pressed={bookmarks.has(currentWord.id)}
                      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md ${
                        bookmarks.has(currentWord.id)
                          ? 'text-[#B33224] hover:bg-[#FBF2F1]'
                          : 'text-[#6B7280] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      <Bookmark
                        className="h-4 w-4"
                        fill={bookmarks.has(currentWord.id) ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center text-center">
                  <div className="font-hanzi text-5xl font-semibold tracking-wide text-[#111827] sm:text-6xl">
                    {getPrimaryHanzi(currentWord, prefs.script)}
                  </div>
                  {prefs.script === ScriptMode.Both &&
                    currentWord.traditional !== currentWord.simplified && (
                      <div className="font-hanzi mt-2 text-2xl text-[#6B7280]">
                        {currentWord.traditional}
                      </div>
                    )}
                  {prefs.showPinyin && (
                    <div className="mt-4 text-lg font-medium text-[#B33224]">
                      {currentWord.pinyin}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span>
                    {currentStatus === MasteryStatus.Mastered
                      ? 'Status: Mastered'
                      : currentStatus === MasteryStatus.Learning
                        ? 'Status: Learning'
                        : 'Status: Unseen'}
                  </span>
                  <span>Click or press Space to reveal</span>
                </div>
              </div>

              {/* Back Face */}
              <div className="flashcard-face flashcard-back absolute inset-0 flex flex-col justify-between rounded-xl border border-[#D8DCE4] bg-[#FAFAFB] p-6 shadow-xs sm:p-8">
                <div className="flex items-center justify-between gap-3 text-xs text-[#6B7280]">
                  <span className="truncate tabular-nums">
                    {currentTopic ? `${currentTopic.code} · ${currentTopic.titleEn}` : ''}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {speechAvailable && (
                      <button
                        type="button"
                        onClick={() => speakMandarin(currentWord.simplified)}
                        aria-label={`Pronounce ${currentWord.simplified}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#4B5563] hover:bg-white hover:text-[#111827]"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(currentWord.id)}
                      aria-label={
                        bookmarks.has(currentWord.id) ? 'Remove bookmark' : 'Add bookmark'
                      }
                      aria-pressed={bookmarks.has(currentWord.id)}
                      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md ${
                        bookmarks.has(currentWord.id)
                          ? 'text-[#B33224] hover:bg-[#FBF2F1]'
                          : 'text-[#6B7280] hover:bg-white'
                      }`}
                    >
                      <Bookmark
                        className="h-4 w-4"
                        fill={bookmarks.has(currentWord.id) ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>

                <div className="space-y-4 text-center">
                  <div>
                    <div className="font-hanzi text-3xl font-semibold text-[#111827] sm:text-4xl">
                      {currentWord.simplified}
                      {currentWord.traditional !== currentWord.simplified && (
                        <span className="ml-3 text-2xl font-normal text-[#6B7280]">
                          {currentWord.traditional}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-base font-medium text-[#B33224]">
                      {currentWord.pinyin}
                    </div>
                  </div>

                  <div className="mx-auto max-w-lg space-y-2 border-t border-[#E2E5EB] pt-4">
                    {(prefs.lang === LangMode.Both || prefs.lang === LangMode.En) && (
                      <p className="text-xl font-semibold text-[#111827] sm:text-2xl">
                        {currentWord.en}
                      </p>
                    )}
                    {(prefs.lang === LangMode.Both || prefs.lang === LangMode.Ru) && (
                      <p
                        className={
                          prefs.lang === LangMode.Both
                            ? 'text-base text-[#4B5563] sm:text-lg'
                            : 'text-xl font-semibold text-[#111827] sm:text-2xl'
                        }
                      >
                        {currentWord.ru}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-center text-xs text-[#6B7280]">
                  Rate recall below or press 1, 2, 3
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-md border border-[#D8DCE4] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => markAndAdvance(MasteryStatus.Unseen)}
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-md border border-[#D8DCE4] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F3F4F6]"
              >
                <RotateCcw className="h-4 w-4" />
                Again (1)
              </button>
              <button
                type="button"
                onClick={() => markAndAdvance(MasteryStatus.Learning)}
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-md border border-[#F3D19E] bg-[#FFFBEB] px-4 text-sm font-medium text-[#92400E] hover:bg-[#FEF3C7]"
              >
                <Clock className="h-4 w-4" />
                Learning (2)
              </button>
              <button
                type="button"
                onClick={() => markAndAdvance(MasteryStatus.Mastered)}
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-4 text-sm font-medium text-[#065F46] hover:bg-[#D1FAE5]"
              >
                <Check className="h-4 w-4" />
                Mastered (3)
              </button>
            </div>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-md border border-[#D8DCE4] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {currentExamples && currentExamples.length > 0 && (
            <div className="rounded-lg border border-[#E2E5EB] bg-white">
              <button
                type="button"
                onClick={() => setShowExamples((prev) => !prev)}
                aria-expanded={showExamples}
                className="flex w-full cursor-pointer items-center justify-between px-5 py-3 text-sm font-medium text-[#111827] hover:bg-[#FAFAFB]"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#B33224]" />
                  Examples ({currentExamples.length})
                </span>
                <span className="text-xs text-[#6B7280]">
                  {showExamples ? 'Hide' : 'Show'}
                </span>
              </button>
              {showExamples && (
                <div className="border-t border-[#E2E5EB] px-5 py-4">
                  <ExamplesPanel examples={currentExamples} targetHanzi={currentWord.simplified} />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
