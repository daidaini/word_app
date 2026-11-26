import React, { useMemo, useRef, useState } from 'react';
import type { WordEntry } from '../types';
import {
  exportWordsToCsv,
  exportWordsToJson,
  parseVocabularyBatch,
} from '../lib/importParser';
import { isNewWord } from '../lib/learningEngine';
import { CloseIcon, ScrollBookIcon } from './Icons';

interface VocabularyModalProps {
  words: WordEntry[];
  onClose: () => void;
  onAddWord: (word: string, meaning: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdateWord: (id: string, word: string, meaning: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteWord: (id: string) => Promise<void>;
  onImportWords: (
    entries: Array<{ word: string; meaning: string }>,
  ) => Promise<{ addedCount: number; skippedExisting: number }>;
  onClearWords: () => Promise<void>;
  onLoadStarterDeck: () => Promise<void>;
}

export const VocabularyModal: React.FC<VocabularyModalProps> = ({
  words,
  onClose,
  onAddWord,
  onUpdateWord,
  onDeleteWord,
  onImportWords,
  onClearWords,
  onLoadStarterDeck,
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'import'>('list');
  const [search, setSearch] = useState('');
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWord, setEditWord] = useState('');
  const [editMeaning, setEditMeaning] = useState('');

  const [batchText, setBatchText] = useState('');
  const [importReport, setImportReport] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return words;
    return words.filter(
      (w) => w.word.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q),
    );
  }, [search, words]);

  const handleSingleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onAddWord(newWord, newMeaning);
    if (!res.ok) {
      setFormMsg(res.error ?? '添加失败');
      return;
    }
    setNewWord('');
    setNewMeaning('');
    setFormMsg('已存入 SQLite 词库！');
  };

  const handleBatchImport = async () => {
    const parsed = parseVocabularyBatch(batchText);
    if (parsed.entries.length === 0) {
      setImportReport('未能识别有效词条，请检查格式（例如：compass, 指南针 或 JSON 数组）。');
      return;
    }
    try {
      const merged = await onImportWords(parsed.entries);
      const parts = [`成功导入 ${merged.addedCount} 个新词`];
      const dupTotal = merged.skippedExisting + parsed.skippedDuplicateInBatch;
      if (dupTotal > 0) parts.push(`跳过重复 ${dupTotal} 个`);
      if (parsed.skippedInvalid > 0) parts.push(`忽略无效 ${parsed.skippedInvalid} 行`);
      setImportReport(parts.join('，') + '。');
      if (merged.addedCount > 0) {
        setBatchText('');
      }
    } catch (err) {
      setImportReport(err instanceof Error ? err.message : '导入失败，请稍后重试。');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setBatchText(content);
      setImportReport(`已载入文件「${file.name}」，点击下方“确认导入”即可加入词库。`);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="自定义词库管理">
      <div className="modal-scroll-panel modal-wide">
        <header className="modal-header">
          <div className="modal-title-group">
            <ScrollBookIcon size={28} />
            <div>
              <h2 className="modal-title">自定义词库</h2>
              <p className="modal-subtitle">共 {words.length} 个词条 · 每组默认练习 20 词</p>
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

        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${activeTab === 'list' ? 'modal-tab-active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            词条管理 ({words.length})
          </button>
          <button
            type="button"
            className={`modal-tab ${activeTab === 'import' ? 'modal-tab-active' : ''}`}
            onClick={() => setActiveTab('import')}
          >
            批量导入 (CSV / JSON / 文本)
          </button>
        </div>

        {activeTab === 'list' ? (
          <div className="modal-body">
            <form className="quick-add-form" onSubmit={handleSingleAdd}>
              <input
                type="text"
                className="parchment-input"
                placeholder="英文单词（如 adventure）"
                value={newWord}
                onChange={(e) => {
                  setNewWord(e.target.value);
                  setFormMsg(null);
                }}
              />
              <input
                type="text"
                className="parchment-input"
                placeholder="中文释义（如 冒险；奇遇）"
                value={newMeaning}
                onChange={(e) => {
                  setNewMeaning(e.target.value);
                  setFormMsg(null);
                }}
              />
              <button type="submit" className="cartoon-btn cartoon-btn-emerald">
                添加
              </button>
            </form>

            {formMsg && <p className="modal-notice">{formMsg}</p>}

            <div className="list-toolbar">
              <input
                type="search"
                className="parchment-input search-input"
                placeholder="搜索英文或中文释义..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="word-list-scroll">
              {filteredWords.length === 0 ? (
                <div className="empty-book-box">
                  <p>{words.length === 0 ? '词库空空如也，快去添加或批量导入单词吧！' : '没有匹配的词条'}</p>
                  {words.length === 0 && (
                    <button
                      type="button"
                      className="cartoon-btn cartoon-btn-gold"
                      onClick={onLoadStarterDeck}
                    >
                      载入默认冒险词库 (24词)
                    </button>
                  )}
                </div>
              ) : (
                filteredWords.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <div key={item.id} className="word-row">
                      {isEditing ? (
                        <div className="word-edit-inline">
                          <input
                            type="text"
                            className="parchment-input"
                            value={editWord}
                            onChange={(e) => setEditWord(e.target.value)}
                          />
                          <input
                            type="text"
                            className="parchment-input"
                            value={editMeaning}
                            onChange={(e) => setEditMeaning(e.target.value)}
                          />
                          <button
                            type="button"
                            className="mini-btn mini-btn-save"
                            onClick={async () => {
                              const res = await onUpdateWord(item.id, editWord, editMeaning);
                              if (res.ok) {
                                setEditingId(null);
                              } else {
                                setFormMsg(res.error ?? '修改失败');
                              }
                            }}
                          >
                            保存
                          </button>
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => setEditingId(null)}
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="word-row-main">
                            <span className="word-en">{item.word}</span>
                            <span className="word-zh">{item.meaning}</span>
                          </div>
                          <div className="word-row-meta">
                            {item.inMistakeBook && (
                              <span className="tag-badge tag-mistake">
                                错题 {item.mistakeStreak}/3
                              </span>
                            )}
                            {isNewWord(item) && (
                              <span className="tag-badge tag-new">
                                新词 {item.totalAttempts}/3
                              </span>
                            )}
                            {!item.inMistakeBook && !isNewWord(item) && (
                              <span className="tag-badge tag-mastered">已学会</span>
                            )}
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => {
                                setEditingId(item.id);
                                setEditWord(item.word);
                                setEditMeaning(item.meaning);
                              }}
                            >
                              编辑
                            </button>
                            <button
                              type="button"
                              className="mini-btn mini-btn-danger"
                              onClick={() => onDeleteWord(item.id)}
                            >
                              删除
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="modal-body">
            <div className="import-guide">
              支持 <strong>CSV</strong>、<strong>JSON</strong> 或 <strong>纯文本</strong>（每行一个，可用逗号、Tab、冒号、横杠或空格分隔）：
              <code>compass, 指南针</code> / <code>lantern - 灯笼</code> /{' '}
              <code>{`[{"word":"voyage","meaning":"航行"}]`}</code>
            </div>

            <div className="import-file-row">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,.txt,text/csv,application/json,text/plain"
                className="sr-only-file"
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="cartoon-btn cartoon-btn-sky"
                onClick={() => fileInputRef.current?.click()}
              >
                选择本地文件 (.csv / .json / .txt)
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() =>
                  setBatchText(
                    'quest, 探索；冒险任务\nshield, 盾牌；保护\nocarina, 陶笛\ntemple, 神殿；庙宇',
                  )
                }
              >
                填入示例
              </button>
            </div>

            <textarea
              className="parchment-textarea"
              rows={8}
              placeholder="在此粘贴词库文本、CSV 或 JSON 内容..."
              value={batchText}
              onChange={(e) => {
                setBatchText(e.target.value);
                setImportReport(null);
              }}
            />

            {importReport && <p className="modal-notice">{importReport}</p>}

            <div className="import-actions">
              <button
                type="button"
                className="cartoon-btn cartoon-btn-emerald"
                onClick={handleBatchImport}
              >
                确认导入词库
              </button>
            </div>
          </div>
        )}

        <footer className="modal-footer">
          <div className="footer-left-actions">
            <button
              type="button"
              className="mini-btn"
              onClick={() => triggerDownload(exportWordsToCsv(words), 'vocabulary.csv', 'text/csv;charset=utf-8')}
              disabled={words.length === 0}
            >
              导出 CSV
            </button>
            <button
              type="button"
              className="mini-btn"
              onClick={() =>
                triggerDownload(exportWordsToJson(words), 'vocabulary.json', 'application/json')
              }
              disabled={words.length === 0}
            >
              导出 JSON
            </button>
            <button type="button" className="mini-btn" onClick={onLoadStarterDeck}>
              恢复示例词库
            </button>
          </div>
          <div>
            {!confirmClear ? (
              <button
                type="button"
                className="mini-btn mini-btn-danger"
                onClick={() => setConfirmClear(true)}
                disabled={words.length === 0}
              >
                清空词库
              </button>
            ) : (
              <div className="confirm-clear-group">
                <button
                  type="button"
                  className="mini-btn mini-btn-danger"
                  onClick={async () => {
                    await onClearWords();
                    setConfirmClear(false);
                  }}
                >
                  确认清空
                </button>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setConfirmClear(false)}
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};
