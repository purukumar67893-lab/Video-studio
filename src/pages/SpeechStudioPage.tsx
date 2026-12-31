import { useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Play,
  Save,
  Upload,
} from 'lucide-react';
import { analyzeVoiceReference, synthesizeSpeech } from '../lib/api';
import {
  blobToBase64,
  EXPRESSIVE_CUES,
  formatClock,
  getInitials,
  LANGUAGES,
  makeId,
  STYLE_PRESETS,
  type AudioTake,
  type VoiceProfile,
} from '../lib/voices';

interface SpeechStudioPageProps {
  voices: VoiceProfile[];
  selectedVoiceId: string;
  onSelectVoiceId: (id: string) => void;
  onTakeCreated: (take: AudioTake, audioBase64: string) => Promise<void>;
  onSaveVoice: (voice: VoiceProfile) => void;
  onPlayTake: (take: AudioTake) => void;
  recentTakes: AudioTake[];
}

export function SpeechStudioPage({
  voices,
  selectedVoiceId,
  onSelectVoiceId,
  onTakeCreated,
  onSaveVoice,
  onPlayTake,
  recentTakes,
}: SpeechStudioPageProps) {
  const activeVoice = voices.find((v) => v.id === selectedVoiceId) ?? voices[0];
  const [title, setTitle] = useState('');
  const [text, setText] = useState(
    activeVoice?.sampleLine ||
      'Welcome to VoiceStudio. Adjust the speaking direction, add expressive cues, and render your take when ready.'
  );
  const [language, setLanguage] = useState('en-US');
  const [style, setStyle] = useState(activeVoice?.stylePrompt || STYLE_PRESETS[0].style);
  const [modelMode, setModelMode] = useState<'auto' | 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts'>('auto');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reference voice analysis state
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [refNotice, setRefNotice] = useState<string | null>(null);
  const [refProfileName, setRefProfileName] = useState<string | null>(null);
  const [refBaseVoice, setRefBaseVoice] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estSeconds = Math.max(0, Math.round(wordCount / 2.4));

  const handleVoicePick = (voice: VoiceProfile) => {
    onSelectVoiceId(voice.id);
    setStyle(voice.stylePrompt);
    setRefProfileName(null);
    setRefBaseVoice(null);
    setRefNotice(null);
  };

  const insertCue = (tag: string) => {
    const el = textareaRef.current;
    if (!el) {
      setText((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${tag} `);
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const spacerBefore = before && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
    const spacerAfter = after && !after.startsWith(' ') && !after.startsWith('\n') ? ' ' : ' ';
    const next = `${before}${spacerBefore}${tag}${spacerAfter}${after}`;
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + spacerBefore.length + tag.length + spacerAfter.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleReferenceFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setRefNotice(null);
    setIsAnalyzing(true);
    try {
      const base64 = await blobToBase64(file);
      const analysis = await analyzeVoiceReference({
        audioBase64: base64,
        mimeType: file.type || 'audio/wav',
      });
      setStyle(analysis.stylePrompt);
      setRefProfileName(analysis.suggestedName);
      setRefBaseVoice(analysis.baseVoice);
      const matched = voices.find((v) => v.baseVoice === analysis.baseVoice);
      if (matched) onSelectVoiceId(matched.id);
      setRefNotice(`Matched "${analysis.suggestedName}" to base voice ${analysis.baseVoice} (${analysis.tone}, ${analysis.pacing}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze reference recording.');
    } finally {
      setIsAnalyzing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveRefProfile = () => {
    if (!refProfileName || !refBaseVoice) return;
    const colors = ['#4c6ef5', '#0ca678', '#f76707', '#be4bdb', '#15aabf', '#e64980'];
    const profile: VoiceProfile = {
      id: makeId('ref'),
      name: refProfileName,
      baseVoice: refBaseVoice,
      tone: 'Reference matched',
      category: 'Custom',
      accent: 'Matched from clip',
      pacing: 'Natural',
      stylePrompt: style,
      sampleLine: text.slice(0, 140),
      source: 'reference',
      accentColor: colors[Math.floor(Math.random() * colors.length)],
      createdAt: Date.now(),
    };
    onSaveVoice(profile);
    onSelectVoiceId(profile.id);
    setRefNotice(`Saved "${profile.name}" to your Voice Library.`);
    setRefProfileName(null);
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError('Enter some text before generating speech.');
      return;
    }
    setError(null);
    setIsGenerating(true);
    try {
      const result = await synthesizeSpeech({
        text: text.trim(),
        voice: activeVoice?.baseVoice || 'Kore',
        language,
        style: style.trim(),
        model: modelMode === 'auto' ? undefined : modelMode,
      });

      const takeTitle =
        title.trim() ||
        text
          .trim()
          .split(/\s+/)
          .slice(0, 6)
          .join(' ')
          .replace(/[.,!?;:]+$/, '') ||
        'Untitled take';

      const take: AudioTake = {
        id: makeId('take'),
        title: takeTitle,
        kind: 'speech',
        text: text.trim(),
        voiceName: activeVoice?.name || 'Kore',
        baseVoice: activeVoice?.baseVoice || 'Kore',
        language,
        style: style.trim(),
        modelUsed: result.modelUsed,
        durationSeconds: result.durationSeconds,
        createdAt: Date.now(),
        hasAudio: true,
        mimeType: result.mimeType,
      };
      await onTakeCreated(take, result.audioBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speech synthesis failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
          Speech Studio
        </h1>
        <p className="text-sm text-[var(--studio-muted)]">
          Turn scripts into studio-quality speech with voice direction, expressive cues, or reference audio matching.
        </p>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Script editor */}
        <div className="space-y-4 lg:col-span-8">
          <div className="studio-panel p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Take title (optional)"
                aria-label="Take title"
                className="studio-field w-full px-3 py-2 text-sm sm:max-w-xs"
              />
              <div className="flex items-center gap-3 text-xs text-[var(--studio-muted)] studio-tabular font-mono shrink-0">
                <span>{wordCount} words</span>
                <span aria-hidden="true">·</span>
                <span>{text.length} chars</span>
                <span aria-hidden="true">·</span>
                <span>~{formatClock(estSeconds)}</span>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={9}
              placeholder="Write or paste your script here..."
              aria-label="Script text"
              className="studio-field w-full resize-y px-4 py-3.5 text-[15px] leading-relaxed"
            />

            {/* Expressive vocal cues toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-[var(--studio-subtle)]">Insert cue:</span>
                {EXPRESSIVE_CUES.map((cue) => (
                  <button
                    key={cue.tag}
                    type="button"
                    onClick={() => insertCue(cue.tag)}
                    className="rounded-md border border-[var(--studio-border)] bg-[var(--studio-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--studio-muted)] transition-colors hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-text)] whitespace-nowrap"
                  >
                    {cue.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating || !text.trim()}
                className="studio-btn-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating…</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Generate speech</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Reference audio analyzer card */}
          <div className="studio-panel p-5 space-y-3">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-[var(--studio-text)] flex items-center gap-2">
                  <Mic className="h-4 w-4 text-[var(--studio-action-text)]" />
                  <span>Reference voice matching</span>
                </h2>
                <p className="text-xs text-[var(--studio-muted)]">
                  Upload a clean sample clip to match its pacing, pitch, and tone with the closest studio voice.
                </p>
              </div>
              <div className="shrink-0">
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => void handleReferenceFile(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--studio-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--studio-text)] transition-colors hover:bg-[var(--studio-raised)] disabled:opacity-50 whitespace-nowrap"
                >
                  {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  <span>{isAnalyzing ? 'Analyzing…' : 'Upload reference clip'}</span>
                </button>
              </div>
            </div>

            {refNotice && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--studio-action-soft)] px-3.5 py-2.5 text-xs text-[var(--studio-text)]">
                <span>{refNotice}</span>
                {refProfileName && (
                  <button
                    type="button"
                    onClick={handleSaveRefProfile}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[var(--studio-action)] px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap"
                  >
                    <Save className="h-3 w-3" />
                    <span>Save to Library</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Recent takes from Speech Studio */}
          {recentTakes.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold text-[var(--studio-muted)]">Recent speech takes</h2>
              <div className="studio-panel divide-y divide-[var(--studio-border)]">
                {recentTakes.slice(0, 4).map((take) => (
                  <div key={take.id} className="flex items-center gap-3 px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => onPlayTake(take)}
                      disabled={!take.hasAudio}
                      aria-label={`Play ${take.title}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--studio-action-soft)] text-[var(--studio-action-text)] hover:bg-[var(--studio-action)] hover:text-white transition-colors"
                    >
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-[var(--studio-text)]">{take.title}</div>
                      <div className="truncate text-xs text-[var(--studio-muted)]">
                        {take.voiceName} · {take.language}
                      </div>
                    </div>
                    <span className="studio-tabular font-mono text-xs text-[var(--studio-subtle)]">
                      {formatClock(take.durationSeconds)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: Voice & Direction Inspector */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="studio-panel p-5 space-y-5">
            <div className="space-y-2">
              <label htmlFor="speech-voice-select" className="block text-xs font-semibold text-[var(--studio-muted)]">
                Voice
              </label>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: activeVoice?.accentColor || '#4c6ef5' }}
                >
                  {getInitials(activeVoice?.name || 'K')}
                </div>
                <select
                  id="speech-voice-select"
                  value={activeVoice?.id || ''}
                  onChange={(e) => {
                    const found = voices.find((v) => v.id === e.target.value);
                    if (found) handleVoicePick(found);
                  }}
                  className="studio-field w-full px-3 py-2 text-sm"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.category}
                    </option>
                  ))}
                </select>
              </div>
              {activeVoice && (
                <p className="text-xs text-[var(--studio-subtle)]">
                  {activeVoice.tone} · {activeVoice.pacing}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="speech-language-select" className="block text-xs font-semibold text-[var(--studio-muted)]">
                Language
              </label>
              <select
                id="speech-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="studio-field w-full px-3 py-2 text-sm"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--studio-muted)]">
                Style presets
              </span>
              <div className="flex flex-wrap gap-1.5">
                {STYLE_PRESETS.map((preset) => {
                  const selected = style === preset.style;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setStyle(preset.style)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[var(--studio-action)] text-white'
                          : 'bg-[var(--studio-canvas)] text-[var(--studio-muted)] border border-[var(--studio-border)] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="speech-style-input" className="block text-xs font-semibold text-[var(--studio-muted)]">
                Delivery direction
              </label>
              <textarea
                id="speech-style-input"
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                rows={3}
                placeholder="Describe tone, pacing, warmth, or mood..."
                className="studio-field w-full resize-none px-3 py-2 text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-2 border-t border-[var(--studio-border)] pt-4">
              <label htmlFor="speech-model-select" className="block text-xs font-semibold text-[var(--studio-muted)]">
                Synthesis profile
              </label>
              <select
                id="speech-model-select"
                value={modelMode}
                onChange={(e) => setModelMode(e.target.value as 'auto' | 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts')}
                className="studio-field w-full px-3 py-2 text-xs"
              >
                <option value="auto">Automatic (Flash for cues & rich direction)</option>
                <option value="gemini-3.8-flash-lite-tts">Fast narration (Flash-Lite TTS)</option>
                <option value="gemini-3.8-flash-tts">Expressive & Voice Design (Flash TTS)</option>
              </select>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
