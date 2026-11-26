import React from 'react';
import type { WordEntry } from '../types';
import { NEW_WORD_GRADUATION_ATTEMPTS } from '../lib/learningEngine';
import { CloseIcon, NewSproutIcon, RunePipIcon } from './Icons';

interface NewWordsModalProps {
  newWords: WordEntry[];
  onClose: () => void;
  onStartNewWordsPractice: () => void;
}

export const NewWordsModal: React.FC<NewWordsModalProps> = ({
  newWords,
  onClose,
  onStartNewWordsPractice,
}) => {
  const sorted = [...newWords].sort((a, b) => a.totalAttempts - b.totalAttempts);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="新词本">
      <div className="modal-scroll-panel">
        <header className="modal-header">
          <div className="modal-title-group">
            <NewSproutIcon size={28} />
            <div>
              <h2 className="modal-title">新词本</h2>
              <p className="modal-subtitle">当前 {newWords.length} 个新学词</p>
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
          <div className="rule-callout rule-callout-emerald">
            从未练习过的新词享有<strong>首次试错容错</strong>（首次答错不计入错题本）；累计作答满{' '}
            <strong>{NEW_WORD_GRADUATION_ATTEMPTS} 次</strong> 后自动移出新词本。
          </div>

          <div className="word-list-scroll">
            {sorted.length === 0 ? (
              <div className="empty-book-box">
                <p>所有词库单词都已历经 3 次以上试炼，新词本已清空！</p>
              </div>
            ) : (
              sorted.map((item) => (
                <div key={item.id} className="word-row">
                  <div className="word-row-main">
                    <span className="word-en">{item.word}</span>
                    <span className="word-zh">{item.meaning}</span>
                  </div>
                  <div className="word-row-meta">
                    {item.totalAttempts === 0 && (
                      <span className="tag-badge tag-grace">首次容错</span>
                    )}
                    <div
                      className="pip-track"
                      title={`累计作答：${item.totalAttempts}/${NEW_WORD_GRADUATION_ATTEMPTS}`}
                      aria-label={`累计作答 ${item.totalAttempts}/${NEW_WORD_GRADUATION_ATTEMPTS}`}
                    >
                      {Array.from({ length: NEW_WORD_GRADUATION_ATTEMPTS }).map((_, idx) => (
                        <RunePipIcon key={idx} filled={idx < item.totalAttempts} />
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
            className="cartoon-btn cartoon-btn-emerald"
            disabled={newWords.length === 0}
            onClick={onStartNewWordsPractice}
          >
            探索新词 ({Math.min(20, newWords.length)})
          </button>
        </footer>
      </div>
    </div>
  );
};
