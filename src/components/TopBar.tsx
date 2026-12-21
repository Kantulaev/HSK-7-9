import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { ViewMode } from '../types';

interface TopBarProps {
  activeView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  onStartQuiz: () => void;
}

const NAV_ITEMS: Array<{ id: ViewMode; label: string }> = [
  { id: ViewMode.Browse, label: 'Browse' },
  { id: ViewMode.Topics, label: 'Topics' },
  { id: ViewMode.Flashcards, label: 'Flashcards' },
  { id: ViewMode.Bookmarks, label: 'Bookmarks' },
];

export default function TopBar({ activeView, onNavigate, onStartQuiz }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: ViewMode) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E5EB] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav(ViewMode.Browse)}
          className="font-display cursor-pointer text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          HSK 7–9 Lexicon
        </button>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`cursor-pointer border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  isActive
                    ? 'border-[#B33224] text-[#111827]'
                    : 'border-transparent text-[#4B5563] hover:border-[#D1D5DB] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartQuiz();
            }}
            className="hidden cursor-pointer rounded-md bg-[#B33224] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#96271C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 sm:inline-flex"
          >
            Start Quiz
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#E2E5EB] text-[#111827] md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E2E5EB] bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex h-11 cursor-pointer items-center rounded-md px-3 text-left text-sm font-medium whitespace-nowrap ${
                    isActive
                      ? 'bg-[#FBF2F1] text-[#B33224]'
                      : 'text-[#374151] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartQuiz();
              }}
              className="mt-2 flex h-11 cursor-pointer items-center justify-center rounded-md bg-[#B33224] px-4 text-sm font-medium text-white hover:bg-[#96271C]"
            >
              Start Quiz
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
