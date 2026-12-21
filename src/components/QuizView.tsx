import { Bookmark, CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  LangMode,
  MasteryStatus,
  QuizDirection,
  ScriptMode,
  StudyPreferences,
  StudyScope,
  Topic,
  VocabWord,
} from '../types';
import {
  formatMeaning,
  getPrimaryHanzi,
  isSpeechSupported,
  shuffleArray,
  speakMandarin,
} from '../utils/study';

interface QuizViewProps {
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
}

interface QuizQuestion {
  target: VocabWord;
  options: VocabWord[];
}

function scopeToValue(scope: StudyScope): string {
  if (scope.kind === 'topic') return `topic:${scope.topicId}`;
  if (scope.kind === 'bookmarks') return 'bookmarks';
  if (scope.kind === 'status') return `status:${scope.status}`;
  return 'all';
}

function valueToScope(value: string): StudyScope {
  if (value.startsWith('topic:')) return { kind: 'topic', topicId: Number.parseInt(value.slice(6), 10) };
  if (value === 'bookmarks') return { kind: 'bookmarks' };
  if (value === 'status:learning') return { kind: 'status', status: MasteryStatus.Learning };
  if (value === 'status:unseen') return { kind: 'status', status: MasteryStatus.Unseen };
  return { kind: 'all' };
}

export default function QuizView({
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
}: QuizViewProps) {
  const [direction, setDirection] = useState<QuizDirection>(QuizDirection.HanziToMeaning);
  const [lengthOption, setLengthOption] = useState<number>(15);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedWords, setMissedWords] = useState<VocabWord[]>([]);
  const speechAvailable = useMemo(() => isSpeechSupported(), []);

  const eligibleWords = useMemo(() => {
    return words.filter((word) => {
      if (scope.kind === 'topic') return word.topicId === scope.topicId;
      if (scope.kind === 'bookmarks') return bookmarks.has(word.id);
      if (scope.kind === 'status') return (mastery[word.id] ?? MasteryStatus.Unseen) === scope.status;
      return true;
    });
  }, [words, scope, bookmarks, mastery]);

  const buildSession = (sourcePool: VocabWord[]) => {
    if (sourcePool.length === 0) return;
    const shuffledTargets = shuffleArray(sourcePool).slice(
      0,
      lengthOption === 0 ? sourcePool.length : Math.min(lengthOption, sourcePool.length)
    );
    const distractorPool = sourcePool.length >= 4 ? sourcePool : words;

    const built: QuizQuestion[] = shuffledTargets.map((target) => {
      const distractors: VocabWord[] = [];
      const seen = new Set<string>([target.id]);
      const candidates = shuffleArray(distractorPool);
      for (const candidate of candidates) {
        if (distractors.length === 3) break;
        if (seen.has(candidate.id)) continue;
        if (candidate.simplified === target.simplified) continue;
        seen.add(candidate.id);
        distractors.push(candidate);
      }
      return {
        target,
        options: shuffleArray([target, ...distractors]),
      };
    });

    setQuestions(built);
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setCorrectCount(0);
    setMissedWords([]);
  };

  const resetToSetup = () => {
    setQuestions(null);
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setCorrectCount(0);
    setMissedWords([]);
  };

  const isFinished = questions !== null && currentIdx >= questions.length;
  const activeQuestion =
    questions !== null && currentIdx < questions.length ? questions[currentIdx] : null;

  const handleChooseOption = (optionId: string) => {
    if (!activeQuestion || selectedOptionId !== null) return;
    setSelectedOptionId(optionId);
    const isCorrect = optionId === activeQuestion.target.id;
    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      onSetMastery(activeQuestion.target.id, MasteryStatus.Mastered);
    } else {
      setMissedWords((prev) => [...prev, activeQuestion.target]);
      onSetMastery(activeQuestion.target.id, MasteryStatus.Learning);
    }
  };

  const handleNextQuestion = () => {
    setSelectedOptionId(null);
    setCurrentIdx((prev) => prev + 1);
  };

  const renderPrompt = (target: VocabWord) => {
    if (direction === QuizDirection.HanziToMeaning) {
      return (
        <div className="space-y-2 text-center">
          <div className="font-hanzi text-5xl font-semibold text-[#111827] sm:text-6xl">
            {getPrimaryHanzi(target, prefs.script)}
          </div>
          {prefs.script === ScriptMode.Both && target.traditional !== target.simplified && (
            <div className="font-hanzi text-xl text-[#6B7280]">{target.traditional}</div>
          )}
          {prefs.showPinyin && (
            <div className="text-base font-medium text-[#B33224]">{target.pinyin}</div>
          )}
        </div>
      );
    }

    if (direction === QuizDirection.PinyinToHanzi) {
      return (
        <div className="space-y-2 text-center">
          <div className="text-4xl font-semibold text-[#B33224] sm:text-5xl">{target.pinyin}</div>
          <p className="text-sm text-[#4B5563]">{formatMeaning(target, prefs.lang)}</p>
        </div>
      );
    }

    return (
      <div className="space-y-2 text-center">
        {(prefs.lang === LangMode.Both || prefs.lang === LangMode.En) && (
          <div className="font-display text-2xl font-semibold text-[#111827] sm:text-3xl">
            {target.en}
          </div>
        )}
        {(prefs.lang === LangMode.Both || prefs.lang === LangMode.Ru) && (
          <div
            className={
              prefs.lang === LangMode.Both
                ? 'text-lg text-[#4B5563]'
                : 'font-display text-2xl font-semibold text-[#111827] sm:text-3xl'
            }
          >
            {target.ru}
          </div>
        )}
      </div>
    );
  };

  if (questions === null) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="border-b border-[#E2E5EB] pb-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280] tabular-nums">
            <span>Multiple choice recall</span>
            <span aria-hidden="true">·</span>
            <span>{eligibleWords.length.toLocaleString()} words available</span>
          </div>
          <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight text-[#111827] sm:text-4xl">
            Vocabulary Quiz
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5563]">
            Configure your deck, prompt direction, and session length. Correct answers are marked as Mastered; missed words move to Learning.
          </p>
        </div>

        <div className="space-y-5 rounded-lg border border-[#E2E5EB] bg-white p-6">
          <div className="space-y-2">
            <label htmlFor="quiz-scope" className="block text-sm font-medium text-[#111827]">
              Word pool
            </label>
            <select
              id="quiz-scope"
              value={scopeToValue(scope)}
              onChange={(e) => onChangeScope(valueToScope(e.target.value))}
              className="h-11 w-full rounded-md border border-[#D8DCE4] bg-white px-3 text-sm text-[#111827] focus:border-[#B33224] focus:outline-none"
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
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#111827]">Prompt direction</span>
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  { id: QuizDirection.HanziToMeaning, label: 'Hanzi → Meaning' },
                  { id: QuizDirection.MeaningToHanzi, label: 'Meaning → Hanzi' },
                  { id: QuizDirection.PinyinToHanzi, label: 'Pinyin → Hanzi' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDirection(opt.id)}
                  className={`h-11 cursor-pointer rounded-md border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    direction === opt.id
                      ? 'border-[#B33224] bg-[#FBF2F1] text-[#B33224]'
                      : 'border-[#D8DCE4] bg-white text-[#374151] hover:bg-[#F9FAFB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#111827]">Questions per round</span>
            <div className="flex flex-wrap gap-2">
              {[10, 15, 25, 0].map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setLengthOption(len)}
                  className={`h-10 cursor-pointer rounded-md border px-4 text-sm font-medium tabular-nums transition-colors ${
                    lengthOption === len
                      ? 'border-[#111827] bg-[#111827] text-white'
                      : 'border-[#D8DCE4] bg-white text-[#374151] hover:bg-[#F9FAFB]'
                  }`}
                >
                  {len === 0 ? `All (${eligibleWords.length})` : len}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              disabled={eligibleWords.length === 0}
              onClick={() => buildSession(eligibleWords)}
              className="h-11 w-full cursor-pointer rounded-md bg-[#B33224] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#96271C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {eligibleWords.length === 0 ? 'No words available in selected pool' : 'Start Round'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isFinished) {
    const total = questions.length;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-lg border border-[#E2E5EB] bg-white p-8 text-center">
          <p className="text-xs font-medium text-[#6B7280] tabular-nums">Round complete</p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111827] tabular-nums">
            {correctCount} / {total} correct
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] tabular-nums">{accuracy}% accuracy</p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {missedWords.length > 0 && (
              <button
                type="button"
                onClick={() => buildSession(missedWords)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md bg-[#B33224] px-4 text-sm font-medium text-white hover:bg-[#96271C]"
              >
                <RotateCcw className="h-4 w-4" />
                Retry Missed ({missedWords.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => buildSession(eligibleWords)}
              className="inline-flex h-10 cursor-pointer items-center rounded-md border border-[#D8DCE4] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
            >
              New Round
            </button>
            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex h-10 cursor-pointer items-center rounded-md border border-[#D8DCE4] bg-white px-4 text-sm font-medium text-[#4B5563] hover:bg-[#F3F4F6]"
            >
              Change Settings
            </button>
          </div>
        </div>

        {missedWords.length > 0 && (
          <section className="overflow-hidden rounded-lg border border-[#E2E5EB] bg-white">
            <div className="border-b border-[#E2E5EB] bg-[#FAFAFB] px-5 py-3 text-sm font-medium text-[#111827]">
              Words to review
            </div>
            <div className="divide-y divide-[#EEF0F4]">
              {missedWords.map((word) => (
                <div key={word.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-hanzi text-xl font-medium text-[#111827]">
                        {getPrimaryHanzi(word, prefs.script)}
                      </span>
                      <span className="text-sm font-medium text-[#B33224]">{word.pinyin}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-[#4B5563]">
                      {formatMeaning(word, prefs.lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(word.id)}
                    aria-label={bookmarks.has(word.id) ? 'Remove bookmark' : 'Bookmark word'}
                    aria-pressed={bookmarks.has(word.id)}
                    className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded ${
                      bookmarks.has(word.id)
                        ? 'text-[#B33224] hover:bg-[#FBF2F1]'
                        : 'text-[#6B7280] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={bookmarks.has(word.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const target = activeQuestion!.target;
  const targetTopic = topicMap.get(target.topicId);
  const answered = selectedOptionId !== null;
  const answeredCorrectly = selectedOptionId === target.id;
  const progressPct = Math.round(((currentIdx + (answered ? 1 : 0)) / questions.length) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-4 text-xs font-medium text-[#6B7280] tabular-nums">
        <span>
          Question {currentIdx + 1} of {questions.length}
        </span>
        <div className="flex items-center gap-4">
          <span>{correctCount} correct</span>
          <button
            type="button"
            onClick={resetToSetup}
            className="cursor-pointer text-[#4B5563] hover:text-[#111827] hover:underline"
          >
            End round
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E5EB]">
        <div
          className="h-full bg-[#B33224] transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="rounded-xl border border-[#E2E5EB] bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between text-xs text-[#6B7280]">
          <span className="tabular-nums">
            {targetTopic ? `${targetTopic.code} · ${targetTopic.titleEn}` : ''}
          </span>
          {speechAvailable && direction === QuizDirection.HanziToMeaning && (
            <button
              type="button"
              onClick={() => speakMandarin(target.simplified)}
              aria-label={`Pronounce ${target.simplified}`}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded px-2 text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <Volume2 className="h-4 w-4" />
              Listen
            </button>
          )}
        </div>

        <div className="my-8">{renderPrompt(target)}</div>

        <div className="grid gap-3 sm:grid-cols-2">
          {activeQuestion!.options.map((option) => {
            const isSelected = selectedOptionId === option.id;
            const isTarget = option.id === target.id;
            let stateClasses =
              'border-[#D8DCE4] bg-white text-[#111827] hover:border-[#9CA3AF] hover:bg-[#F9FAFB]';

            if (answered) {
              if (isTarget) {
                stateClasses = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
              } else if (isSelected) {
                stateClasses = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
              } else {
                stateClasses = 'border-[#E5E7EB] bg-[#FAFAFB] text-[#6B7280] opacity-75';
              }
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={answered}
                onClick={() => handleChooseOption(option.id)}
                className={`flex min-h-16 cursor-pointer flex-col items-start justify-center rounded-lg border px-4 py-3 text-left transition-colors disabled:cursor-default ${stateClasses}`}
              >
                {direction === QuizDirection.HanziToMeaning ? (
                  <>
                    {(prefs.lang === LangMode.Both || prefs.lang === LangMode.En) && (
                      <span className="text-sm font-semibold">{option.en}</span>
                    )}
                    {(prefs.lang === LangMode.Both || prefs.lang === LangMode.Ru) && (
                      <span
                        className={
                          prefs.lang === LangMode.Both
                            ? 'mt-0.5 text-xs opacity-85'
                            : 'text-sm font-semibold'
                        }
                      >
                        {option.ru}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-hanzi text-2xl font-medium">
                      {getPrimaryHanzi(option, prefs.script)}
                    </span>
                    {answered && <span className="text-xs font-medium">{option.pinyin}</span>}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="mt-6 flex flex-col gap-3 border-t border-[#E2E5EB] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              {answeredCorrectly ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#059669]" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
              )}
              <div className="text-sm">
                <p
                  className={`font-semibold ${
                    answeredCorrectly ? 'text-[#065F46]' : 'text-[#991B1B]'
                  }`}
                >
                  {answeredCorrectly ? 'Correct' : 'Incorrect'}
                </p>
                <p className="mt-0.5 text-[#4B5563]">
                  <span className="font-hanzi font-medium text-[#111827]">{target.simplified}</span>{' '}
                  · {target.pinyin} · {formatMeaning(target, prefs.lang)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextQuestion}
              className="h-10 cursor-pointer rounded-md bg-[#111827] px-5 text-sm font-medium text-white hover:bg-[#1F2937] whitespace-nowrap shrink-0"
            >
              {currentIdx + 1 >= questions.length ? 'View Results' : 'Next Question'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
