import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { AttemptOutcome, PracticeMode, PracticeSession, WordEntry } from './types';
import {
  buildPracticeSession,
  DEFAULT_SESSION_SIZE,
  getMasteredWords,
  getMistakeWords,
  getNewWords,
  recordAttempt,
  resetWordProgress,
} from './lib/learningEngine';
import { soundEngine } from './lib/soundEngine';
import {
  apiAddWord,
  apiDeleteWord,
  apiImportWords,
  apiLoadStarterDeck,
  apiReplaceWords,
  apiSaveWordProgress,
  apiUpdateMeta,
  apiUpdateWord,
  fetchAppState,
} from './lib/storage';
import { HyruleBackdrop } from './components/HyruleBackdrop';
import {
  MasteredMedalIcon,
  MistakeHeartIcon,
  NewSproutIcon,
  RupeeBadgeIcon,
  ScrollBookIcon,
  SoundOffIcon,
  SoundOnIcon,
} from './components/Icons';
import { SpellingStage } from './components/SpellingStage';
import { SessionCompleteCard } from './components/SessionCompleteCard';
import { QuestProgressPanel } from './components/QuestProgressPanel';
import { VocabularyModal } from './components/VocabularyModal';
import { MistakeBookModal } from './components/MistakeBookModal';
import { NewWordsModal } from './components/NewWordsModal';
import { MasteredWordsModal } from './components/MasteredWordsModal';

type ActiveModal = 'vocab' | 'mistakes' | 'new_words' | 'mastered' | null;

function createSessionFromBuild(
  mode: PracticeMode,
  words: WordEntry[],
  cycleSeenIds: string[],
): { session: PracticeSession; nextCycleSeenIds: string[] } {
  const built = buildPracticeSession(words, {
    mode,
    sessionSize: DEFAULT_SESSION_SIZE,
    cycleSeenIds,
  });

  return {
    session: {
      id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      mode,
      queueIds: built.queueIds,
      currentIndex: 0,
      records: [],
      mistakeDrawProbability: built.mistakeDrawProbability,
    },
    nextCycleSeenIds: built.nextCycleSeenIds,
  };
}

const EMPTY_SESSION: PracticeSession = {
  id: 'sess_init',
  mode: 'adventure',
  queueIds: [],
  currentIndex: 0,
  records: [],
  mistakeDrawProbability: 0,
};

export const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [words, setWords] = useState<WordEntry[]>([]);
  const [cycleSeenIds, setCycleSeenIds] = useState<string[]>([]);
  const [soundMuted, setSoundMuted] = useState<boolean>(false);
  const [session, setSession] = useState<PracticeSession>(EMPTY_SESSION);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const loadInitialState = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const state = await fetchAppState();
      const { session: initialSession, nextCycleSeenIds } = createSessionFromBuild(
        'adventure',
        state.words,
        state.cycleSeenIds,
      );
      setWords(state.words);
      setCycleSeenIds(nextCycleSeenIds);
      setSoundMuted(state.soundMuted);
      setSession(initialSession);
      soundEngine.setMuted(state.soundMuted);

      if (JSON.stringify(nextCycleSeenIds) !== JSON.stringify(state.cycleSeenIds)) {
        void apiUpdateMeta({ cycleSeenIds: nextCycleSeenIds }).catch(() => {});
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '无法连接 SQLite 数据库服务');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialState();
  }, [loadInitialState]);

  // Sync mute state to Web Audio engine
  useEffect(() => {
    soundEngine.setMuted(soundMuted);
  }, [soundMuted]);

  // Escape closes any open modal
  useEffect(() => {
    if (!activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal]);

  const wordMap = useMemo(() => {
    const map = new Map<string, WordEntry>();
    for (const w of words) {
      map.set(w.id, w);
    }
    return map;
  }, [words]);

  const mistakeWords = useMemo(() => getMistakeWords(words), [words]);
  const newWords = useMemo(() => getNewWords(words), [words]);
  const masteredWords = useMemo(() => getMasteredWords(words), [words]);

  const startNewSession = useCallback(
    (
      mode: PracticeMode,
      sourceWords: WordEntry[] = words,
      sourceSeen: string[] = cycleSeenIds,
    ) => {
      const { session: nextSession, nextCycleSeenIds } = createSessionFromBuild(
        mode,
        sourceWords,
        sourceSeen,
      );
      setSession(nextSession);
      setCycleSeenIds(nextCycleSeenIds);
      void apiUpdateMeta({ cycleSeenIds: nextCycleSeenIds }).catch(() => {});
    },
    [cycleSeenIds, words],
  );

  const currentWordId = session.queueIds[session.currentIndex];
  const currentWord = currentWordId ? wordMap.get(currentWordId) : undefined;
  const isSessionFinished =
    session.queueIds.length > 0 && session.currentIndex >= session.queueIds.length;

  const handleCompleteWord = useCallback(
    (typedLetters: string, isCorrect: boolean): AttemptOutcome => {
      const target = currentWord!;
      const outcome = recordAttempt(target, isCorrect);

      setWords((prev) =>
        prev.map((w) => (w.id === target.id ? outcome.updatedEntry : w)),
      );

      setSession((prev) => ({
        ...prev,
        records: [
          ...prev.records,
          {
            wordId: target.id,
            word: target.word,
            meaning: target.meaning,
            typed: typedLetters,
            isCorrect,
            wasFirstTryGrace: outcome.wasFirstTryGrace,
            addedToMistakeBook: outcome.addedToMistakeBook,
            removedFromMistakeBook: outcome.removedFromMistakeBook,
            graduatedFromNewWords: outcome.graduatedFromNewWords,
            newlyMastered: outcome.newlyMastered,
          },
        ],
      }));

      void apiSaveWordProgress(outcome.updatedEntry).catch(() => {});

      return outcome;
    },
    [currentWord],
  );

  const handleAdvanceNext = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      currentIndex: prev.currentIndex + 1,
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundMuted((prev) => {
      const next = !prev;
      void apiUpdateMeta({ soundMuted: next }).catch(() => {});
      return next;
    });
  }, []);

  // SQLite-backed vocabulary CRUD callbacks
  const handleAddWord = useCallback(
    async (rawWord: string, rawMeaning: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await apiAddWord(rawWord, rawMeaning);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      const nextWords = [res.entry, ...words];
      setWords(nextWords);
      if (session.queueIds.length === 0) {
        startNewSession('adventure', nextWords, []);
      }
      return { ok: true };
    },
    [session.queueIds.length, startNewSession, words],
  );

  const handleUpdateWord = useCallback(
    async (
      id: string,
      rawWord: string,
      rawMeaning: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      const res = await apiUpdateWord(id, rawWord, rawMeaning);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      setWords((prev) => prev.map((w) => (w.id === id ? res.entry : w)));
      return { ok: true };
    },
    [],
  );

  const handleDeleteWord = useCallback(
    async (id: string) => {
      const res = await apiDeleteWord(id);
      const nextWords = words.filter((w) => w.id !== id);
      const nextSeen = res.cycleSeenIds;
      setWords(nextWords);
      setCycleSeenIds(nextSeen);

      if (session.queueIds.includes(id)) {
        const nextQueue = session.queueIds.filter((qId) => qId !== id);
        if (nextQueue.length === 0) {
          startNewSession('adventure', nextWords, nextSeen);
        } else {
          setSession((prev) => ({
            ...prev,
            queueIds: nextQueue,
            currentIndex: Math.min(prev.currentIndex, nextQueue.length),
          }));
        }
      }
    },
    [session.queueIds, startNewSession, words],
  );

  const handleImportWords = useCallback(
    async (
      entries: Array<{ word: string; meaning: string }>,
    ): Promise<{ addedCount: number; skippedExisting: number }> => {
      const res = await apiImportWords(entries);
      setWords(res.words);
      if (session.queueIds.length === 0 && res.words.length > 0) {
        startNewSession('adventure', res.words, cycleSeenIds);
      }
      return {
        addedCount: res.addedCount,
        skippedExisting: res.skippedExisting,
      };
    },
    [cycleSeenIds, session.queueIds.length, startNewSession],
  );

  const handleClearWords = useCallback(async () => {
    const res = await apiReplaceWords([]);
    setWords(res.words);
    setCycleSeenIds(res.cycleSeenIds);
    setSession(EMPTY_SESSION);
  }, []);

  const handleLoadStarterDeck = useCallback(async () => {
    const res = await apiLoadStarterDeck();
    setWords(res.words);
    startNewSession('adventure', res.words, []);
  }, [startNewSession]);

  const handleResetMasteredWord = useCallback(
    (id: string) => {
      const target = words.find((w) => w.id === id);
      if (!target) return;
      const resetEntry = resetWordProgress(target);
      const nextSeen = cycleSeenIds.filter((seenId) => seenId !== id);

      setWords((prev) => prev.map((w) => (w.id === id ? resetEntry : w)));
      setCycleSeenIds(nextSeen);

      void apiSaveWordProgress(resetEntry).catch(() => {});
      void apiUpdateMeta({ cycleSeenIds: nextSeen }).catch(() => {});
    },
    [cycleSeenIds, words],
  );

  const progressTotal = session.queueIds.length;
  const progressDisplay =
    progressTotal === 0
      ? '0/0'
      : `${Math.min(session.currentIndex + 1, progressTotal)}/${progressTotal}`;

  return (
    <div className="app-shell">
      <HyruleBackdrop />

      {/* Minimal Corner HUD ONLY: Top-Left Progress, Top-Right Icon Entries */}
      <header className="corner-hud">
        <div className="hud-left">
          <div className="progress-rupee-pill" data-testid="session-progress" title="本组练习进度">
            <RupeeBadgeIcon size={20} />
            <span className="progress-count-text">{progressDisplay}</span>
          </div>

          {session.mode !== 'adventure' && (
            <button
              type="button"
              className="mode-return-pill"
              onClick={() => startNewSession('adventure')}
              title="点击返回综合冒险练习"
            >
              {session.mode === 'mistakes'
                ? '错题专项'
                : session.mode === 'new_words'
                  ? '新词专项'
                  : '已学会复习'}{' '}
              · 返回
            </button>
          )}
        </div>

        <nav className="hud-right" aria-label="词本与设置入口">
          <button
            type="button"
            className="hud-icon-btn hud-btn-vocab"
            onClick={() => setActiveModal('vocab')}
            title="词库管理"
            aria-label="打开词库"
            data-testid="open-vocab-btn"
          >
            <ScrollBookIcon size={23} />
            <span className="hud-btn-label">词库</span>
            <span className="hud-count-badge">{words.length}</span>
          </button>

          <button
            type="button"
            className="hud-icon-btn hud-btn-mistakes"
            onClick={() => setActiveModal('mistakes')}
            title="错题本"
            aria-label="打开错题本"
            data-testid="open-mistakes-btn"
          >
            <MistakeHeartIcon size={23} />
            <span className="hud-btn-label">错题本</span>
            <span className="hud-count-badge badge-crimson">{mistakeWords.length}</span>
          </button>

          <button
            type="button"
            className="hud-icon-btn hud-btn-new"
            onClick={() => setActiveModal('new_words')}
            title="新词本"
            aria-label="打开新词本"
            data-testid="open-new-words-btn"
          >
            <NewSproutIcon size={23} />
            <span className="hud-btn-label">新词本</span>
            <span className="hud-count-badge badge-emerald">{newWords.length}</span>
          </button>

          <button
            type="button"
            className="hud-icon-btn hud-btn-mastered"
            onClick={() => setActiveModal('mastered')}
            title="已学会记录"
            aria-label="打开已学会"
            data-testid="open-mastered-btn"
          >
            <MasteredMedalIcon size={23} />
            <span className="hud-btn-label">已学会</span>
            <span className="hud-count-badge badge-gold">{masteredWords.length}</span>
          </button>

          <button
            type="button"
            className="hud-icon-btn hud-btn-sound"
            onClick={handleToggleSound}
            title={soundMuted ? '开启音效' : '静音'}
            aria-label={soundMuted ? '开启音效' : '关闭音效'}
            data-testid="toggle-sound-btn"
          >
            {soundMuted ? <SoundOffIcon size={21} /> : <SoundOnIcon size={21} />}
          </button>
        </nav>
      </header>

      {/* Clean, Uncluttered Center Stage */}
      <main className="main-stage-center">
        {loading ? (
          <section className="complete-scroll-card">
            <h2 className="complete-title">正在开启古卷词库...</h2>
            <p className="complete-score">正在从本地 SQLite 数据库读取词条</p>
          </section>
        ) : loadError ? (
          <section className="complete-scroll-card">
            <h2 className="complete-title">词库读取失败</h2>
            <p className="complete-score">{loadError}</p>
            <div className="complete-actions">
              <button
                type="button"
                className="cartoon-btn cartoon-btn-gold"
                onClick={() => void loadInitialState()}
              >
                重新连接
              </button>
            </div>
          </section>
        ) : words.length === 0 ? (
          <section className="complete-scroll-card">
            <h2 className="complete-title">词库尚未启程</h2>
            <p className="complete-score">导入你的自定义单词，或载入冒险示例词库即可开始拼写！</p>
            <div className="complete-actions">
              <button
                type="button"
                className="cartoon-btn cartoon-btn-emerald"
                onClick={() => setActiveModal('vocab')}
              >
                打开词库导入
              </button>
              <button
                type="button"
                className="cartoon-btn cartoon-btn-gold"
                onClick={() => void handleLoadStarterDeck()}
              >
                载入示例词库
              </button>
            </div>
          </section>
        ) : isSessionFinished ? (
          <SessionCompleteCard
            session={session}
            onStartNextRound={() => {
              if (session.mode === 'mistakes' && mistakeWords.length === 0) {
                startNewSession('adventure');
              } else if (session.mode === 'new_words' && newWords.length === 0) {
                startNewSession('adventure');
              } else if (session.mode === 'mastered' && masteredWords.length === 0) {
                startNewSession('adventure');
              } else {
                startNewSession(session.mode);
              }
            }}
            onReturnAdventure={() => startNewSession('adventure')}
          />
        ) : currentWord ? (
          <SpellingStage
            key={`${session.id}_${session.currentIndex}_${currentWord.id}`}
            wordEntry={currentWord}
            disabled={activeModal !== null}
            onCompleteWord={handleCompleteWord}
            onAdvanceNext={handleAdvanceNext}
          />
        ) : null}
      </main>

      {/* Left Translucent Quest Progress Panel */}
      {!loading && !loadError && words.length > 0 && session.queueIds.length > 0 && (
        <QuestProgressPanel records={session.records} totalCount={session.queueIds.length} />
      )}

      {/* Modals */}
      {activeModal === 'vocab' && (
        <VocabularyModal
          words={words}
          onClose={() => setActiveModal(null)}
          onAddWord={handleAddWord}
          onUpdateWord={handleUpdateWord}
          onDeleteWord={handleDeleteWord}
          onImportWords={handleImportWords}
          onClearWords={handleClearWords}
          onLoadStarterDeck={handleLoadStarterDeck}
        />
      )}

      {activeModal === 'mistakes' && (
        <MistakeBookModal
          allWords={words}
          mistakes={mistakeWords}
          onClose={() => setActiveModal(null)}
          onStartMistakePractice={() => {
            setActiveModal(null);
            startNewSession('mistakes');
          }}
        />
      )}

      {activeModal === 'new_words' && (
        <NewWordsModal
          newWords={newWords}
          onClose={() => setActiveModal(null)}
          onStartNewWordsPractice={() => {
            setActiveModal(null);
            startNewSession('new_words');
          }}
        />
      )}

      {activeModal === 'mastered' && (
        <MasteredWordsModal
          totalWordsCount={words.length}
          masteredWords={masteredWords}
          onClose={() => setActiveModal(null)}
          onStartMasteredReview={() => {
            setActiveModal(null);
            startNewSession('mastered');
          }}
          onResetMasteredWord={handleResetMasteredWord}
        />
      )}
    </div>
  );
};

export default App;
