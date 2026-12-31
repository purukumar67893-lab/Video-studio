import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { loadAudioBlob } from '../lib/storage';
import {
  formatClock,
  formatRelativeTime,
  type AudioTake,
  type TranscriptRecord,
} from '../lib/voices';

interface HistoryPageProps {
  takes: AudioTake[];
  transcripts: TranscriptRecord[];
  onPlayTake: (take: AudioTake) => void;
  onDeleteTake: (id: string) => void;
  onDeleteTranscript: (id: string) => void;
}

export function HistoryPage({
  takes,
  transcripts,
  onPlayTake,
  onDeleteTake,
  onDeleteTranscript,
}: HistoryPageProps) {
  const [tab, setTab] = useState<'audio' | 'transcripts'>('audio');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  const filteredTakes = takes.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.voiceName.toLowerCase().includes(q) ||
      t.text.toLowerCase().includes(q)
  );

  const filteredTranscripts = transcripts.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.text.toLowerCase().includes(q)
  );

  const handleDownloadTake = async (take: AudioTake) => {
    const blob = await loadAudioBlob(take.id);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = take.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'take';
    a.download = `${safeName}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyTranscript = async (item: TranscriptRecord) => {
    await navigator.clipboard.writeText(item.text).catch(() => {});
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
          History
        </h1>
        <p className="text-sm text-[var(--studio-muted)]">
          Replay, download, or manage saved audio takes and transcripts stored locally in your browser.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--studio-sidebar)] p-1 border border-[var(--studio-border)] w-fit">
          <button
            type="button"
            onClick={() => setTab('audio')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'audio'
                ? 'bg-[var(--studio-card)] text-[var(--studio-text)] shadow-sm'
                : 'text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
            }`}
          >
            Audio takes ({takes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('transcripts')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'transcripts'
                ? 'bg-[var(--studio-card)] text-[var(--studio-text)] shadow-sm'
                : 'text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
            }`}
          >
            Transcripts ({transcripts.length})
          </button>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--studio-subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter history…"
            aria-label="Filter history"
            className="studio-field w-full py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {tab === 'audio' ? (
        filteredTakes.length === 0 ? (
          <div className="studio-panel p-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-[var(--studio-text)]">No saved audio takes yet</p>
            <p className="text-xs text-[var(--studio-muted)]">
              Takes generated in Speech Studio, Voice Design, Dubbing, or Stories appear here automatically.
            </p>
          </div>
        ) : (
          <div className="studio-panel divide-y divide-[var(--studio-border)]">
            {filteredTakes.map((take) => (
              <div key={take.id} className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--studio-raised)] transition-colors first:rounded-t-2xl last:rounded-b-2xl">
                <button
                  type="button"
                  onClick={() => onPlayTake(take)}
                  disabled={!take.hasAudio}
                  aria-label={`Play ${take.title}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--studio-action-soft)] text-[var(--studio-action-text)] hover:bg-[var(--studio-action)] hover:text-white transition-colors disabled:opacity-40"
                >
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-[var(--studio-text)]">
                    {take.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--studio-muted)]">
                    <span>{take.voiceName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{take.kind}</span>
                    <span aria-hidden="true">·</span>
                    <span>{take.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTime(take.createdAt)}</span>
                  </div>
                </div>
                <span className="studio-tabular font-mono text-xs text-[var(--studio-subtle)] hidden sm:inline shrink-0">
                  {formatClock(take.durationSeconds)}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDownloadTake(take)}
                    aria-label={`Download ${take.title}`}
                    className="rounded-md p-2 text-[var(--studio-muted)] hover:bg-[var(--studio-card)] hover:text-[var(--studio-text)]"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTake(take.id)}
                    aria-label={`Delete ${take.title}`}
                    className="rounded-md p-2 text-[var(--studio-muted)] hover:bg-[var(--studio-card)] hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredTranscripts.length === 0 ? (
        <div className="studio-panel p-10 text-center space-y-1.5">
          <p className="text-sm font-medium text-[var(--studio-text)]">No saved transcripts yet</p>
          <p className="text-xs text-[var(--studio-muted)]">
            Transcriptions created from microphone recordings or uploaded files appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTranscripts.map((item) => (
            <div key={item.id} className="studio-panel p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[var(--studio-text)]">
                    {item.title}
                  </div>
                  <div className="text-xs text-[var(--studio-muted)]">
                    {formatRelativeTime(item.createdAt)}
                    {item.targetLanguage ? ` · Translated to ${item.targetLanguage}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyTranscript(item)}
                    aria-label="Copy transcript"
                    className="rounded-md p-2 text-[var(--studio-muted)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
                  >
                    {copiedId === item.id ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTranscript(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="rounded-md p-2 text-[var(--studio-muted)] hover:bg-[var(--studio-raised)] hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--studio-text)]">
                {item.text}
              </p>
              {item.summary && (
                <div className="border-t border-[var(--studio-border)] pt-3 text-xs leading-relaxed text-[var(--studio-muted)] whitespace-pre-wrap">
                  <strong className="text-[var(--studio-text)]">Summary:</strong> {item.summary}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
