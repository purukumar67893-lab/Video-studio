import { useEffect, useMemo, useRef, useState } from 'react';

interface WaveformBarsProps {
  audioUrl: string | null;
  progress: number; // 0 to 1
  barCount?: number;
  height?: number;
  onSeek?: (fraction: number) => void;
  interactive?: boolean;
}

function deterministicFallback(count: number, seedText: string): number[] {
  let seed = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    seed = (seed * 31 + seedText.charCodeAt(i)) | 0;
  }
  return Array.from({ length: count }, (_, idx) => {
    const x = Math.sin(idx * 0.45 + seed * 0.01) * 0.5 + 0.5;
    const y = Math.cos(idx * 0.21 + 1.3) * 0.35 + 0.65;
    return Math.max(0.14, Math.min(0.96, x * 0.6 + y * 0.4));
  });
}

export function WaveformBars({
  audioUrl,
  progress,
  barCount = 64,
  height = 36,
  onSeek,
  interactive = true,
}: WaveformBarsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [peaks, setPeaks] = useState<number[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!audioUrl) {
      setPeaks(null);
      return;
    }

    async function decodePeaks() {
      try {
        const res = await fetch(audioUrl as string);
        const buf = await res.arrayBuffer();
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(buf);
        const channel = decoded.getChannelData(0);
        const blockSize = Math.max(1, Math.floor(channel.length / barCount));
        const nextPeaks: number[] = [];
        let maxPeak = 0.001;

        for (let i = 0; i < barCount; i += 1) {
          const start = i * blockSize;
          const end = Math.min(channel.length, start + blockSize);
          let sum = 0;
          for (let j = start; j < end; j += 1) {
            const abs = Math.abs(channel[j]);
            if (abs > sum) sum = abs;
          }
          if (sum > maxPeak) maxPeak = sum;
          nextPeaks.push(sum);
        }
        await ctx.close();
        if (!cancelled) {
          setPeaks(nextPeaks.map((p) => Math.max(0.12, p / maxPeak)));
        }
      } catch {
        if (!cancelled) setPeaks(null);
      }
    }

    void decodePeaks();
    return () => {
      cancelled = true;
    };
  }, [audioUrl, barCount]);

  const bars = useMemo(
    () => peaks ?? deterministicFallback(barCount, audioUrl || 'voicestudio'),
    [peaks, barCount, audioUrl]
  );

  const handlePointer = (clientX: number) => {
    if (!interactive || !onSeek || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const fraction = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(fraction);
  };

  return (
    <div
      ref={containerRef}
      role={interactive ? 'slider' : undefined}
      aria-label={interactive ? 'Audio timeline' : undefined}
      aria-valuemin={interactive ? 0 : undefined}
      aria-valuemax={interactive ? 100 : undefined}
      aria-valuenow={interactive ? Math.round(progress * 100) : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={(e) => handlePointer(e.clientX)}
      onKeyDown={(e) => {
        if (!interactive || !onSeek) return;
        if (e.key === 'ArrowRight') onSeek(Math.min(1, progress + 0.05));
        if (e.key === 'ArrowLeft') onSeek(Math.max(0, progress - 0.05));
      }}
      className={`flex w-full items-center gap-[2px] select-none ${interactive ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-action)] rounded-md' : ''}`}
      style={{ height }}
    >
      {bars.map((amp, idx) => {
        const barFraction = (idx + 0.5) / bars.length;
        const active = barFraction <= progress;
        return (
          <span
            key={idx}
            className="flex-1 rounded-full transition-colors duration-100"
            style={{
              height: `${Math.round(amp * 100)}%`,
              backgroundColor: active ? 'var(--studio-action)' : 'var(--studio-border-strong)',
              minWidth: '2px',
            }}
          />
        );
      })}
    </div>
  );
}
