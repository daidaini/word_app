import React, { useEffect, useRef } from 'react';
import type { SessionRecordItem } from '../types';

interface QuestProgressPanelProps {
  records: SessionRecordItem[];
  totalCount: number;
}

export const QuestProgressPanel: React.FC<QuestProgressPanelProps> = ({
  records,
  totalCount,
}) => {
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [records.length]);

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
              className={`quest-panel-item ${item.isCorrect ? 'is-correct' : 'is-wrong'}`}
              data-testid={`quest-record-${idx}`}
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
                  {item.isCorrect
                    ? item.meaning
                    : item.typed
                      ? `拼写: ${item.typed}`
                      : item.meaning}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
};
