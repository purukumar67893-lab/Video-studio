import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Languages,
  Mic,
  Play,
  Wand2,
} from 'lucide-react';
import type { AudioTake, NavPage, TranscriptRecord, VoiceProfile } from '../lib/voices';
import { formatClock, formatRelativeTime, getInitials } from '../lib/voices';

interface HomePageProps {
  voices: VoiceProfile[];
  takes: AudioTake[];
  transcripts: TranscriptRecord[];
  onNavigate: (page: NavPage) => void;
  onSelectVoiceForSpeech: (voiceId: string) => void;
  onPlayTake: (take: AudioTake) => void;
}

const DESTINATIONS: Array<{
  page: NavPage;
  title: string;
  description: string;
  icon: typeof AudioLines;
  tone: string;
}> = [
  {
    page: 'speech',
    title: 'Speech Studio',
    description: 'Generate crisp narration or analyze a reference voice clip to match its cadence and tone.',
    icon: AudioLines,
    tone: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
  },
  {
    page: 'design',
    title: 'Voice Design',
    description: 'Describe a voice persona in plain language, audition it instantly, and save it to your library.',
    icon: Wand2,
    tone: 'bg-violet-500/12 text-violet-600 dark:text-violet-300',
  },
  {
    page: 'dub',
    title: 'Dubbing',
    description: 'Translate scripts with timing guidance and render natural voiced dubs in 18 languages.',
    icon: Languages,
    tone: 'bg-teal-500/12 text-teal-600 dark:text-teal-300',
  },
  {
    page: 'transcribe',
    title: 'Transcribe',
    description: 'Record from your microphone or upload audio for accurate transcripts, translations, and summaries.',
    icon: Mic,
    tone: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-300',
  },
  {
    page: 'stories',
    title: 'Stories & Podcasts',
    description: 'Write or draft multi-speaker scripts with vocal cues and render full episodes as WAV audio.',
    icon: BookOpen,
    tone: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
  },
];

export function HomePage({
  voices,
  takes,
  transcripts,
  onNavigate,
  onSelectVoiceForSpeech,
  onPlayTake,
}: HomePageProps) {
  const featuredVoices = voices.slice(0, 6);
  const recentTakes = takes.slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-5 py-8 md:px-8 md:py-10">
      {/* Intro heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--studio-text)] md:text-4xl">
            VoiceStudio workspace
          </h1>
          <p className="text-[15px] leading-relaxed text-[var(--studio-muted)]">
            Produce speech, design custom personas, dub scripts across languages, transcribe recordings, and render multi-speaker stories from one workspace.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('speech')}
          className="studio-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap"
        >
          <span>New voiceover</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Primary studio destinations */}
      <section aria-labelledby="workspaces-heading" className="space-y-4">
        <h2 id="workspaces-heading" className="text-sm font-semibold text-[var(--studio-muted)]">
          Tools
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATIONS.map(({ page, title, description, icon: Icon, tone }) => (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              className="studio-panel group flex h-full flex-col items-start gap-4 p-5 text-left transition-colors duration-150 hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-raised)]"
            >
              <div className="flex w-full items-center justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--studio-subtle)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--studio-text)]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[15px] font-semibold text-[var(--studio-text)]">{title}</h3>
                <p className="text-sm leading-relaxed text-[var(--studio-muted)]">{description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Two-column lower shelf: Voices + Recent takes */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <section aria-labelledby="voices-heading" className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 id="voices-heading" className="text-sm font-semibold text-[var(--studio-muted)]">
              Ready voices
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('voices')}
              className="text-xs font-medium text-[var(--studio-action-text)] hover:underline whitespace-nowrap"
            >
              View all ({voices.length})
            </button>
          </div>
          <div className="studio-panel divide-y divide-[var(--studio-border)]">
            {featuredVoices.map((voice) => (
              <button
                key={voice.id}
                type="button"
                onClick={() => onSelectVoiceForSpeech(voice.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--studio-raised)] first:rounded-t-2xl last:rounded-b-2xl"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: voice.accentColor }}
                >
                  {getInitials(voice.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-[var(--studio-text)]">
                    {voice.name}
                  </div>
                  <div className="truncate text-xs text-[var(--studio-muted)]">
                    {voice.category} · {voice.tone}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--studio-subtle)]" />
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="recent-heading" className="space-y-4 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 id="recent-heading" className="text-sm font-semibold text-[var(--studio-muted)]">
              Recent activity
            </h2>
            {(takes.length > 0 || transcripts.length > 0) && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-[var(--studio-action-text)] hover:underline whitespace-nowrap"
              >
                Open history
              </button>
            )}
          </div>

          {recentTakes.length === 0 && transcripts.length === 0 ? (
            <div className="studio-panel flex flex-col items-start justify-center gap-3 p-6">
              <p className="text-sm text-[var(--studio-muted)]">
                Your generated voiceovers, dubbed segments, stories, and transcripts will appear here and stay saved in your browser.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('speech')}
                className="rounded-lg border border-[var(--studio-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--studio-text)] transition-colors hover:bg-[var(--studio-raised)]"
              >
                Create your first take
              </button>
            </div>
          ) : (
            <div className="studio-panel divide-y divide-[var(--studio-border)]">
              {recentTakes.map((take) => (
                <div
                  key={take.id}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[var(--studio-raised)] first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <button
                    type="button"
                    onClick={() => onPlayTake(take)}
                    disabled={!take.hasAudio}
                    aria-label={`Play ${take.title}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--studio-action-soft)] text-[var(--studio-action-text)] transition-colors hover:bg-[var(--studio-action)] hover:text-white disabled:opacity-40"
                  >
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-[var(--studio-text)]">
                      {take.title}
                    </div>
                    <div className="flex items-center gap-1.5 truncate text-xs text-[var(--studio-muted)]">
                      <span>{take.voiceName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{take.kind}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(take.createdAt)}</span>
                    </div>
                  </div>
                  <span className="studio-tabular font-mono text-xs text-[var(--studio-subtle)] shrink-0">
                    {formatClock(take.durationSeconds)}
                  </span>
                </div>
              ))}
              {recentTakes.length === 0 && transcripts.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--studio-raised)] first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[var(--studio-text)]">
                      {item.title}
                    </div>
                    <div className="truncate text-xs text-[var(--studio-muted)]">
                      Transcript · {formatRelativeTime(item.createdAt)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
