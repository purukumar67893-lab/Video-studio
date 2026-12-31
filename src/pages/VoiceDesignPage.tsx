import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Play,
  Save,
  Wand2,
} from 'lucide-react';
import { suggestVoiceDesign, synthesizeSpeech } from '../lib/api';
import {
  BUILTIN_VOICES,
  getInitials,
  makeId,
  type AudioTake,
  type VoiceProfile,
} from '../lib/voices';

interface VoiceDesignPageProps {
  onSaveVoice: (voice: VoiceProfile) => void;
  onTakeCreated: (take: AudioTake, audioBase64: string) => Promise<void>;
}

const INSPIRATION_PROMPTS = [
  'A calm late-night science podcaster in her late 30s with a warm alto voice and unhurried pauses.',
  'An energetic indie game trailer narrator, gravelly baritone, punchy and suspenseful.',
  'A reassuring British museum audio guide with crisp diction and quiet enthusiasm.',
  'A gentle storybook narrator for children with melodic warmth and gentle pacing.',
];

const ACCENT_COLORS = ['#4c6ef5', '#be4bdb', '#0ca678', '#f76707', '#15aabf', '#e64980', '#7950f2'];

export function VoiceDesignPage({ onSaveVoice, onTakeCreated }: VoiceDesignPageProps) {
  const [prompt, setPrompt] = useState(INSPIRATION_PROMPTS[0]);
  const [isDesigning, setIsDesigning] = useState(false);
  const [isAuditioning, setIsAuditioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [name, setName] = useState('Nocturne Host');
  const [baseVoice, setBaseVoice] = useState('Sulafat');
  const [tone, setTone] = useState('Warm, thoughtful, calm');
  const [accent, setAccent] = useState('Neutral International');
  const [ageRange, setAgeRange] = useState('Late 30s');
  const [pacing, setPacing] = useState('Unhurried with gentle pauses');
  const [stylePrompt, setStylePrompt] = useState(
    'Warm alto voice recorded close to the microphone for a late-night science podcast, calm pacing with natural reflective pauses.'
  );
  const [sampleLine, setSampleLine] = useState(
    'Somewhere past the orbit of Neptune, sunlight takes over four hours just to reach a single grain of dust.'
  );
  const [accentColor, setAccentColor] = useState('#7950f2');

  const handleDraftProfile = async () => {
    if (!prompt.trim()) {
      setError('Enter a description of the voice you want to design.');
      return;
    }
    setError(null);
    setSavedNotice(null);
    setIsDesigning(true);
    try {
      const suggestion = await suggestVoiceDesign(prompt.trim());
      setName(suggestion.name);
      setBaseVoice(suggestion.baseVoice);
      setTone(suggestion.tone);
      setAccent(suggestion.accent);
      setAgeRange(suggestion.ageRange);
      setPacing(suggestion.pacing);
      setStylePrompt(suggestion.stylePrompt);
      setSampleLine(suggestion.sampleLine);
      setAccentColor(ACCENT_COLORS[Math.floor(Math.random() * ACCENT_COLORS.length)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not design voice profile.');
    } finally {
      setIsDesigning(false);
    }
  };

  const handleAudition = async () => {
    if (!sampleLine.trim()) {
      setError('Enter an audition line to preview this voice.');
      return;
    }
    setError(null);
    setIsAuditioning(true);
    try {
      const result = await synthesizeSpeech({
        text: sampleLine.trim(),
        voice: baseVoice,
        style: stylePrompt.trim(),
        model: 'gemini-3.8-flash-tts',
      });
      const take: AudioTake = {
        id: makeId('design'),
        title: `${name.trim() || 'Designed Voice'} — Audition`,
        kind: 'design',
        text: sampleLine.trim(),
        voiceName: name.trim() || baseVoice,
        baseVoice,
        language: 'en-US',
        style: stylePrompt.trim(),
        modelUsed: result.modelUsed,
        durationSeconds: result.durationSeconds,
        createdAt: Date.now(),
        hasAudio: true,
        mimeType: result.mimeType,
      };
      await onTakeCreated(take, result.audioBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audition synthesis failed.');
    } finally {
      setIsAuditioning(false);
    }
  };

  const handleSave = () => {
    const cleanName = name.trim() || 'Custom Voice';
    const profile: VoiceProfile = {
      id: makeId('custom'),
      name: cleanName,
      baseVoice,
      tone: tone.trim() || 'Custom designed',
      category: 'Custom',
      accent: accent.trim() || 'Neutral',
      pacing: pacing.trim() || 'Balanced',
      ageRange: ageRange.trim(),
      stylePrompt: stylePrompt.trim(),
      sampleLine: sampleLine.trim(),
      source: 'designed',
      accentColor,
      createdAt: Date.now(),
    };
    onSaveVoice(profile);
    setSavedNotice(`Saved "${cleanName}" to your Voice Library.`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
          Voice Design
        </h1>
        <p className="text-sm text-[var(--studio-muted)]">
          Describe a voice persona in plain words, fine-tune its delivery traits, audition it live, and save it for reuse.
        </p>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <Check className="h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Description prompt */}
        <div className="space-y-5 lg:col-span-5">
          <div className="studio-panel p-5 space-y-4">
            <label htmlFor="design-prompt" className="block text-sm font-semibold text-[var(--studio-text)]">
              Describe the voice
            </label>
            <textarea
              id="design-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={5}
              placeholder="Age, tone, accent, microphone feel, energy, and role..."
              className="studio-field w-full resize-none px-3.5 py-3 text-sm leading-relaxed"
            />
            <button
              type="button"
              onClick={handleDraftProfile}
              disabled={isDesigning || !prompt.trim()}
              className="studio-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium"
            >
              {isDesigning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Designing persona…</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  <span>Generate voice profile</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-[var(--studio-muted)]">Try an idea</h2>
            <div className="space-y-2">
              {INSPIRATION_PROMPTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPrompt(item)}
                  className="block w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-card)] px-4 py-3 text-left text-xs leading-relaxed text-[var(--studio-muted)] transition-colors hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-text)]"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Persona sheet & audition */}
        <div className="lg:col-span-7">
          <div className="studio-panel p-5 md:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--studio-border)] pb-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {getInitials(name)}
                </div>
                <div>
                  <div className="text-base font-semibold text-[var(--studio-text)]">
                    {name || 'Untitled persona'}
                  </div>
                  <div className="text-xs text-[var(--studio-muted)]">
                    Base: {baseVoice} · {accent} · {ageRange}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--studio-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--studio-text)] transition-colors hover:bg-[var(--studio-raised)] whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save to library</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="persona-name" className="block text-xs font-medium text-[var(--studio-muted)]">
                  Persona name
                </label>
                <input
                  id="persona-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="studio-field w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="persona-base" className="block text-xs font-medium text-[var(--studio-muted)]">
                  Base studio voice
                </label>
                <select
                  id="persona-base"
                  value={baseVoice}
                  onChange={(e) => setBaseVoice(e.target.value)}
                  className="studio-field w-full px-3 py-2 text-sm"
                >
                  {BUILTIN_VOICES.map((v) => (
                    <option key={v.baseVoice} value={v.baseVoice}>
                      {v.name} ({v.tone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="persona-tone" className="block text-xs font-medium text-[var(--studio-muted)]">
                  Tone
                </label>
                <input
                  id="persona-tone"
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="studio-field w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="persona-pacing" className="block text-xs font-medium text-[var(--studio-muted)]">
                  Pacing
                </label>
                <input
                  id="persona-pacing"
                  type="text"
                  value={pacing}
                  onChange={(e) => setPacing(e.target.value)}
                  className="studio-field w-full px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="persona-style" className="block text-xs font-medium text-[var(--studio-muted)]">
                Voice direction prompt
              </label>
              <textarea
                id="persona-style"
                value={stylePrompt}
                onChange={(e) => setStylePrompt(e.target.value)}
                rows={3}
                className="studio-field w-full resize-none px-3 py-2 text-sm leading-relaxed"
              />
            </div>

            <div className="space-y-2 border-t border-[var(--studio-border)] pt-4">
              <label htmlFor="persona-sample" className="block text-xs font-medium text-[var(--studio-muted)]">
                Audition line
              </label>
              <textarea
                id="persona-sample"
                value={sampleLine}
                onChange={(e) => setSampleLine(e.target.value)}
                rows={3}
                className="studio-field w-full resize-none px-3 py-2.5 text-sm leading-relaxed"
              />
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleAudition}
                  disabled={isAuditioning || !sampleLine.trim()}
                  className="studio-btn-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium whitespace-nowrap"
                >
                  {isAuditioning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Rendering audition…</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>Audition voice</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
