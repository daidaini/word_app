import React from 'react';
import type { WordEntry } from '../types';
import { NEW_WORD_GRADUATION_ATTEMPTS } from '../lib/learningEngine';
import { CloseIcon, MasteredMedalIcon } from './Icons';

interface MasteredWordsModalProps {
  totalWordsCount: number;
  masteredWords: WordEntry[];
  onClose: () => void;
  onStartMasteredReview: () => void;
  onResetMasteredWord: (id: string) => void;
}

export const MasteredWordsModal: React.FC<MasteredWordsModalProps> = ({
  totalWordsCount,
  masteredWords,
  onClose,
  onStartMasteredReview,
  onResetMasteredWord,
}) => {
  const sorted = [...masteredWords].sort(
    (a, b) => (b.masteredAt ?? 0) - (a.masteredAt ?? 0),
  );
  const masteryPct =
    totalWordsCount > 0 ? Math.round((masteredWords.length / totalWordsCount) * 100) : 0;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="已学会记录">
      <div className="modal-scroll-panel">
        <header className="modal-header">
          <div className="modal-title-group">
            <MasteredMedalIcon size={28} />
            <div>
              <h2 className="modal-title">已学会</h2>
              <p className="modal-subtitle">
                已掌握 <strong>{masteredWords.length}</strong> / {totalWordsCount} 词（{masteryPct}%）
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
          <div className="rule-callout rule-callout-gold">
            累计作答满 <strong>{NEW_WORD_GRADUATION_ATTEMPTS} 次</strong> 且不在错题本中的单词自动收录于此；若后续复习答错，会自动移出并转入错题本。
          </div>

          <div className="word-list-scroll">
            {sorted.length === 0 ? (
              <div className="empty-book-box">
                <p>还没有收录已学会的单词，完成 3 次练习试炼或攻克错题后就会出现在这里！</p>
              </div>
            ) : (
              sorted.map((item) => {
                const accuracy =
                  item.totalAttempts > 0
                    ? Math.round((item.correctCount / item.totalAttempts) * 100)
                    : 100;
                return (
                  <div key={item.id} className="word-row">
                    <div className="word-row-main">
                      <span className="word-en">{item.word}</span>
                      <span className="word-zh">{item.meaning}</span>
                    </div>
                    <div className="word-row-meta">
                      <span className="tag-badge tag-mastered">
                        正确率 {accuracy}% · {item.totalAttempts}次
                      </span>
                      <button
                        type="button"
                        className="mini-btn"
                        title="重置进度并移回新词本重新学习"
                        onClick={() => onResetMasteredWord(item.id)}
                      >
                        重学
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <footer className="modal-footer modal-footer-end">
          <button
            type="button"
            className="cartoon-btn cartoon-btn-gold"
            disabled={masteredWords.length === 0}
            onClick={onStartMasteredReview}
          >
            巩固复习 ({Math.min(20, masteredWords.length)})
          </button>
        </footer>
      </div>
    </div>
  );
};
