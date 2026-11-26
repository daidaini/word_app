import React from 'react';
import type { PracticeSession } from '../types';
import { TriforceCrestIcon } from './Icons';

interface SessionCompleteCardProps {
  session: PracticeSession;
  onStartNextRound: () => void;
  onReturnAdventure: () => void;
}

export const SessionCompleteCard: React.FC<SessionCompleteCardProps> = ({
  session,
  onStartNextRound,
  onReturnAdventure,
}) => {
  const total = session.records.length;
  const correctCount = session.records.filter((r) => r.isCorrect).length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const clearedMistakes = session.records.filter((r) => r.removedFromMistakeBook).length;
  const graduatedNew = session.records.filter((r) => r.graduatedFromNewWords).length;
  const newlyMastered = session.records.filter((r) => r.newlyMastered).length;

  return (
    <section className="complete-scroll-card" data-testid="session-complete-card">
      <div className="complete-crest-badge">
        <TriforceCrestIcon size={44} />
      </div>
      <h2 className="complete-title">本组冒险达成！</h2>
      <p className="complete-score">
        完成 <strong>{total}</strong> 词 · 正确率 <strong>{accuracy}%</strong>（{correctCount}/{total}）
      </p>

      {(clearedMistakes > 0 || graduatedNew > 0 || newlyMastered > 0) && (
        <div className="complete-highlights">
          {newlyMastered > 0 && (
            <span className="highlight-chip chip-gold">新学会 {newlyMastered} 个</span>
          )}
          {clearedMistakes > 0 && (
            <span className="highlight-chip chip-gold">攻克错题 {clearedMistakes} 个</span>
          )}
          {graduatedNew > 0 && (
            <span className="highlight-chip chip-cyan">新词毕业 {graduatedNew} 个</span>
          )}
        </div>
      )}

      <div className="complete-actions">
        <button
          type="button"
          className="cartoon-btn cartoon-btn-gold"
          onClick={onStartNextRound}
        >
          开启下一组练习
        </button>
        {session.mode !== 'adventure' && (
          <button
            type="button"
            className="cartoon-btn cartoon-btn-sky"
            onClick={onReturnAdventure}
          >
            返回综合冒险
          </button>
        )}
      </div>
    </section>
  );
};
