import { LangMode, MasteryStatus, ScriptMode, StudyPreferences, Topic, VocabWord } from '../types';

const BOOKMARKS_KEY = 'hsk79_bookmarks_v1';
const MASTERY_KEY = 'hsk79_mastery_v1';
const PREFS_KEY = 'hsk79_prefs_v1';

export function normalizeQuery(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function loadBookmarks(): Set<string> {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set();
}

export function saveBookmarks(bookmarks: Set<string>): void {
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(Array.from(bookmarks)));
  } catch {
    // Ignore storage write errors
  }
}

export function loadMastery(): Record<string, MasteryStatus> {
  try {
    const raw = window.localStorage.getItem(MASTERY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, MasteryStatus>;
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

export function saveMastery(mastery: Record<string, MasteryStatus>): void {
  try {
    window.localStorage.setItem(MASTERY_KEY, JSON.stringify(mastery));
  } catch {
    // Ignore storage write errors
  }
}

const DEFAULT_PREFS: StudyPreferences = {
  script: ScriptMode.Simplified,
  lang: LangMode.Both,
  showPinyin: true,
};

export function loadPreferences(): StudyPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      script: Object.values(ScriptMode).includes(parsed.script) ? parsed.script : ScriptMode.Simplified,
      lang: Object.values(LangMode).includes(parsed.lang) ? parsed.lang : LangMode.Both,
      showPinyin: typeof parsed.showPinyin === 'boolean' ? parsed.showPinyin : true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: StudyPreferences): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage write errors
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakMandarin(text: string): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.88;
    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase() === 'zh-cn') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) {
      utterance.voice = zhVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore synthesis failures in restricted browsers
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadWordsCsv(
  words: VocabWord[],
  topicMap: Map<number, Topic>,
  filename = 'hsk-7-9-vocabulary.csv'
): void {
  const headers = ['Topic Code', 'Topic (EN)', 'Topic (RU)', 'Simplified', 'Traditional', 'Pinyin', 'Russian', 'English'];
  const rows = words.map((word) => {
    const topic = topicMap.get(word.topicId);
    return [
      topic?.code ?? String(word.topicId).padStart(3, '0'),
      topic?.titleEn ?? '',
      topic?.titleRu ?? '',
      word.simplified,
      word.traditional,
      word.pinyin,
      word.ru,
      word.en,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getMasteryLabel(status: MasteryStatus): string {
  switch (status) {
    case MasteryStatus.Mastered:
      return 'Mastered';
    case MasteryStatus.Learning:
      return 'Learning';
    default:
      return 'Unseen';
  }
}

export function getPrimaryHanzi(word: VocabWord, script: ScriptMode): string {
  return script === ScriptMode.Traditional ? word.traditional : word.simplified;
}

export function formatMeaning(word: VocabWord, lang: LangMode): string {
  if (lang === LangMode.En) return word.en;
  if (lang === LangMode.Ru) return word.ru;
  return `${word.en} — ${word.ru}`;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
