import { useEffect, useMemo, useState } from 'react';
import BookmarksView from './components/BookmarksView';
import BrowseView from './components/BrowseView';
import FlashcardsView from './components/FlashcardsView';
import QuizView from './components/QuizView';
import TopBar from './components/TopBar';
import TopicsView from './components/TopicsView';
import {
  ExamplesMap,
  HskDataset,
  MasteryStatus,
  StudyPreferences,
  StudyScope,
  Topic,
  ViewMode,
} from './types';
import {
  loadBookmarks,
  loadMastery,
  loadPreferences,
  saveBookmarks,
  saveMastery,
  savePreferences,
} from './utils/study';

export default function App() {
  const [dataset, setDataset] = useState<HskDataset | null>(null);
  const [examplesMap, setExamplesMap] = useState<ExamplesMap>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ViewMode>(ViewMode.Browse);
  const [selectedTopicId, setSelectedTopicId] = useState<number | 'all'>('all');
  const [studyScope, setStudyScope] = useState<StudyScope>({ kind: 'all' });

  const [bookmarks, setBookmarks] = useState<Set<string>>(() => loadBookmarks());
  const [mastery, setMastery] = useState<Record<string, MasteryStatus>>(() => loadMastery());
  const [prefs, setPrefs] = useState<StudyPreferences>(() => loadPreferences());

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/data/hsk.json')
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load vocabulary data (${res.status})`);
        return res.json() as Promise<HskDataset>;
      })
      .then((data) => {
        if (active) {
          setDataset(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load vocabulary dataset.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    fetch('/data/examples.json')
      .then((res) => (res.ok ? (res.json() as Promise<ExamplesMap>) : {}))
      .then((data) => {
        if (active && data) {
          setExamplesMap(data);
        }
      })
      .catch(() => {
        // Optional example dataset
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    saveMastery(mastery);
  }, [mastery]);

  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  const topicMap = useMemo(() => {
    const map = new Map<number, Topic>();
    if (dataset) {
      for (const topic of dataset.topics) {
        map.set(topic.id, topic);
      }
    }
    return map;
  }, [dataset]);

  const handleToggleBookmark = (wordId: string) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(wordId)) {
        next.delete(wordId);
      } else {
        next.add(wordId);
      }
      return next;
    });
  };

  const handleClearBookmarks = () => {
    setBookmarks(new Set());
  };

  const handleSetMastery = (wordId: string, status: MasteryStatus) => {
    setMastery((prev) => {
      if (status === MasteryStatus.Unseen) {
        const next = { ...prev };
        delete next[wordId];
        return next;
      }
      return { ...prev, [wordId]: status };
    });
  };

  const handleUpdatePrefs = (patch: Partial<StudyPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const openTopicInBrowse = (topicId: number) => {
    setSelectedTopicId(topicId);
    setActiveView(ViewMode.Browse);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const launchFlashcards = (scope: StudyScope) => {
    setStudyScope(scope);
    setActiveView(ViewMode.Flashcards);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const launchQuiz = (scope: StudyScope) => {
    setStudyScope(scope);
    setActiveView(ViewMode.Quiz);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const masteredTotal = useMemo(
    () =>
      Object.values(mastery).reduce(
        (acc, status) => acc + (status === MasteryStatus.Mastered ? 1 : 0),
        0
      ),
    [mastery]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9] text-[#111827]">
      <TopBar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onStartQuiz={() =>
          launchQuiz(
            selectedTopicId === 'all' ? { kind: 'all' } : { kind: 'topic', topicId: selectedTopicId }
          )
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {loading && (
          <div className="rounded-lg border border-[#E2E5EB] bg-white px-6 py-20 text-center">
            <p className="font-display text-xl font-medium text-[#111827]">Loading lexicon…</p>
            <p className="mt-1 text-sm text-[#6B7280]">Preparing 132 topics and 4,976 entries.</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-6 py-12 text-center">
            <p className="font-display text-xl font-semibold text-[#991B1B]">Could not load vocabulary</p>
            <p className="mt-1 text-sm text-[#7F1D1D]">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-md bg-[#991B1B] px-4 py-2 text-sm font-medium text-white hover:bg-[#7F1D1D]"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && dataset && (
          <>
            {activeView === ViewMode.Browse && (
              <BrowseView
                topics={dataset.topics}
                words={dataset.words}
                topicMap={topicMap}
                selectedTopicId={selectedTopicId}
                onSelectTopic={setSelectedTopicId}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
                mastery={mastery}
                onSetMastery={handleSetMastery}
                prefs={prefs}
                onUpdatePrefs={handleUpdatePrefs}
                examplesMap={examplesMap}
                onStudyFlashcards={(topicId) =>
                  launchFlashcards(topicId === 'all' ? { kind: 'all' } : { kind: 'topic', topicId })
                }
                onStartQuiz={(topicId) =>
                  launchQuiz(topicId === 'all' ? { kind: 'all' } : { kind: 'topic', topicId })
                }
              />
            )}

            {activeView === ViewMode.Topics && (
              <TopicsView
                topics={dataset.topics}
                words={dataset.words}
                mastery={mastery}
                onOpenTopic={openTopicInBrowse}
                onStudyTopic={(topicId) => launchFlashcards({ kind: 'topic', topicId })}
              />
            )}

            {activeView === ViewMode.Flashcards && (
              <FlashcardsView
                topics={dataset.topics}
                words={dataset.words}
                topicMap={topicMap}
                scope={studyScope}
                onChangeScope={setStudyScope}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
                mastery={mastery}
                onSetMastery={handleSetMastery}
                prefs={prefs}
                onUpdatePrefs={handleUpdatePrefs}
                examplesMap={examplesMap}
              />
            )}

            {activeView === ViewMode.Bookmarks && (
              <BookmarksView
                words={dataset.words}
                topicMap={topicMap}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
                onClearBookmarks={handleClearBookmarks}
                prefs={prefs}
                onStudyBookmarks={() => launchFlashcards({ kind: 'bookmarks' })}
                onQuizBookmarks={() => launchQuiz({ kind: 'bookmarks' })}
                onGoBrowse={() => setActiveView(ViewMode.Browse)}
              />
            )}

            {activeView === ViewMode.Quiz && (
              <QuizView
                topics={dataset.topics}
                words={dataset.words}
                topicMap={topicMap}
                scope={studyScope}
                onChangeScope={setStudyScope}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
                mastery={mastery}
                onSetMastery={handleSetMastery}
                prefs={prefs}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E2E5EB] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-[#6B7280] sm:flex-row sm:items-center sm:px-6 lg:px-8 tabular-nums">
          <span>
            HSK 7–9 Lexicon · {dataset ? `${dataset.totalTopics} topics · ${dataset.totalWords.toLocaleString()} words` : 'Bilingual reference'}
          </span>
          <span>
            Progress saved locally · {masteredTotal.toLocaleString()} mastered · {bookmarks.size.toLocaleString()} bookmarked
          </span>
        </div>
      </footer>
    </div>
  );
}
