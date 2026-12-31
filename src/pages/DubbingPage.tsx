import { useState } from 'react';
import {
  AlertCircle,
  Languages,
  Loader2,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { synthesizeSpeech, translateDubSegments } from '../lib/api';
import {
  BUILTIN_VOICES,
  LANGUAGES,
  makeId,
  type AudioTake,
  type DubSegment,
} from '../lib/voices';

interface DubbingPageProps {
  onTakeCreated: (take: AudioTake, audioBase64: string) => Promise<void>;
}

const INITIAL_SEGMENTS: DubSegment[] = [
  {
    id: 'seg-1',
    speaker: 'Host',
    sourceText: 'Welcome back to the studio. Today we are looking at how sound shapes memory.',
    translatedText: '',
    timingNote: '',
    styleHint: 'Warm, welcoming opening',
    voice: 'Kore',
    targetSeconds: 4.5,
  },
  {
    id: 'seg-2',
    speaker: 'Guest',
    sourceText: 'Even a single voice heard for three seconds can bring back an entire afternoon.',
    translatedText: '',
    timingNote: '',
    styleHint: 'Thoughtful, calm tone',
    voice: 'Charon',
    targetSeconds: 4.8,
  },
];

export function DubbingPage({ onTakeCreated }: DubbingPageProps) {
  const [sourceLanguage, setSourceLanguage] = useState('English');
  const [targetLanguage, setTargetLanguage] = useState('Spanish');
  const [targetLangCode, setTargetLangCode] = useState('es-ES');
  const [segments, setSegments] = useState<DubSegment[]>(INITIAL_SEGMENTS);
  const [isTranslating, setIsTranslating] = useState(false);
  const [renderingId, setRenderingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTargetLangChange = (code: string) => {
    setTargetLangCode(code);
    const found = LANGUAGES.find((l) => l.code === code);
    if (found) setTargetLanguage(found.label.replace(/\s*\(.*\)$/, ''));
  };

  const updateSegment = (id: string, patch: Partial<DubSegment>) => {
    setSegments((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addSegment = () => {
    setSegments((prev) => [
      ...prev,
      {
        id: makeId('seg'),
        speaker: prev.length % 2 === 0 ? 'Host' : 'Guest',
        sourceText: '',
        translatedText: '',
        timingNote: '',
        styleHint: 'Natural dubbing delivery',
        voice: prev.length % 2 === 0 ? 'Kore' : 'Charon',
        targetSeconds: 4,
      },
    ]);
  };

  const removeSegment = (id: string) => {
    setSegments((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== id) : prev));
  };

  const handleTranslateAll = async () => {
    const filled = segments.filter((s) => s.sourceText.trim().length > 0);
    if (filled.length === 0) {
      setError('Enter source dialogue in at least one segment before translating.');
      return;
    }
    setError(null);
    setIsTranslating(true);
    try {
      const res = await translateDubSegments({
        sourceLanguage,
        targetLanguage,
        segments: filled.map((s) => ({
          id: s.id,
          speaker: s.speaker,
          text: s.sourceText.trim(),
          targetSeconds: s.targetSeconds,
        })),
      });
      const map = new Map(res.segments.map((item) => [item.id, item]));
      setSegments((prev) =>
        prev.map((seg) => {
          const hit = map.get(seg.id);
          return hit
            ? {
                ...seg,
                translatedText: hit.translatedText,
                timingNote: hit.timingNote,
                styleHint: hit.styleHint,
              }
            : seg;
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleRenderSegment = async (seg: DubSegment) => {
    const scriptText = (seg.translatedText || seg.sourceText).trim();
    if (!scriptText) {
      setError('Translate or enter dubbed text for this segment first.');
      return;
    }
    setError(null);
    setRenderingId(seg.id);
    try {
      const result = await synthesizeSpeech({
        text: scriptText,
        voice: seg.voice,
        language: targetLangCode,
        style: seg.styleHint,
        model: 'gemini-3.8-flash-lite-tts',
      });
      const take: AudioTake = {
        id: makeId('dub'),
        title: `${seg.speaker} (${targetLanguage})`,
        kind: 'dub',
        text: scriptText,
        voiceName: seg.voice,
        baseVoice: seg.voice,
        language: targetLangCode,
        style: seg.styleHint,
        modelUsed: result.modelUsed,
        durationSeconds: result.durationSeconds,
        createdAt: Date.now(),
        hasAudio: true,
        mimeType: result.mimeType,
      };
      await onTakeCreated(take, result.audioBase64);
      updateSegment(seg.id, { audioTakeId: take.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not render dubbed segment.');
    } finally {
      setRenderingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
            Dubbing
          </h1>
          <p className="text-sm text-[var(--studio-muted)]">
            Adapt dialogue to match target timing windows and generate localized voiceovers per segment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={sourceLanguage}
            onChange={(e) => setSourceLanguage(e.target.value)}
            aria-label="Source language"
            className="studio-field px-3 py-2 text-xs"
          >
            {LANGUAGES.map((l) => {
              const name = l.label.replace(/\s*\(.*\)$/, '');
              return (
                <option key={`src-${l.code}`} value={name}>
                  From: {l.label}
                </option>
              );
            })}
          </select>

          <select
            value={targetLangCode}
            onChange={(e) => handleTargetLangChange(e.target.value)}
            aria-label="Target language"
            className="studio-field px-3 py-2 text-xs"
          >
            {LANGUAGES.map((l) => (
              <option key={`tgt-${l.code}`} value={l.code}>
                To: {l.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleTranslateAll}
            disabled={isTranslating}
            className="studio-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap"
          >
            {isTranslating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Translating…</span>
              </>
            ) : (
              <>
                <Languages className="h-3.5 w-3.5" />
                <span>Translate all</span>
              </>
            )}
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        {segments.map((seg, index) => (
          <div key={seg.id} className="studio-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-border)] pb-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="studio-tabular font-mono text-xs text-[var(--studio-subtle)]">
                  #{index + 1}
                </span>
                <input
                  type="text"
                  value={seg.speaker}
                  onChange={(e) => updateSegment(seg.id, { speaker: e.target.value })}
                  aria-label="Speaker name"
                  className="studio-field w-28 px-2.5 py-1 text-xs font-medium"
                />
                <select
                  value={seg.voice}
                  onChange={(e) => updateSegment(seg.id, { voice: e.target.value })}
                  aria-label="Dub voice"
                  className="studio-field px-2.5 py-1 text-xs"
                >
                  {BUILTIN_VOICES.map((v) => (
                    <option key={v.baseVoice} value={v.baseVoice}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5 text-xs text-[var(--studio-muted)]">
                  <span>Target:</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    step={0.5}
                    value={seg.targetSeconds}
                    onChange={(e) => updateSegment(seg.id, { targetSeconds: Number(e.target.value) || 4 })}
                    aria-label="Target duration in seconds"
                    className="studio-field studio-tabular w-14 px-2 py-1 font-mono text-xs"
                  />
                  <span>s</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRenderSegment(seg)}
                  disabled={renderingId === seg.id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--studio-action-soft)] px-3 py-1.5 text-xs font-medium text-[var(--studio-action-text)] transition-colors hover:bg-[var(--studio-action)] hover:text-white disabled:opacity-50 whitespace-nowrap"
                >
                  {renderingId === seg.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3 w-3 fill-current" />
                  )}
                  <span>{renderingId === seg.id ? 'Rendering…' : 'Render dub'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeSegment(seg.id)}
                  disabled={segments.length <= 1}
                  aria-label="Remove segment"
                  className="rounded-lg p-1.5 text-[var(--studio-subtle)] transition-colors hover:bg-[var(--studio-raised)] hover:text-red-500 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--studio-muted)]">
                  Source ({sourceLanguage})
                </label>
                <textarea
                  value={seg.sourceText}
                  onChange={(e) => updateSegment(seg.id, { sourceText: e.target.value })}
                  rows={3}
                  placeholder="Original line..."
                  className="studio-field w-full resize-none px-3 py-2.5 text-sm leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--studio-muted)]">
                  Dubbed script ({targetLanguage})
                </label>
                <textarea
                  value={seg.translatedText}
                  onChange={(e) => updateSegment(seg.id, { translatedText: e.target.value })}
                  rows={3}
                  placeholder="Click Translate all, or write your localized line..."
                  className="studio-field w-full resize-none px-3 py-2.5 text-sm leading-relaxed"
                />
              </div>
            </div>

            {(seg.timingNote || seg.styleHint) && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--studio-muted)]">
                {seg.timingNote && <span>{seg.timingNote}</span>}
                {seg.timingNote && seg.styleHint && <span aria-hidden="true">·</span>}
                {seg.styleHint && <span>Direction: {seg.styleHint}</span>}
              </div>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={addSegment}
          className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[var(--studio-border-strong)] px-4 py-2.5 text-sm font-medium text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
        >
          <Plus className="h-4 w-4" />
          <span>Add segment</span>
        </button>
      </div>
    </div>
  );
}
