import React, { useEffect, useRef, useState } from 'react';
import type { SessionRecordItem } from '../types';
import { pronounceWord } from '../lib/pronunciation';
import { PronounceHintIcon } from './Icons';

interface QuestProgressPanelProps {
  records: SessionRecordItem[];
  totalCount: number;
}

export const QuestProgressPanel: React.FC<QuestProgressPanelProps> = ({
  records,
  totalCount,
}) => {
  const listRef = useRef<HTMLUListElement | null>(null);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const speakTokenRef = useRef(0);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [records.length]);

  const handlePronounce = async (
    word: string,
    idx: number,
    btn: HTMLButtonElement,
  ) => {
    btn.blur();
    speakTokenRef.current += 1;
    const token = speakTokenRef.current;
    setSpeakingIdx(idx);
    try {
      await pronounceWord(word, { accent: 'us' });
    } finally {
      if (speakTokenRef.current === token) {
        setSpeakingIdx(null);
      }
    }
  };

  const correctCount = records.filter((r) => r.isCorrect).length;
  const wrongCount = records.length - correctCount;

  return (
    <aside
      className="quest-progress-panel"
      aria-label="本次任务已完成单词"
      data-testid="quest-progress-panel"
    >
      <div className="quest-panel-header">
        <span className="quest-panel-title">已完成单词</span>
        <span className="quest-panel-counts">
          <span className="quest-count-ok">✓ {correctCount}</span>
          <span className="quest-count-err">✗ {wrongCount}</span>
          <span className="quest-count-total">
            {records.length}/{totalCount}
          </span>
        </span>
      </div>

      {records.length === 0 ? (
        <p className="quest-panel-empty">完成拼写后，这里会实时记录对错</p>
      ) : (
        <ul className="quest-panel-list" ref={listRef}>
          {records.map((item, idx) => (
            <li
              key={`${item.wordId}_${idx}`}
              className={`quest-panel-item ${item.isCorrect ? 'is-correct' : 'is-wrong'} ${speakingIdx === idx ? 'is-speaking' : ''}`}
              data-testid={`quest-record-${idx}`}
            >
              <button
                type="button"
                className="quest-item-btn"
                onClick={(e) => void handlePronounce(item.word, idx, e.currentTarget)}
                title={`点击发音: ${item.word}`}
                aria-label={`点击发音 ${item.word}`}
              >
                <span
                  className="quest-item-badge"
                  aria-label={item.isCorrect ? '答对' : '答错'}
                >
                  {item.isCorrect ? '✓' : '✗'}
                </span>
                <div className="quest-item-body">
                  <span className="quest-item-word">{item.word}</span>
                  <span className="quest-item-sub" title={item.meaning}>
                    {item.meaning}
                  </span>
                  {!item.isCorrect && item.typed && (
                    <span className="quest-item-typed" title={`误拼: ${item.typed}`}>
                      误拼: {item.typed}
                    </span>
                  )}
                </div>
                <span className="quest-item-speak" aria-hidden="true">
                  <PronounceHintIcon size={15} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
};
