import React from 'react';
import type { WordEntry } from '../types';
import {
  computeMistakeDrawProbability,
  MISTAKE_CLEAR_STREAK,
} from '../lib/learningEngine';
import { CloseIcon, HeartPipIcon, MistakeHeartIcon } from './Icons';

interface MistakeBookModalProps {
  allWords: WordEntry[];
  mistakes: WordEntry[];
  onClose: () => void;
  onStartMistakePractice: () => void;
}

export const MistakeBookModal: React.FC<MistakeBookModalProps> = ({
  allWords,
  mistakes,
  onClose,
  onStartMistakePractice,
}) => {
  const drawProbPct = Math.round(computeMistakeDrawProbability(allWords, mistakes) * 100);
  const sortedMistakes = [...mistakes].sort(
    (a, b) => b.mistakeHits - a.mistakeHits || a.mistakeStreak - b.mistakeStreak,
  );

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="错题本">
      <div className="modal-scroll-panel">
        <header className="modal-header">
          <div className="modal-title-group">
            <MistakeHeartIcon size={28} />
            <div>
              <h2 className="modal-title">错题本</h2>
              <p className="modal-subtitle">
                当前 {mistakes.length} 词 · 常规练习动态抽考概率{' '}
                <strong>{mistakes.length > 0 ? `${drawProbPct}%` : '0%'}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="关闭弹窗"
          >
            <CloseIcon size={18} />
          </button>
        </header>

        <div className="modal-body">
          <div className="rule-callout rule-callout-crimson">
            非新词答错自动收入错题本；在后续练习中<strong>连续答对 {MISTAKE_CLEAR_STREAK} 次</strong>即可自动移出（中途答错则连对清零）。
          </div>

          <div className="word-list-scroll">
            {sortedMistakes.length === 0 ? (
              <div className="empty-book-box">
                <p>太棒了！错题本目前空空如也，继续保持这份冒险直觉吧！</p>
              </div>
            ) : (
              sortedMistakes.map((item) => (
                <div key={item.id} className="word-row">
                  <div className="word-row-main">
                    <span className="word-en">{item.word}</span>
                    <span className="word-zh">{item.meaning}</span>
                  </div>
                  <div className="word-row-meta">
                    <span className="meta-subtext">失误 {item.mistakeHits} 次</span>
                    <div
                      className="pip-track"
                      title={`连对进度：${item.mistakeStreak}/${MISTAKE_CLEAR_STREAK}`}
                      aria-label={`连对进度 ${item.mistakeStreak}/${MISTAKE_CLEAR_STREAK}`}
                    >
                      {Array.from({ length: MISTAKE_CLEAR_STREAK }).map((_, idx) => (
                        <HeartPipIcon key={idx} filled={idx < item.mistakeStreak} />
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <footer className="modal-footer modal-footer-end">
          <button
            type="button"
            className="cartoon-btn cartoon-btn-crimson"
            disabled={mistakes.length === 0}
            onClick={onStartMistakePractice}
          >
            专项攻克错题 ({Math.min(20, mistakes.length)})
          </button>
        </footer>
      </div>
    </div>
  );
};
