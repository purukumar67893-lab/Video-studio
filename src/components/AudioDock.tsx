import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  Repeat,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AudioTake } from '../lib/voices';
import { formatClock } from '../lib/voices';
import { WaveformBars } from './WaveformBars';

interface AudioDockProps {
  take: AudioTake | null;
  audioUrl: string | null;
  autoPlaySignal: number;
  onClose: () => void;
}

const RATES = [0.75, 1, 1.25, 1.5, 2];

export function AudioDock({ take, audioUrl, autoPlaySignal, onClose }: AudioDockProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [loop, setLoop] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.92);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !audioUrl) {
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      return;
    }
    el.src = audioUrl;
    el.playbackRate = rate;
    el.loop = loop;
    el.muted = muted;
    el.volume = volume;
    setCurrentTime(0);

    if (autoPlaySignal > 0) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUrl, autoPlaySignal]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = rate;
  }, [rate]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.loop = loop;
  }, [loop]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = muted;
    el.volume = volume;
  }, [muted, volume]);

  if (!take || !audioUrl) return null;

  const effectiveDuration = duration || take.durationSeconds || 0;
  const progress = effectiveDuration > 0 ? Math.min(1, currentTime / effectiveDuration) : 0;

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (fraction: number) => {
    const el = audioRef.current;
    if (!el || effectiveDuration <= 0) return;
    const nextTime = fraction * effectiveDuration;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const cycleRate = () => {
    const idx = RATES.indexOf(rate);
    setRate(RATES[(idx + 1) % RATES.length]);
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = audioUrl;
    const safeName = take.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'voicestudio-take';
    a.download = `${safeName}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      role="region"
      aria-label="Audio playback dock"
      className="shrink-0 border-t border-[var(--studio-border)] bg-[var(--studio-sidebar)] px-4 py-3 md:px-6"
    >
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          if (!loop) setIsPlaying(false);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4">
        {/* Track metadata & play button */}
        <div className="flex min-w-0 items-center gap-3 md:w-64 md:shrink-0">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="studio-btn-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-[var(--studio-text)]">
              {take.title}
            </div>
            <div className="flex items-center gap-1.5 truncate text-xs text-[var(--studio-muted)]">
              <span>{take.voiceName}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{take.kind}</span>
            </div>
          </div>
        </div>

        {/* Center waveform timeline */}
        <div className="flex min-w-[200px] flex-1 items-center gap-3">
          <span className="studio-tabular font-mono text-xs text-[var(--studio-muted)] w-10 text-right shrink-0">
            {formatClock(currentTime)}
          </span>
          <div className="flex-1 min-w-0">
            <WaveformBars audioUrl={audioUrl} progress={progress} barCount={72} height={32} onSeek={handleSeek} />
          </div>
          <span className="studio-tabular font-mono text-xs text-[var(--studio-muted)] w-10 shrink-0">
            {formatClock(effectiveDuration)}
          </span>
        </div>

        {/* Right transport controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={cycleRate}
            aria-label={`Playback speed ${rate}x`}
            className="studio-tabular rounded-md px-2.5 py-1.5 font-mono text-xs font-medium text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)] whitespace-nowrap"
          >
            {rate}x
          </button>
          <button
            type="button"
            onClick={() => setLoop((v) => !v)}
            aria-label={loop ? 'Disable loop' : 'Enable loop'}
            aria-pressed={loop}
            className={`rounded-md p-2 transition-colors ${
              loop
                ? 'bg-[var(--studio-action-soft)] text-[var(--studio-action-text)]'
                : 'text-[var(--studio-muted)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]'
            }`}
          >
            <Repeat className="h-4 w-4" />
          </button>
          <div className="hidden sm:flex items-center gap-1.5 px-1">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="rounded-md p-1.5 text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
            >
              {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              aria-label="Volume"
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (next > 0 && muted) setMuted(false);
              }}
              className="h-1 w-16 cursor-pointer accent-[var(--studio-action)]"
            />
          </div>
          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download WAV"
            title="Download WAV"
            className="rounded-md p-2 text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            title="Close player"
            className="rounded-md p-2 text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
