import type { AudioTake, TranscriptRecord, VoiceProfile } from './voices';

const KEYS = {
  customVoices: 'voicestudio_custom_voices_v1',
  favoriteVoices: 'voicestudio_favorite_voices_v1',
  takes: 'voicestudio_takes_v1',
  transcripts: 'voicestudio_transcripts_v1',
  theme: 'voicestudio_theme_v1',
} as const;

const DB_NAME = 'voicestudio_audio_db';
const DB_STORE = 'audio_blobs';
const DB_VERSION = 1;

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio storage'));
  });
}

export async function saveAudioBlob(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully skip persistence if storage quota or IndexedDB is unavailable
  }
}

export async function loadAudioBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDb();
    const result = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(id);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(id: string): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage cleanup error
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota failures
  }
}

export function loadCustomVoices(): VoiceProfile[] {
  return readJson<VoiceProfile[]>(KEYS.customVoices, []);
}

export function saveCustomVoices(voices: VoiceProfile[]): void {
  writeJson(KEYS.customVoices, voices);
}

export function loadFavoriteVoiceIds(): string[] {
  return readJson<string[]>(KEYS.favoriteVoices, ['builtin-kore', 'builtin-puck']);
}

export function saveFavoriteVoiceIds(ids: string[]): void {
  writeJson(KEYS.favoriteVoices, ids);
}

export function loadTakes(): AudioTake[] {
  return readJson<AudioTake[]>(KEYS.takes, []);
}

export function saveTakes(takes: AudioTake[]): void {
  writeJson(KEYS.takes, takes.slice(0, 80));
}

export function loadTranscripts(): TranscriptRecord[] {
  return readJson<TranscriptRecord[]>(KEYS.transcripts, []);
}

export function saveTranscripts(items: TranscriptRecord[]): void {
  writeJson(KEYS.transcripts, items.slice(0, 60));
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(KEYS.theme);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
}
