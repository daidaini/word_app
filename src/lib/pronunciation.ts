export type PronunciationAccent = 'us' | 'uk';

export interface PronounceResult {
  source: 'audio_cache' | 'audio_network' | 'speech_synthesis' | 'none';
}

const MAX_BLOB_CACHE = 120;
const blobUrlCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activePlaySeq = 0;

function pickBestEnglishVoice(accent: PronunciationAccent): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const targetLang = accent === 'uk' ? 'en-gb' : 'en-us';
  const exactMatches = voices.filter((v) => v.lang.toLowerCase().startsWith(targetLang));
  const englishMatches =
    exactMatches.length > 0
      ? exactMatches
      : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));

  if (englishMatches.length === 0) return null;

  // Prefer natural/neural/Google/Microsoft voices when available
  const preferred = englishMatches.find((v) =>
    /natural|google|samantha|aria|jenny|guy|daniel|serena/i.test(v.name),
  );
  return preferred ?? englishMatches[0];
}

export function stopPronunciation(): void {
  activePlaySeq += 1;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

function playAudioUrl(url: string, playSeq: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Audio === 'undefined' || playSeq !== activePlaySeq) {
      resolve(false);
      return;
    }

    const audio = new Audio(url);
    activeAudio = audio;

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) {
        activeAudio = null;
      }
      resolve(ok);
    };

    audio.addEventListener('ended', () => finish(true), { once: true });
    audio.addEventListener('error', () => finish(false), { once: true });

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.catch(() => finish(false));
    }
  });
}

function speakWithWebSpeech(
  word: string,
  accent: PronunciationAccent,
  playSeq: number,
): Promise<boolean> {
  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined' ||
      playSeq !== activePlaySeq
    ) {
      resolve(false);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = accent === 'uk' ? 'en-GB' : 'en-US';
      utterance.rate = 0.92;
      utterance.pitch = 1.0;

      const voice = pickBestEnglishVoice(accent);
      if (voice) {
        utterance.voice = voice;
      }

      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      utterance.onend = () => done(true);
      utterance.onerror = () => done(false);

      // Guard against browsers where speechSynthesis never fires onend
      window.setTimeout(() => done(true), 4500);
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve(false);
    }
  });
}

function cacheBlobUrl(key: string, objectUrl: string): void {
  if (blobUrlCache.size >= MAX_BLOB_CACHE) {
    const oldestKey = blobUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = blobUrlCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      blobUrlCache.delete(oldestKey);
    }
  }
  blobUrlCache.set(key, objectUrl);
}

/**
 * Pronounces an English word:
 * 1) Plays authentic human pronunciation via /api/pronounce (disk-cached on backend + blob-cached in browser)
 * 2) Falls back seamlessly to browser Web Speech API if offline or unavailable.
 */
export async function pronounceWord(
  rawWord: string,
  options: { accent?: PronunciationAccent } = {},
): Promise<PronounceResult> {
  const word = rawWord.trim();
  if (!word) {
    return { source: 'none' };
  }

  const accent: PronunciationAccent = options.accent ?? 'us';
  stopPronunciation();
  const playSeq = activePlaySeq;

  const cacheKey = `${accent}:${word.toLowerCase()}`;
  const cachedUrl = blobUrlCache.get(cacheKey);
  if (cachedUrl) {
    const played = await playAudioUrl(cachedUrl, playSeq);
    if (played) {
      return { source: 'audio_cache' };
    }
  }

  // Try backend human pronunciation endpoint (/api/pronounce)
  try {
    const res = await fetch(
      `/api/pronounce?word=${encodeURIComponent(word)}&accent=${encodeURIComponent(accent)}`,
    );
    if (playSeq !== activePlaySeq) {
      return { source: 'none' };
    }
    if (res.ok) {
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('audio')) {
        const blob = await res.blob();
        if (playSeq !== activePlaySeq) {
          return { source: 'none' };
        }
        const objectUrl = URL.createObjectURL(blob);
        cacheBlobUrl(cacheKey, objectUrl);
        const played = await playAudioUrl(objectUrl, playSeq);
        if (played) {
          return { source: 'audio_network' };
        }
      }
    }
  } catch {
    // Fall through cleanly to Web Speech API fallback
  }

  if (playSeq !== activePlaySeq) {
    return { source: 'none' };
  }

  const spoken = await speakWithWebSpeech(word, accent, playSeq);
  return { source: spoken ? 'speech_synthesis' : 'none' };
}
