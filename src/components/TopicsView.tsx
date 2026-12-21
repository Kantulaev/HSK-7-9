import { ArrowUpRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MasteryStatus, Topic, VocabWord } from '../types';
import { normalizeQuery } from '../utils/study';

interface TopicsViewProps {
  topics: Topic[];
  words: VocabWord[];
  mastery: Record<string, MasteryStatus>;
  onOpenTopic: (topicId: number) => void;
  onStudyTopic: (topicId: number) => void;
}

type SortMode = 'id' | 'count-desc' | 'progress-desc';

export default function TopicsView({
  topics,
  words,
  mastery,
  onOpenTopic,
  onStudyTopic,
}: TopicsViewProps) {
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('id');

  const masteredByTopic = useMemo(() => {
    const map = new Map<number, number>();
    for (const word of words) {
      if (mastery[word.id] === MasteryStatus.Mastered) {
        map.set(word.topicId, (map.get(word.topicId) ?? 0) + 1);
      }
    }
    return map;
  }, [words, mastery]);

  const filteredTopics = useMemo(() => {
    const q = normalizeQuery(query);
    const matching = topics.filter((topic) => {
      if (!q) return true;
      return (
        topic.code.includes(q) ||
        String(topic.id) === q ||
        topic.titleEn.toLowerCase().includes(q) ||
        topic.titleRu.toLowerCase().includes(q)
      );
    });

    return [...matching].sort((a, b) => {
      if (sortMode === 'count-desc') return b.wordCount - a.wordCount || a.id - b.id;
      if (sortMode === 'progress-desc') {
        const pA = a.wordCount ? (masteredByTopic.get(a.id) ?? 0) / a.wordCount : 0;
        const pB = b.wordCount ? (masteredByTopic.get(b.id) ?? 0) / b.wordCount : 0;
        return pB - pA || a.id - b.id;
      }
      return a.id - b.id;
    });
  }, [topics, query, sortMode, masteredByTopic]);

  const totalMastered = useMemo(() => {
    let count = 0;
    for (const value of masteredByTopic.values()) {
      count += value;
    }
    return count;
  }, [masteredByTopic]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-[#E2E5EB] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6B7280] tabular-nums">
            <span>{topics.length} thematic chapters</span>
            <span aria-hidden="true">·</span>
            <span>{words.length.toLocaleString()} total entries</span>
            <span aria-hidden="true">·</span>
            <span>{totalMastered.toLocaleString()} mastered</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] sm:text-4xl">
            Topic Index
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563]">
            Every chapter preserves the original Markdown source structure with bilingual Russian and English titles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter topics..."
              aria-label="Filter topics"
              className="h-10 w-56 rounded-md border border-[#D8DCE4] bg-white pr-8 pl-9 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#B33224] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#6B7280] hover:text-[#111827]"
                aria-label="Clear topic filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            aria-label="Sort topics"
            className="h-10 rounded-md border border-[#D8DCE4] bg-white px-3 text-sm text-[#111827] focus:border-[#B33224] focus:outline-none"
          >
            <option value="id">Sort by number</option>
            <option value="count-desc">Most words first</option>
            <option value="progress-desc">Highest progress</option>
          </select>
        </div>
      </section>

      {filteredTopics.length === 0 ? (
        <div className="rounded-lg border border-[#E2E5EB] bg-white px-6 py-16 text-center">
          <p className="font-display text-xl font-medium text-[#111827]">No matching topics</p>
          <p className="mt-1 text-sm text-[#6B7280]">Try a different English, Russian, or numeric filter.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTopics.map((topic) => {
            const masteredCount = masteredByTopic.get(topic.id) ?? 0;
            const pct = topic.wordCount > 0 ? Math.round((masteredCount / topic.wordCount) * 100) : 0;

            return (
              <article
                key={topic.id}
                className="flex flex-col justify-between rounded-lg border border-[#E2E5EB] bg-white p-5 transition-colors hover:border-[#C5CBD6]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] tabular-nums">
                    <span className="font-mono font-medium">{topic.code}</span>
                    <span>
                      {masteredCount}/{topic.wordCount} mastered
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTopic(topic.id)}
                    className="mt-2 block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <h2 className="font-display text-lg font-semibold leading-snug text-[#111827] hover:text-[#B33224]">
                      {topic.titleEn}
                    </h2>
                    <p className="mt-1 text-sm text-[#4B5563]">{topic.titleRu}</p>
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFF3]">
                    <div
                      className="h-full bg-[#B33224] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs font-medium">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onOpenTopic(topic.id)}
                        className="cursor-pointer text-[#111827] hover:text-[#B33224] hover:underline whitespace-nowrap"
                      >
                        Browse ({topic.wordCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => onStudyTopic(topic.id)}
                        className="cursor-pointer text-[#B33224] hover:underline whitespace-nowrap"
                      >
                        Flashcards
                      </button>
                    </div>

                    {topic.sourceEn && (
                      <a
                        href={topic.sourceEn}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#6B7280] hover:text-[#111827]"
                        aria-label={`Source page for ${topic.titleEn}`}
                        title="Original word list source"
                      >
                        Source <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
