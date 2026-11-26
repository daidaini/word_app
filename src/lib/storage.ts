import type { AppPersistedState, WordEntry } from '../types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data;
}

export async function fetchAppState(): Promise<AppPersistedState> {
  return requestJson<AppPersistedState>('/api/state', { method: 'GET' });
}

export async function apiAddWord(
  word: string,
  meaning: string,
): Promise<{ ok: true; entry: WordEntry } | { ok: false; error: string }> {
  try {
    return await requestJson<{ ok: true; entry: WordEntry }>('/api/words', {
      method: 'POST',
      body: JSON.stringify({ word, meaning }),
    });
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : '添加失败',
    };
  }
}

export async function apiUpdateWord(
  id: string,
  word: string,
  meaning: string,
): Promise<{ ok: true; entry: WordEntry } | { ok: false; error: string }> {
  try {
    return await requestJson<{ ok: true; entry: WordEntry }>(
      `/api/words/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ word, meaning }),
      },
    );
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : '修改失败',
    };
  }
}

export async function apiDeleteWord(id: string): Promise<{ ok: true; cycleSeenIds: string[] }> {
  return requestJson<{ ok: true; cycleSeenIds: string[] }>(
    `/api/words/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
}

export async function apiImportWords(
  entries: Array<{ word: string; meaning: string }>,
): Promise<{ ok: true; addedCount: number; skippedExisting: number; words: WordEntry[] }> {
  return requestJson<{
    ok: true;
    addedCount: number;
    skippedExisting: number;
    words: WordEntry[];
  }>('/api/words/import', {
    method: 'POST',
    body: JSON.stringify({ entries }),
  });
}

export async function apiReplaceWords(
  words: WordEntry[],
): Promise<{ ok: true; words: WordEntry[]; cycleSeenIds: string[] }> {
  return requestJson<{ ok: true; words: WordEntry[]; cycleSeenIds: string[] }>('/api/words', {
    method: 'PUT',
    body: JSON.stringify({ words }),
  });
}

export async function apiLoadStarterDeck(): Promise<{
  ok: true;
  words: WordEntry[];
  cycleSeenIds: string[];
}> {
  return requestJson<{ ok: true; words: WordEntry[]; cycleSeenIds: string[] }>(
    '/api/words/starter',
    { method: 'POST' },
  );
}

export async function apiSaveWordProgress(entry: WordEntry): Promise<{ ok: true; entry: WordEntry }> {
  return requestJson<{ ok: true; entry: WordEntry }>(
    `/api/words/${encodeURIComponent(entry.id)}/progress`,
    {
      method: 'PATCH',
      body: JSON.stringify({ entry }),
    },
  );
}

export async function apiUpdateMeta(patch: {
  cycleSeenIds?: string[];
  soundMuted?: boolean;
}): Promise<{ ok: true; cycleSeenIds: string[]; soundMuted: boolean }> {
  return requestJson<{ ok: true; cycleSeenIds: string[]; soundMuted: boolean }>('/api/meta', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}
