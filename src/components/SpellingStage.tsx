import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AttemptOutcome, WordEntry } from '../types';
import { buildWordSlots, evaluateSpelling, extractTargetLetters } from '../lib/learningEngine';
import { pronounceWord, stopPronunciation } from '../lib/pronunciation';
import { soundEngine } from '../lib/soundEngine';
import { PronounceHintIcon } from './Icons';

interface FlyingLetter {
  id: number;
  char: string;
  targetIndex: number;
  endX: number;
  endY: number;
  dx: number;
  dy: number;
  tiltDeg: number;
}

interface ImpactBurst {
  id: number;
  x: number;
  y: number;
}

interface SpellingStageProps {
  wordEntry: WordEntry;
  disabled: boolean;
  onCompleteWord: (typedLetters: string, isCorrect: boolean) => AttemptOutcome;
  onAdvanceNext: () => void;
}

const FLIGHT_DURATION_MS = 270;
const AUTO_ADVANCE_SUCCESS_MS = 920;

export const SpellingStage: React.FC<SpellingStageProps> = ({
  wordEntry,
  disabled,
  onCompleteWord,
  onAdvanceNext,
}) => {
  const slots = useMemo(() => buildWordSlots(wordEntry.word), [wordEntry.word]);
  const targetLetters = useMemo(() => extractTargetLetters(wordEntry.word), [wordEntry.word]);
  const totalLetterSlots = targetLetters.length;

  const [typed, setTyped] = useState<string[]>([]);
  const [phase, setPhase] = useState<'typing' | 'success' | 'failure'>('typing');
  const [outcome, setOutcome] = useState<AttemptOutcome | null>(null);
  const [flyingLetters, setFlyingLetters] = useState<FlyingLetter[]>([]);
  const [landedPulseIdx, setLandedPulseIdx] = useState<number | null>(null);
  const [bursts, setBursts] = useState<ImpactBurst[]>([]);
  const [isPronouncing, setIsPronouncing] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const flightCounterRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const pronounceTokenRef = useRef(0);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  // Reset stage cleanly whenever the active word changes
  useEffect(() => {
    clearTimers();
    stopPronunciation();
    pronounceTokenRef.current += 1;
    setTyped([]);
    setPhase('typing');
    setOutcome(null);
    setFlyingLetters([]);
    setLandedPulseIdx(null);
    setBursts([]);
    setIsPronouncing(false);
  }, [wordEntry.id, clearTimers]);

  useEffect(() => {
    return () => {
      clearTimers();
      stopPronunciation();
    };
  }, [clearTimers]);

  const handlePronounceHint = useCallback(async () => {
    if (disabled) return;
    pronounceTokenRef.current += 1;
    const token = pronounceTokenRef.current;
    setIsPronouncing(true);
    try {
      await pronounceWord(wordEntry.word, { accent: 'us' });
    } finally {
      if (pronounceTokenRef.current === token) {
        setIsPronouncing(false);
      }
    }
  }, [disabled, wordEntry.word]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const finalizeAttempt = useCallback(
    (finalTyped: string[]) => {
      if (phase !== 'typing') return;
      const typedStr = finalTyped.join('');
      const isCorrect = evaluateSpelling(wordEntry.word, typedStr);
      const result = onCompleteWord(typedStr, isCorrect);
      setOutcome(result);

      if (isCorrect) {
        setPhase('success');
        soundEngine.playSuccess();
        scheduleTimer(() => {
          onAdvanceNext();
        }, AUTO_ADVANCE_SUCCESS_MS);
      } else {
        setPhase('failure');
        soundEngine.playFailure();
      }
    },
    [onAdvanceNext, onCompleteWord, phase, scheduleTimer, wordEntry.word],
  );

  const spawnLetterFlight = useCallback(
    (char: string, slotIndex: number) => {
      const stageEl = stageRef.current;
      const slotEl = slotRefs.current.get(slotIndex);
      if (!stageEl || !slotEl) return;

      const stageRect = stageEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();

      const endX = slotRect.left - stageRect.left + slotRect.width / 2;
      const endY = slotRect.top - stageRect.top + slotRect.height / 2;

      // Launch from an energetic swooping arc below the slot rack with subtle horizontal inertia
      const centerStageX = stageRect.width / 2;
      const horizontalLead = Math.max(-130, Math.min(130, (centerStageX - endX) * 0.45));
      const startX = endX + horizontalLead + (slotIndex % 2 === 0 ? -24 : 24);
      const startY = endY + 118;

      const dx = startX - endX;
      const dy = startY - endY;
      const tiltDeg = Math.max(-24, Math.min(24, -dx * 0.16));

      flightCounterRef.current += 1;
      const flightId = flightCounterRef.current;

      setFlyingLetters((prev) => [
        ...prev,
        { id: flightId, char, targetIndex: slotIndex, endX, endY, dx, dy, tiltDeg },
      ]);

      scheduleTimer(() => {
        setFlyingLetters((prev) => prev.filter((item) => item.id !== flightId));
        setLandedPulseIdx(slotIndex);
        setBursts((prev) => [...prev, { id: flightId, x: endX, y: endY }]);

        scheduleTimer(() => {
          setBursts((prev) => prev.filter((b) => b.id !== flightId));
        }, 420);
      }, FLIGHT_DURATION_MS);
    },
    [scheduleTimer],
  );

  const handleLetterInput = useCallback(
    (rawChar: string) => {
      if (disabled || phase !== 'typing') return;
      const ch = rawChar.toLowerCase();
      if (!/^[a-z]$/.test(ch)) return;
      if (typed.length >= totalLetterSlots) return;

      const nextIndex = typed.length;
      const nextTyped = [...typed, ch];
      setTyped(nextTyped);

      // Play dedicated A-Z letter sound & trigger elastic gradient flight into the target slot
      soundEngine.playLetter(ch);
      spawnLetterFlight(ch, nextIndex);

      if (nextTyped.length === totalLetterSlots) {
        scheduleTimer(() => {
          finalizeAttempt(nextTyped);
        }, FLIGHT_DURATION_MS + 45);
      }
    },
    [disabled, finalizeAttempt, phase, scheduleTimer, spawnLetterFlight, totalLetterSlots, typed],
  );

  const handleBackspace = useCallback(() => {
    if (disabled || phase !== 'typing') return;
    if (typed.length === 0) return;
    soundEngine.playBackspace();
    setTyped((prev) => prev.slice(0, -1));
  }, [disabled, phase, typed.length]);

  const handleEnter = useCallback(() => {
    if (disabled) return;
    if (phase === 'success' || phase === 'failure') {
      clearTimers();
      onAdvanceNext();
      return;
    }
    // Allow submitting early / skipping when stuck
    finalizeAttempt(typed);
  }, [clearTimers, disabled, finalizeAttempt, onAdvanceNext, phase, typed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (
        targetTag === 'INPUT' &&
        e.target !== hiddenInputRef.current
      ) {
        return;
      }
      if (targetTag === 'TEXTAREA') {
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        void handlePronounceHint();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleEnter();
      } else if (e.key === ' ' && (phase === 'success' || phase === 'failure')) {
        e.preventDefault();
        clearTimers();
        onAdvanceNext();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleLetterInput(e.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clearTimers,
    disabled,
    handleBackspace,
    handleEnter,
    handleLetterInput,
    handlePronounceHint,
    onAdvanceNext,
    phase,
  ]);

  // Set of slot indices currently waiting for their flying rune to touch down
  const inFlightIndices = useMemo(() => {
    const set = new Set<number>();
    for (const f of flyingLetters) {
      set.add(f.targetIndex);
    }
    return set;
  }, [flyingLetters]);

  const rackSizeClass =
    totalLetterSlots >= 13
      ? 'rack-compact'
      : totalLetterSlots >= 10
        ? 'rack-medium'
        : 'rack-large';

  const feedbackText = useMemo(() => {
    if (!outcome) return null;
    if (outcome.isCorrect) {
      if (outcome.removedFromMistakeBook && outcome.newlyMastered) {
        return '✨ 连续答对 3 次，已攻克错题并收入「已学会」！';
      }
      if (outcome.removedFromMistakeBook) {
        return '✨ 连续答对 3 次，已从错题本移除！';
      }
      if (outcome.newlyMastered) {
        return '✨ 累计作答满 3 次，已收入「已学会」！';
      }
      if (outcome.graduatedFromNewWords) {
        return '✨ 累计作答满 3 次，已移出新词本！';
      }
      return '✨ 符文解锁成功！';
    }
    if (outcome.wasFirstTryGrace) {
      return '新词首次试错，不计入错题本';
    }
    if (outcome.addedToMistakeBook) {
      return '已收入错题本 · 需连续答对 3 次移除';
    }
    if (outcome.updatedEntry.inMistakeBook) {
      return '错题连对计数已清零，再接再厉';
    }
    return '拼写有误，再看一眼吧';
  }, [outcome]);

  return (
    <div
      ref={stageRef}
      className="spelling-stage"
      onClick={() => {
        if (!disabled && phase === 'typing') {
          hiddenInputRef.current?.focus();
        }
      }}
    >
      {/* Hidden accessible input for touch / mobile keyboards */}
      <input
        ref={hiddenInputRef}
        type="text"
        inputMode="text"
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="输入英文单词"
        className="sr-hidden-input"
        value=""
        onChange={(e) => {
          const val = e.target.value;
          for (const ch of val) {
            if (/^[a-zA-Z]$/.test(ch)) {
              handleLetterInput(ch);
            }
          }
        }}
      />

      {/* CORE PART 1: Chinese Definition Parchment Scroll */}
      <section className="meaning-scroll-wrap" aria-label="单词中文释义">
        <div className="scroll-roller scroll-roller-left" aria-hidden="true">
          <span className="roller-cap roller-cap-top" />
          <span className="roller-cap roller-cap-bottom" />
        </div>
        <div className="meaning-scroll-body" key={wordEntry.id}>
          <span className="scroll-rivet rivet-tl" aria-hidden="true" />
          <span className="scroll-rivet rivet-tr" aria-hidden="true" />
          <span className="scroll-rivet rivet-bl" aria-hidden="true" />
          <span className="scroll-rivet rivet-br" aria-hidden="true" />
          <p className="meaning-text" data-testid="word-meaning">
            {wordEntry.meaning}
          </p>
          <button
            type="button"
            className={`pronounce-hint-btn ${isPronouncing ? 'pronounce-hint-playing' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              void handlePronounceHint();
            }}
            title="发音提示 (Tab)"
            aria-label="发音提示"
            data-testid="pronounce-hint-btn"
          >
            <PronounceHintIcon size={22} />
            <span className="pronounce-hint-label">发音</span>
          </button>
        </div>
        <div className="scroll-roller scroll-roller-right" aria-hidden="true">
          <span className="roller-cap roller-cap-top" />
          <span className="roller-cap roller-cap-bottom" />
        </div>
      </section>

      {/* CORE PART 2: English Word Rune Input Slots */}
      <section
        className={`rune-input-rack ${phase === 'failure' ? 'rack-shake' : ''} ${
          phase === 'success' ? 'rack-victory' : ''
        } ${rackSizeClass}`}
        aria-label="英文单词输入区域"
        data-testid="rune-input-rack"
      >
        {slots.map((slot, idx) => {
          if (slot.type === 'separator') {
            return (
              <span
                key={`sep_${idx}`}
                className={`rune-separator ${slot.char === ' ' ? 'rune-space' : ''}`}
                aria-hidden="true"
              >
                {slot.char === ' ' ? '' : slot.char}
              </span>
            );
          }

          const letterIdx = slot.letterIndex;
          const enteredChar = typed[letterIdx];
          const isFlyingIntoThis = inFlightIndices.has(letterIdx);
          const isActiveCursor = phase === 'typing' && letterIdx === typed.length;
          const isJustLanded = landedPulseIdx === letterIdx;

          let stateClass = '';
          if (phase === 'success') {
            stateClass = 'slot-correct';
          } else if (phase === 'failure') {
            const expectedChar = targetLetters[letterIdx];
            stateClass =
              enteredChar && enteredChar === expectedChar ? 'slot-correct' : 'slot-wrong';
          } else if (enteredChar && !isFlyingIntoThis) {
            stateClass = 'slot-filled';
          } else if (isActiveCursor) {
            stateClass = 'slot-active';
          }

          return (
            <div
              key={`slot_${letterIdx}`}
              ref={(el) => {
                if (el) {
                  slotRefs.current.set(letterIdx, el);
                } else {
                  slotRefs.current.delete(letterIdx);
                }
              }}
              className={`rune-slot ${stateClass} ${isJustLanded ? 'slot-landed' : ''}`}
              data-testid={`rune-slot-${letterIdx}`}
            >
              <span className="slot-inner-glow" aria-hidden="true" />
              <span
                className={`slot-letter ${
                  enteredChar && !isFlyingIntoThis ? 'slot-letter-visible' : ''
                }`}
              >
                {enteredChar && !isFlyingIntoThis ? enteredChar : ''}
              </span>
              {isActiveCursor && <span className="slot-caret" aria-hidden="true" />}
            </div>
          );
        })}
      </section>

      {/* Lightweight Result Ribbon (shown only after checking a word) */}
      <div className="stage-feedback-slot" aria-live="polite">
        {phase === 'success' && feedbackText && (
          <div className="feedback-pill feedback-success" data-testid="feedback-success">
            {feedbackText}
          </div>
        )}

        {phase === 'failure' && (
          <div className="feedback-failure-box" data-testid="feedback-failure">
            <div className="correction-row">
              <span className="correction-label">正确拼写</span>
              <span className="correction-word" data-testid="correct-spelling">
                {wordEntry.word}
              </span>
            </div>
            {feedbackText && <div className="correction-note">{feedbackText}</div>}
            <button
              type="button"
              className="cartoon-btn cartoon-btn-gold next-word-btn"
              onClick={(e) => {
                e.stopPropagation();
                clearTimers();
                onAdvanceNext();
              }}
            >
              继续冒险 (Enter)
            </button>
          </div>
        )}

        {phase === 'typing' && (
          <p className="subtle-key-hint">直接键入字母 · Tab 发音提示 · Backspace 退格 · Enter 跳过</p>
        )}
      </div>

      {/* Overlay Layer for Elastic Gradient Flying Letters & Rune Landing Sparks */}
      <div className="flight-overlay" aria-hidden="true">
        {flyingLetters.map((item) => (
          <div
            key={item.id}
            className="flying-rune-letter"
            style={
              {
                left: `${item.endX}px`,
                top: `${item.endY}px`,
                '--dx': `${item.dx}px`,
                '--dy': `${item.dy}px`,
                '--tilt': `${item.tiltDeg}deg`,
              } as React.CSSProperties
            }
          >
            <span className="flying-rune-trail" />
            <span className="flying-rune-glyph">{item.char}</span>
          </div>
        ))}

        {bursts.map((burst) => (
          <div
            key={burst.id}
            className="rune-spark-burst"
            style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
          >
            <span className="spark spark-1" />
            <span className="spark spark-2" />
            <span className="spark spark-3" />
            <span className="spark spark-4" />
            <span className="spark spark-5" />
            <span className="spark spark-6" />
          </div>
        ))}
      </div>
    </div>
  );
};
