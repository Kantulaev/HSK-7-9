import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'public', 'data');
const outFile = path.join(outDir, 'hsk.json');

function stripDiacritics(input) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDisplayEnglish(titleEn, topicId) {
  let cleaned = titleEn
    .replace(/^Вuildings/, 'Buildings')
    .replace(/^Сonsciousness/, 'Consciousness')
    .replace(/Level and dergee/i, 'Level and degree');
  if (topicId === 62 && cleaned === 'Characteristics III') {
    cleaned = 'Characteristics I';
  }
  return cleaned;
}

const files = fs
  .readdirSync(rootDir)
  .filter((name) => /^\d{3}\s*-\s*.*\.md$/i.test(name))
  .sort();

const topics = [];
const words = [];

for (const file of files) {
  const fullPath = path.join(rootDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const lines = raw.split(/\r?\n/);

  const idMatch = file.match(/^(\d{3})/);
  const topicId = idMatch ? Number.parseInt(idMatch[1], 10) : topics.length + 1;

  const h1 = lines.find((line) => line.startsWith('# ')) ?? `# ${file.replace(/\.md$/i, '')}`;
  const titlePart = h1.replace(/^#\s*HSK\s*7-9\s*—\s*\d+\.\s*/i, '').trim();

  const parenMatch = titlePart.match(/^(.*)\s*\(([^()]+)\)\s*$/);
  const titleRu = parenMatch ? parenMatch[1].trim() : titlePart;
  const rawTitleEn = parenMatch ? parenMatch[2].trim() : titlePart;
  const titleEn = normalizeDisplayEnglish(rawTitleEn, topicId);

  const srcRuLine = lines.find((line) => line.startsWith('- Источник (RU):'));
  const srcEnLine = lines.find((line) => line.startsWith('- Source (EN):'));
  const sourceRu = srcRuLine ? srcRuLine.replace('- Источник (RU):', '').trim() : '';
  const sourceEn = srcEnLine ? srcEnLine.replace('- Source (EN):', '').trim() : '';

  const headerIdx = lines.findIndex((line) => line.startsWith('| № |'));
  if (headerIdx === -1) {
    throw new Error(`Missing vocabulary table header in ${file}`);
  }

  const rowLines = lines
    .slice(headerIdx + 2)
    .filter((line) => line.trim().startsWith('|'));

  let topicWordCount = 0;
  for (const row of rowLines) {
    const cols = row.split('|').slice(1, -1).map((c) => c.trim());
    if (cols.length < 6) {
      throw new Error(`Unexpected column count (${cols.length}) in ${file}: ${row}`);
    }
    const index = Number.parseInt(cols[0], 10) || topicWordCount + 1;
    const simplified = cols[1];
    const traditional = cols[2];
    const pinyin = cols[3];
    const ru = cols[4];
    const en = cols[5];
    const pinyinPlain = stripDiacritics(pinyin);

    words.push({
      id: `${String(topicId).padStart(3, '0')}-${index}`,
      topicId,
      index,
      simplified,
      traditional,
      pinyin,
      pinyinPlain,
      pinyinCompact: pinyinPlain.replace(/\s+/g, ''),
      ru,
      en,
    });
    topicWordCount += 1;
  }

  topics.push({
    id: topicId,
    code: String(topicId).padStart(3, '0'),
    titleRu,
    titleEn,
    filename: file,
    sourceRu,
    sourceEn,
    wordCount: topicWordCount,
  });
}

fs.mkdirSync(outDir, { recursive: true });
const payload = {
  totalTopics: topics.length,
  totalWords: words.length,
  topics,
  words,
};

fs.writeFileSync(outFile, JSON.stringify(payload), 'utf8');
console.log(`Generated ${outFile}: ${topics.length} topics, ${words.length} words.`);
