import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Heart,
  Loader2,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { synthesizeSpeech } from '../lib/api';
import {
  getInitials,
  makeId,
  type AudioTake,
  type VoiceProfile,
} from '../lib/voices';

interface VoiceLibraryPageProps {
  voices: VoiceProfile[];
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onDeleteCustomVoice: (id: string) => void;
  onUseVoice: (voiceId: string) => void;
  onTakeCreated: (take: AudioTake, audioBase64: string) => Promise<void>;
}

const FILTERS = ['All', 'Favorites', 'Custom', 'Narration', 'Conversational', 'Documentary', 'Expressive'] as const;

export function VoiceLibraryPage({
  voices,
  favoriteIds,
  onToggleFavorite,
  onDeleteCustomVoice,
  onUseVoice,
  onTakeCreated,
}: VoiceLibraryPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const favSet = new Set(favoriteIds);

  const filtered = voices.filter((voice) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      voice.name.toLowerCase().includes(q) ||
      voice.tone.toLowerCase().includes(q) ||
      voice.accent.toLowerCase().includes(q) ||
      voice.category.toLowerCase().includes(q);
    if (!matchesQuery) return false;
    if (filter === 'All') return true;
    if (filter === 'Favorites') return favSet.has(voice.id);
    if (filter === 'Custom') return voice.source !== 'builtin';
    return voice.category === filter;
  });

  const handlePreview = async (voice: VoiceProfile) => {
    setError(null);
    setPreviewingId(voice.id);
    try {
      const result = await synthesizeSpeech({
        text: voice.sampleLine,
        voice: voice.baseVoice,
        style: voice.stylePrompt,
        model: voice.source === 'designed' ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts',
      });
      const take: AudioTake = {
        id: makeId('prev'),
        title: `${voice.name} — Preview`,
        kind: 'preview',
        text: voice.sampleLine,
        voiceName: voice.name,
        baseVoice: voice.baseVoice,
        language: 'en-US',
        style: voice.stylePrompt,
        modelUsed: result.modelUsed,
        durationSeconds: result.durationSeconds,
        createdAt: Date.now(),
        hasAudio: true,
        mimeType: result.mimeType,
      };
      await onTakeCreated(take, result.audioBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview playback failed.');
    } finally {
      setPreviewingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
          Voice Library
        </h1>
        <p className="text-sm text-[var(--studio-muted)]">
          Browse studio voices and your custom designed personas. Preview any voice directly in the playback dock.
        </p>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search + filter tabs */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--studio-subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search voices…"
            aria-label="Search voices"
            className="studio-field w-full py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--studio-sidebar)] p-1 border border-[var(--studio-border)]">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === item
                  ? 'bg-[var(--studio-card)] text-[var(--studio-text)] shadow-sm'
                  : 'text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="studio-panel p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[var(--studio-text)]">No matching voices</p>
          <p className="text-xs text-[var(--studio-muted)]">
            Try clearing your search or create a custom voice in Voice Design.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((voice) => {
            const isFav = favSet.has(voice.id);
            return (
              <div key={voice.id} className="studio-panel flex flex-col justify-between gap-4 p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                        style={{ backgroundColor: voice.accentColor }}
                      >
                        {getInitials(voice.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[var(--studio-text)]">
                          {voice.name}
                        </div>
                        <div className="truncate text-xs text-[var(--studio-muted)]">
                          {voice.source === 'builtin' ? voice.category : `Custom · ${voice.baseVoice}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(voice.id)}
                        aria-label={isFav ? `Remove ${voice.name} from favorites` : `Favorite ${voice.name}`}
                        aria-pressed={isFav}
                        className={`rounded-md p-1.5 transition-colors ${
                          isFav
                            ? 'text-rose-500'
                            : 'text-[var(--studio-subtle)] hover:text-[var(--studio-text)]'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                      {voice.source !== 'builtin' && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomVoice(voice.id)}
                          aria-label={`Delete ${voice.name}`}
                          className="rounded-md p-1.5 text-[var(--studio-subtle)] hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--studio-muted)] line-clamp-2">
                    {voice.tone}. {voice.pacing}.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--studio-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => handlePreview(voice)}
                    disabled={previewingId === voice.id}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[var(--studio-action-soft)] px-3 py-1.5 text-xs font-medium text-[var(--studio-action-text)] transition-colors hover:bg-[var(--studio-action)] hover:text-white disabled:opacity-50"
                  >
                    {previewingId === voice.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" />
                    )}
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUseVoice(voice.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--studio-muted)] transition-colors hover:text-[var(--studio-text)]"
                  >
                    <span>Use voice</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
