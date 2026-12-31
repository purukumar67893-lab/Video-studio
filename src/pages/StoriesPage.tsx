import { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Play,
  Plus,
  Trash2,
  Wand2,
} from 'lucide-react';
import { generateScript, synthesizeDialogue } from '../lib/api';
import {
  BUILTIN_VOICES,
  makeId,
  type AudioTake,
  type StoryLine,
  type StorySpeaker,
} from '../lib/voices';

interface StoriesPageProps {
  onTakeCreated: (take: AudioTake, audioBase64: string) => Promise<void>;
}

const INITIAL_SPEAKERS: StorySpeaker[] = [
  { speaker: 'Alex', voice: 'Puck' },
  { speaker: 'Maya', voice: 'Kore' },
];

const INITIAL_LINES: StoryLine[] = [
  {
    id: 'ln-1',
    speaker: 'Alex',
    text: 'Welcome back! <breath> Today we are talking about why great audio makes even a quiet room feel alive.',
    style: 'Warm, upbeat podcast host',
  },
  {
    id: 'ln-2',
    speaker: 'Maya',
    text: 'That is so true, |yeah| pacing and natural pauses matter almost more than the microphone itself.',
    style: 'Curious, thoughtful co-host',
  },
  {
    id: 'ln-3',
    speaker: 'Alex',
    text: '<laugh> Especially when someone forgets to leave space to breathe before the big reveal.',
    style: 'Lighthearted and smiling',
  },
];

export function StoriesPage({ onTakeCreated }: StoriesPageProps) {
  const [title, setTitle] = useState('Sound & Pacing Episode');
  const [format, setFormat] = useState<'podcast' | 'story' | 'narration'>('podcast');
  const [topic, setTopic] = useState('');
  const [speakers, setSpeakers] = useState<StorySpeaker[]>(INITIAL_SPEAKERS);
  const [lines, setLines] = useState<StoryLine[]>(INITIAL_LINES);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateLine = (id: string, patch: Partial<StoryLine>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const addLine = () => {
    const lastSpeaker = lines[lines.length - 1]?.speaker;
    const nextSpeaker =
      speakers.find((s) => s.speaker !== lastSpeaker)?.speaker || speakers[0]?.speaker || 'Alex';
    setLines((prev) => [
      ...prev,
      { id: makeId('ln'), speaker: nextSpeaker, text: '', style: '' },
    ]);
  };

  const removeLine = (id: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  };

  const updateSpeakerVoice = (speakerName: string, voice: string) => {
    setSpeakers((prev) =>
      prev.map((s) => (s.speaker === speakerName ? { ...s, voice } : s))
    );
  };

  const addSpeaker = () => {
    const idx = speakers.length + 1;
    const fallbackVoices = ['Charon', 'Aoede', 'Fenrir', 'Zephyr', 'Orus'];
    const name = `Speaker ${idx}`;
    setSpeakers((prev) => [
      ...prev,
      { speaker: name, voice: fallbackVoices[idx % fallbackVoices.length] },
    ]);
  };

  const handleDraftScript = async () => {
    if (!topic.trim()) {
      setError('Enter a topic or premise to draft a script.');
      return;
    }
    setError(null);
    setIsDrafting(true);
    try {
      const cast = format === 'narration' ? [speakers[0]?.speaker || 'Narrator'] : speakers.map((s) => s.speaker);
      const res = await generateScript({
        topic: topic.trim(),
        format,
        speakers: cast,
      });
      if (res.title) setTitle(res.title);
      if (Array.isArray(res.lines) && res.lines.length > 0) {
        setLines(
          res.lines.map((l) => ({
            id: makeId('ln'),
            speaker: l.speaker,
            text: l.text,
            style: l.style || '',
          }))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not draft script.');
    } finally {
      setIsDrafting(false);
    }
  };

  const handleRenderEpisode = async () => {
    const validLines = lines.filter((l) => l.text.trim().length > 0);
    if (validLines.length === 0) {
      setError('Add at least one line of dialogue before rendering.');
      return;
    }
    setError(null);
    setIsRendering(true);
    try {
      const result = await synthesizeDialogue({
        lines: validLines.map((l) => ({
          speaker: l.speaker,
          text: l.text.trim(),
          style: l.style.trim(),
        })),
        speakers,
      });

      const take: AudioTake = {
        id: makeId('story'),
        title: title.trim() || 'Untitled story',
        kind: 'story',
        text: validLines.map((l) => `${l.speaker}: ${l.text}`).join('\n'),
        voiceName: `${speakers.map((s) => s.speaker).slice(0, 3).join(', ')}`,
        baseVoice: speakers[0]?.voice || 'Puck',
        language: 'en-US',
        modelUsed: result.modelUsed,
        durationSeconds: result.durationSeconds,
        createdAt: Date.now(),
        hasAudio: true,
        mimeType: result.mimeType,
      };
      await onTakeCreated(take, result.audioBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to render multi-speaker audio.');
    } finally {
      setIsRendering(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
            Stories &amp; Podcasts
          </h1>
          <p className="text-sm text-[var(--studio-muted)]">
            Produce multi-speaker episodes with distinct cast voices, natural cues like &lt;laugh&gt; or |yeah|, and one-click WAV export.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRenderEpisode}
          disabled={isRendering}
          className="studio-btn-primary inline-flex shrink-0 items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium whitespace-nowrap"
        >
          {isRendering ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Rendering episode…</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              <span>Render full audio</span>
            </>
          )}
        </button>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main script editor */}
        <div className="space-y-4 lg:col-span-8">
          <div className="studio-panel p-5 space-y-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Episode title"
              placeholder="Episode or story title"
              className="studio-field w-full px-3.5 py-2 text-base font-medium"
            />

            <div className="space-y-3">
              {lines.map((line) => (
                <div
                  key={line.id}
                  className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-canvas)] p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={line.speaker}
                        onChange={(e) => updateLine(line.id, { speaker: e.target.value })}
                        aria-label="Line speaker"
                        className="studio-field px-2.5 py-1 text-xs font-medium"
                      >
                        {speakers.map((s) => (
                          <option key={s.speaker} value={s.speaker}>
                            {s.speaker} ({s.voice})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={line.style}
                        onChange={(e) => updateLine(line.id, { style: e.target.value })}
                        placeholder="Delivery direction (optional)"
                        aria-label="Delivery direction"
                        className="studio-field w-48 px-2.5 py-1 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.id)}
                      disabled={lines.length <= 1}
                      aria-label="Remove line"
                      className="rounded-md p-1 text-[var(--studio-subtle)] hover:text-red-500 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    value={line.text}
                    onChange={(e) => updateLine(line.id, { text: e.target.value })}
                    rows={2}
                    placeholder="Write dialogue line… Supports <breath>, <laugh>, |yeah|, |mhm|"
                    className="w-full resize-none bg-transparent text-sm leading-relaxed text-[var(--studio-text)] placeholder:text-[var(--studio-subtle)] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[var(--studio-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add dialogue line</span>
            </button>
          </div>
        </div>

        {/* Right rail: Cast + Script drafter */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="studio-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--studio-text)]">Cast</h2>
              {speakers.length < 4 && (
                <button
                  type="button"
                  onClick={addSpeaker}
                  className="text-xs font-medium text-[var(--studio-action-text)] hover:underline"
                >
                  + Add speaker
                </button>
              )}
            </div>
            <div className="space-y-3">
              {speakers.map((s) => (
                <div key={s.speaker} className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-[var(--studio-text)]">
                    {s.speaker}
                  </span>
                  <select
                    value={s.voice}
                    onChange={(e) => updateSpeakerVoice(s.speaker, e.target.value)}
                    aria-label={`Voice for ${s.speaker}`}
                    className="studio-field px-2.5 py-1.5 text-xs"
                  >
                    {BUILTIN_VOICES.map((v) => (
                      <option key={v.baseVoice} value={v.baseVoice}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="studio-panel p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-[var(--studio-text)]">Draft script from idea</h2>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'podcast' | 'story' | 'narration')}
              aria-label="Script format"
              className="studio-field w-full px-3 py-2 text-xs"
            >
              <option value="podcast">Dual-host podcast</option>
              <option value="story">Short audio drama</option>
              <option value="narration">Single narrator story</option>
            </select>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={3}
              placeholder="e.g. Two friends debating whether analog synths sound warmer than digital plugins..."
              className="studio-field w-full resize-none px-3 py-2 text-xs leading-relaxed"
            />
            <button
              type="button"
              onClick={handleDraftScript}
              disabled={isDrafting || !topic.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--studio-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--studio-text)] transition-colors hover:bg-[var(--studio-raised)] disabled:opacity-50"
            >
              {isDrafting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Writing draft…</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Generate dialogue draft</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
