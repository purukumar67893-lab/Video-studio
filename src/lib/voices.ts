export type NavPage =
  | 'home'
  | 'speech'
  | 'design'
  | 'dub'
  | 'transcribe'
  | 'stories'
  | 'voices'
  | 'history';

export type VoiceCategory = 'Narration' | 'Conversational' | 'Documentary' | 'Expressive' | 'Custom';

export interface VoiceProfile {
  id: string;
  name: string;
  baseVoice: string;
  tone: string;
  category: VoiceCategory;
  accent: string;
  pacing: string;
  ageRange?: string;
  genderPresentation?: string;
  stylePrompt: string;
  sampleLine: string;
  source: 'builtin' | 'designed' | 'reference';
  accentColor: string;
  favorite?: boolean;
  createdAt?: number;
}

export interface AudioTake {
  id: string;
  title: string;
  kind: 'speech' | 'design' | 'dub' | 'story' | 'preview';
  text: string;
  voiceName: string;
  baseVoice: string;
  language: string;
  style?: string;
  modelUsed: string;
  durationSeconds: number;
  createdAt: number;
  hasAudio: boolean;
  mimeType: string;
}

export interface TranscriptRecord {
  id: string;
  title: string;
  sourceName: string;
  text: string;
  translatedText?: string;
  summary?: string;
  targetLanguage?: string;
  createdAt: number;
  durationLabel?: string;
}

export interface DubSegment {
  id: string;
  speaker: string;
  sourceText: string;
  translatedText: string;
  timingNote: string;
  styleHint: string;
  voice: string;
  audioTakeId?: string;
  targetSeconds: number;
}

export interface StoryLine {
  id: string;
  speaker: string;
  text: string;
  style: string;
}

export interface StorySpeaker {
  speaker: string;
  voice: string;
}

export const BUILTIN_VOICES: VoiceProfile[] = [
  {
    id: 'builtin-kore',
    name: 'Kore',
    baseVoice: 'Kore',
    tone: 'Firm, clear, balanced',
    category: 'Narration',
    accent: 'Neutral International',
    pacing: 'Steady and articulate',
    genderPresentation: 'Alto',
    ageRange: '30s',
    stylePrompt: 'Clear, grounded studio delivery with confident articulation and natural warmth.',
    sampleLine: 'Welcome to VoiceStudio. Every take you render here is shaped for crisp, natural playback.',
    source: 'builtin',
    accentColor: '#4c6ef5',
  },
  {
    id: 'builtin-puck',
    name: 'Puck',
    baseVoice: 'Puck',
    tone: 'Upbeat, bright, agile',
    category: 'Conversational',
    accent: 'General American',
    pacing: 'Brisk and lively',
    genderPresentation: 'Tenor',
    ageRange: '20s–30s',
    stylePrompt: 'Energetic, approachable host tone with natural smile and responsive phrasing.',
    sampleLine: 'Wait until you hear how smooth this sounds! Let us jump right into the episode.',
    source: 'builtin',
    accentColor: '#0ca678',
  },
  {
    id: 'builtin-charon',
    name: 'Charon',
    baseVoice: 'Charon',
    tone: 'Informative, calm, resonant',
    category: 'Documentary',
    accent: 'Neutral International',
    pacing: 'Measured and unhurried',
    genderPresentation: 'Baritone',
    ageRange: '40s',
    stylePrompt: 'Rich documentary narration with calm authority, clean pauses, and zero rush.',
    sampleLine: 'Across four thousand miles of open ocean, the migration follows the same quiet currents each autumn.',
    source: 'builtin',
    accentColor: '#5c7cfa',
  },
  {
    id: 'builtin-fenrir',
    name: 'Fenrir',
    baseVoice: 'Fenrir',
    tone: 'Excitable, punchy, dynamic',
    category: 'Expressive',
    accent: 'General American',
    pacing: 'Dynamic and driving',
    genderPresentation: 'Baritone',
    ageRange: '30s',
    stylePrompt: 'Expressive, kinetic delivery built for trailers, launches, and high-energy storytelling.',
    sampleLine: 'Three, two, one—the lights come up, and everything changes from this moment on.',
    source: 'builtin',
    accentColor: '#f76707',
  },
  {
    id: 'builtin-zephyr',
    name: 'Zephyr',
    baseVoice: 'Zephyr',
    tone: 'Bright, airy, approachable',
    category: 'Conversational',
    accent: 'General American',
    pacing: 'Natural and flowing',
    genderPresentation: 'Soprano',
    ageRange: '20s',
    stylePrompt: 'Light, friendly conversational tone ideal for guides, assistants, and walkthroughs.',
    sampleLine: 'Here is a quick walkthrough so you can get your first script sounding just right in seconds.',
    source: 'builtin',
    accentColor: '#15aabf',
  },
  {
    id: 'builtin-aoede',
    name: 'Aoede',
    baseVoice: 'Aoede',
    tone: 'Breezy, warm, expressive',
    category: 'Narration',
    accent: 'Neutral International',
    pacing: 'Smooth and melodic',
    genderPresentation: 'Mezzo-soprano',
    ageRange: '30s',
    stylePrompt: 'Warm editorial storytelling with gentle dynamic shifts and intimate microphone presence.',
    sampleLine: 'She closed the notebook, listened to the rain against the glass, and smiled to herself.',
    source: 'builtin',
    accentColor: '#be4bdb',
  },
  {
    id: 'builtin-leda',
    name: 'Leda',
    baseVoice: 'Leda',
    tone: 'Youthful, crisp, curious',
    category: 'Conversational',
    accent: 'General American',
    pacing: 'Engaged and clear',
    genderPresentation: 'Soprano',
    ageRange: '20s',
    stylePrompt: 'Curious, bright educational delivery with crisp diction and welcoming warmth.',
    sampleLine: 'Have you ever wondered why some rooms make your voice echo while others feel completely still?',
    source: 'builtin',
    accentColor: '#e64980',
  },
  {
    id: 'builtin-orus',
    name: 'Orus',
    baseVoice: 'Orus',
    tone: 'Firm, poised, authoritative',
    category: 'Documentary',
    accent: 'Neutral International',
    pacing: 'Deliberate and even',
    genderPresentation: 'Baritone',
    ageRange: '40s–50s',
    stylePrompt: 'Composed broadcast delivery with steady cadence and clear emphasis on key terms.',
    sampleLine: 'Quarterly figures confirm steady adoption across every region entering the second half of the year.',
    source: 'builtin',
    accentColor: '#7950f2',
  },
  {
    id: 'builtin-sulafat',
    name: 'Sulafat',
    baseVoice: 'Sulafat',
    tone: 'Warm, soothing, grounded',
    category: 'Narration',
    accent: 'Neutral International',
    pacing: 'Calm and unhurried',
    genderPresentation: 'Alto',
    ageRange: '30s–40s',
    stylePrompt: 'Soothing late-night radio warmth, close-mic presence, and gentle breathing pauses.',
    sampleLine: 'Take a slow breath, let the noise settle behind you, and listen to how quiet the evening feels.',
    source: 'builtin',
    accentColor: '#12b886',
  },
  {
    id: 'builtin-enceladus',
    name: 'Enceladus',
    baseVoice: 'Enceladus',
    tone: 'Breathy, soft, cinematic',
    category: 'Expressive',
    accent: 'Neutral International',
    pacing: 'Intimate and reflective',
    genderPresentation: 'Tenor',
    ageRange: '30s',
    stylePrompt: 'Intimate, softly spoken cinematic voice suited for reflective monologues and fiction.',
    sampleLine: 'Nobody knew who left the lantern burning by the dock, only that it never went out.',
    source: 'builtin',
    accentColor: '#339af0',
  },
];

export const LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'de-DE', label: 'German' },
  { code: 'it-IT', label: 'Italian' },
  { code: 'pt-BR', label: 'Portuguese (Brazil)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'ja-JP', label: 'Japanese' },
  { code: 'ko-KR', label: 'Korean' },
  { code: 'zh-CN', label: 'Mandarin Chinese' },
  { code: 'ar-XA', label: 'Arabic' },
  { code: 'nl-NL', label: 'Dutch' },
  { code: 'pl-PL', label: 'Polish' },
  { code: 'tr-TR', label: 'Turkish' },
  { code: 'ru-RU', label: 'Russian' },
  { code: 'vi-VN', label: 'Vietnamese' },
  { code: 'id-ID', label: 'Indonesian' },
];

export const STYLE_PRESETS = [
  { label: 'Natural Studio', style: 'Warm, clear, natural microphone delivery with balanced pacing.' },
  { label: 'News Anchor', style: 'Crisp, poised broadcast news anchor with steady rhythm and authority.' },
  { label: 'Documentary', style: 'Calm, reflective documentary narrator with measured pauses.' },
  { label: 'Podcast Host', style: 'Relaxed, conversational podcast host with lively inflection and warmth.' },
  { label: 'Audiobook', style: 'Intimate, expressive fiction narrator with gentle pacing and vivid emotion.' },
  { label: 'Whispered', style: 'Soft, close-mic whispered delivery, calm and unhurried.' },
  { label: 'Product Keynote', style: 'Confident, inspiring stage keynote speaker with purposeful emphasis.' },
  { label: 'Meditation', style: 'Slow, soothing, calm guided meditation voice with spacious pauses.' },
];

export const EXPRESSIVE_CUES = [
  { tag: '<breath>', label: 'Breath' },
  { tag: '<laugh>', label: 'Laugh' },
  { tag: '<sigh>', label: 'Sigh' },
  { tag: '<gasp>', label: 'Gasp' },
  { tag: '|yeah|', label: 'Yeah cue' },
  { tag: '|mhm|', label: 'Mhm cue' },
];

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function base64ToBlob(base64: string, mimeType = 'audio/wav'): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read audio file'));
    reader.readAsDataURL(blob);
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'V';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
