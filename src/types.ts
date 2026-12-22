export enum ViewMode {
  Browse = 'browse',
  Topics = 'topics',
  Flashcards = 'flashcards',
  Bookmarks = 'bookmarks',
  Quiz = 'quiz',
}

export enum ScriptMode {
  Simplified = 'simplified',
  Traditional = 'traditional',
  Both = 'both',
}

export enum LangMode {
  Both = 'both',
  En = 'en',
  Ru = 'ru',
}

export enum MasteryStatus {
  Unseen = 'unseen',
  Learning = 'learning',
  Mastered = 'mastered',
}

export enum QuizDirection {
  HanziToMeaning = 'hanzi-to-meaning',
  MeaningToHanzi = 'meaning-to-hanzi',
  PinyinToHanzi = 'pinyin-to-hanzi',
}

export interface Topic {
  id: number;
  code: string;
  titleRu: string;
  titleEn: string;
  filename: string;
  sourceRu: string;
  sourceEn: string;
  wordCount: number;
}

export interface VocabWord {
  id: string;
  topicId: number;
  index: number;
  simplified: string;
  traditional: string;
  pinyin: string;
  pinyinPlain: string;
  pinyinCompact: string;
  ru: string;
  en: string;
}

export interface HskDataset {
  totalTopics: number;
  totalWords: number;
  topics: Topic[];
  words: VocabWord[];
}

export interface StudyPreferences {
  script: ScriptMode;
  lang: LangMode;
  showPinyin: boolean;
}

export interface ExampleVocabItem {
  hanzi: string;
  pinyin: string;
  ru: string;
  en?: string;
  level: string;
}

export interface WordExample {
  zh: string;
  ru: string;
  en?: string;
  vocab: ExampleVocabItem[];
}

export type ExamplesMap = Record<string, WordExample[]>;

export type StudyScope =
  | { kind: 'all' }
  | { kind: 'topic'; topicId: number }
  | { kind: 'bookmarks' }
  | { kind: 'status'; status: MasteryStatus };
