async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await res.json().catch(() => ({ error: `Request failed (${res.status})` }));
  if (!res.ok) {
    throw new Error(typeof payload?.error === 'string' ? payload.error : `Request failed (${res.status})`);
  }
  return payload as T;
}

export interface TtsResponse {
  audioBase64: string;
  mimeType: string;
  durationSeconds: number;
  modelUsed: string;
}

export function synthesizeSpeech(params: {
  text: string;
  voice: string;
  language?: string;
  style?: string;
  model?: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';
}): Promise<TtsResponse> {
  return postJson<TtsResponse>('/api/tts', params);
}

export function synthesizeDialogue(params: {
  lines: Array<{ speaker: string; text: string; style?: string }>;
  speakers: Array<{ speaker: string; voice: string }>;
}): Promise<TtsResponse> {
  return postJson<TtsResponse>('/api/tts/dialogue', params);
}

export interface TranscribeResponse {
  text: string;
  translatedText?: string;
  summary?: string;
  modelUsed: string;
}

export function transcribeAudio(params: {
  audioBase64: string;
  mimeType: string;
  targetLanguage?: string;
  summarize?: boolean;
}): Promise<TranscribeResponse> {
  return postJson<TranscribeResponse>('/api/transcribe', params);
}

export interface DesignedVoiceSuggestion {
  name: string;
  genderPresentation: string;
  ageRange: string;
  accent: string;
  tone: string;
  pacing: string;
  baseVoice: string;
  stylePrompt: string;
  sampleLine: string;
}

export function suggestVoiceDesign(prompt: string): Promise<DesignedVoiceSuggestion> {
  return postJson<DesignedVoiceSuggestion>('/api/voice-design/suggest', { prompt });
}

export interface ReferenceVoiceAnalysis {
  suggestedName: string;
  baseVoice: string;
  stylePrompt: string;
  tone: string;
  pacing: string;
  accent: string;
  notes: string;
}

export function analyzeVoiceReference(params: {
  audioBase64: string;
  mimeType: string;
}): Promise<ReferenceVoiceAnalysis> {
  return postJson<ReferenceVoiceAnalysis>('/api/voice-reference/analyze', params);
}

export interface DubTranslateResponse {
  segments: Array<{
    id: string;
    translatedText: string;
    timingNote: string;
    styleHint: string;
  }>;
}

export function translateDubSegments(params: {
  segments: Array<{ id: string; speaker: string; text: string; targetSeconds?: number }>;
  sourceLanguage: string;
  targetLanguage: string;
  tone?: string;
}): Promise<DubTranslateResponse> {
  return postJson<DubTranslateResponse>('/api/dub/translate', params);
}

export interface ScriptGenerateResponse {
  title: string;
  lines: Array<{
    speaker: string;
    text: string;
    style: string;
  }>;
}

export function generateScript(params: {
  topic: string;
  format: 'podcast' | 'story' | 'narration';
  speakers: string[];
}): Promise<ScriptGenerateResponse> {
  return postJson<ScriptGenerateResponse>('/api/script/generate', params);
}
