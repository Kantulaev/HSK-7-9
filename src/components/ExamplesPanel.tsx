import { Volume2 } from 'lucide-react';
import { WordExample } from '../types';
import { isSpeechSupported, speakMandarin } from '../utils/study';

interface ExamplesPanelProps {
  examples: WordExample[];
  targetHanzi: string;
}

function renderHighlightedSentence(sentence: string, target: string) {
  if (!target || !sentence.includes(target)) {
    return sentence;
  }
  const parts = sentence.split(target);
  return parts.map((part, idx) => (
    <span key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <mark className="rounded bg-[#FBF2F1] px-1 font-semibold text-[#B33224]">
          {target}
        </mark>
      )}
    </span>
  ));
}

export default function ExamplesPanel({ examples, targetHanzi }: ExamplesPanelProps) {
  const speechAvailable = isSpeechSupported();

  return (
    <div className="divide-y divide-[#E2E5EB]">
      {examples.map((example, idx) => (
        <div key={idx} className={idx > 0 ? 'pt-4' : ''}>
          <div className={idx < examples.length - 1 ? 'pb-4' : ''}>
            <div className="flex items-start justify-between gap-3">
              <p className="font-hanzi text-base leading-relaxed text-[#111827] sm:text-lg">
                {renderHighlightedSentence(example.zh, targetHanzi)}
              </p>
              {speechAvailable && (
                <button
                  type="button"
                  onClick={() => speakMandarin(example.zh)}
                  aria-label="Listen to example sentence"
                  title="Listen"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded text-[#4B5563] hover:bg-[#ECEFF3] hover:text-[#111827]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">{example.ru}</p>

            {example.vocab.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-[#374151]">
                {example.vocab.map((item) => (
                  <li key={`${item.hanzi}-${item.pinyin}`} className="flex flex-wrap items-baseline gap-x-1.5">
                    <span className="text-[#9CA3AF]" aria-hidden="true">
                      –
                    </span>
                    <span className="font-hanzi text-sm font-medium text-[#111827]">{item.hanzi}</span>
                    <span className="text-[#6B7280]">({item.pinyin})</span>
                    <span className="text-[#9CA3AF]" aria-hidden="true">
                      —
                    </span>
                    <span>{item.ru}</span>
                    <span className="text-[#6B7280]">({item.level})</span>
                  </li>
                ))}
              </ul>
            )}

            {example.en && (
              <>
                <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">{example.en}</p>

                {example.vocab.some((item) => item.en) && (
                  <ul className="mt-2 space-y-1 text-xs text-[#374151]">
                    {example.vocab.map((item) =>
                      item.en ? (
                        <li
                          key={`en-${item.hanzi}-${item.pinyin}`}
                          className="flex flex-wrap items-baseline gap-x-1.5"
                        >
                          <span className="text-[#9CA3AF]" aria-hidden="true">
                            –
                          </span>
                          <span className="font-hanzi text-sm font-medium text-[#111827]">{item.hanzi}</span>
                          <span className="text-[#6B7280]">({item.pinyin})</span>
                          <span className="text-[#9CA3AF]" aria-hidden="true">
                            —
                          </span>
                          <span>{item.en}</span>
                          <span className="text-[#6B7280]">({item.level})</span>
                        </li>
                      ) : null
                    )}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
