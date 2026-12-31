import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { AudioDock } from './components/AudioDock';
import { BrandMark } from './components/BrandMark';
import { Sidebar } from './components/Sidebar';
import {
  deleteAudioBlob,
  loadAudioBlob,
  loadCustomVoices,
  loadFavoriteVoiceIds,
  loadTakes,
  loadTheme,
  loadTranscripts,
  saveAudioBlob,
  saveCustomVoices,
  saveFavoriteVoiceIds,
  saveTakes,
  saveTheme,
  saveTranscripts,
} from './lib/storage';
import {
  base64ToBlob,
  BUILTIN_VOICES,
  type AudioTake,
  type NavPage,
  type TranscriptRecord,
  type VoiceProfile,
} from './lib/voices';
import { DubbingPage } from './pages/DubbingPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { SpeechStudioPage } from './pages/SpeechStudioPage';
import { StoriesPage } from './pages/StoriesPage';
import { TranscribePage } from './pages/TranscribePage';
import { VoiceDesignPage } from './pages/VoiceDesignPage';
import { VoiceLibraryPage } from './pages/VoiceLibraryPage';

export default function App() {
  const [page, setPage] = useState<NavPage>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());

  const [customVoices, setCustomVoices] = useState<VoiceProfile[]>(() => loadCustomVoices());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteVoiceIds());
  const [takes, setTakes] = useState<AudioTake[]>(() => loadTakes());
  const [transcripts, setTranscripts] = useState<TranscriptRecord[]>(() => loadTranscripts());
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(BUILTIN_VOICES[0].id);

  // Active playback dock state
  const [activeTake, setActiveTake] = useState<AudioTake | null>(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [autoPlaySignal, setAutoPlaySignal] = useState(0);
  const urlCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const cache = urlCacheRef.current;
    return () => {
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const allVoices = useMemo(() => [...customVoices, ...BUILTIN_VOICES], [customVoices]);

  const handleSaveCustomVoice = useCallback((voice: VoiceProfile) => {
    setCustomVoices((prev) => {
      const next = [voice, ...prev];
      saveCustomVoices(next);
      return next;
    });
  }, []);

  const handleDeleteCustomVoice = useCallback((id: string) => {
    setCustomVoices((prev) => {
      const next = prev.filter((v) => v.id !== id);
      saveCustomVoices(next);
      return next;
    });
    setSelectedVoiceId((current) => (current === id ? BUILTIN_VOICES[0].id : current));
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavoriteVoiceIds(next);
      return next;
    });
  }, []);

  const handleTakeCreated = useCallback(async (take: AudioTake, audioBase64: string) => {
    const blob = base64ToBlob(audioBase64, take.mimeType || 'audio/wav');
    await saveAudioBlob(take.id, blob);

    const url = URL.createObjectURL(blob);
    urlCacheRef.current.set(take.id, url);

    setTakes((prev) => {
      const next = [take, ...prev].slice(0, 80);
      saveTakes(next);
      return next;
    });
    setActiveTake(take);
    setActiveAudioUrl(url);
    setAutoPlaySignal((n) => n + 1);
  }, []);

  const handlePlayTake = useCallback(async (take: AudioTake) => {
    let url = urlCacheRef.current.get(take.id) || null;
    if (!url) {
      const blob = await loadAudioBlob(take.id);
      if (!blob) return;
      url = URL.createObjectURL(blob);
      urlCacheRef.current.set(take.id, url);
    }
    setActiveTake(take);
    setActiveAudioUrl(url);
    setAutoPlaySignal((n) => n + 1);
  }, []);

  const handleDeleteTake = useCallback(async (id: string) => {
    await deleteAudioBlob(id);
    const cached = urlCacheRef.current.get(id);
    if (cached) {
      URL.revokeObjectURL(cached);
      urlCacheRef.current.delete(id);
    }
    setTakes((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveTakes(next);
      return next;
    });
    if (activeTake?.id === id) {
      setActiveTake(null);
      setActiveAudioUrl(null);
    }
  }, [activeTake?.id]);

  const handleTranscriptSaved = useCallback((record: TranscriptRecord) => {
    setTranscripts((prev) => {
      const next = [record, ...prev].slice(0, 60);
      saveTranscripts(next);
      return next;
    });
  }, []);

  const handleDeleteTranscript = useCallback((id: string) => {
    setTranscripts((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveTranscripts(next);
      return next;
    });
  }, []);

  const handleUseVoice = useCallback((voiceId: string) => {
    setSelectedVoiceId(voiceId);
    setPage('speech');
  }, []);

  const speechTakes = useMemo(() => takes.filter((t) => t.kind === 'speech'), [takes]);

  return (
    <div className="flex h-full w-full overflow-hidden bg-[var(--studio-canvas)] text-[var(--studio-text)]">
      <Sidebar
        activePage={page}
        onNavigate={setPage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        takeCount={takes.length + transcripts.length}
        voiceCount={allVoices.length}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact mobile top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--studio-border)] bg-[var(--studio-sidebar)] px-4 md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation"
            className="rounded-lg p-2 text-[var(--studio-muted)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setPage('home')}
            className="flex items-center gap-2 font-display text-sm font-semibold"
          >
            <BrandMark className="h-5 w-5" />
            <span>VoiceStudio</span>
          </button>
          <div className="w-9" aria-hidden="true" />
        </header>

        {/* Scrollable main workspace viewport */}
        <main className="flex-1 overflow-y-auto">
          {page === 'home' && (
            <HomePage
              voices={allVoices}
              takes={takes}
              transcripts={transcripts}
              onNavigate={setPage}
              onSelectVoiceForSpeech={handleUseVoice}
              onPlayTake={handlePlayTake}
            />
          )}
          {page === 'speech' && (
            <SpeechStudioPage
              voices={allVoices}
              selectedVoiceId={selectedVoiceId}
              onSelectVoiceId={setSelectedVoiceId}
              onTakeCreated={handleTakeCreated}
              onSaveVoice={handleSaveCustomVoice}
              onPlayTake={handlePlayTake}
              recentTakes={speechTakes}
            />
          )}
          {page === 'design' && (
            <VoiceDesignPage
              onSaveVoice={handleSaveCustomVoice}
              onTakeCreated={handleTakeCreated}
            />
          )}
          {page === 'dub' && <DubbingPage onTakeCreated={handleTakeCreated} />}
          {page === 'transcribe' && (
            <TranscribePage onTranscriptSaved={handleTranscriptSaved} />
          )}
          {page === 'stories' && <StoriesPage onTakeCreated={handleTakeCreated} />}
          {page === 'voices' && (
            <VoiceLibraryPage
              voices={allVoices}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onDeleteCustomVoice={handleDeleteCustomVoice}
              onUseVoice={handleUseVoice}
              onTakeCreated={handleTakeCreated}
            />
          )}
          {page === 'history' && (
            <HistoryPage
              takes={takes}
              transcripts={transcripts}
              onPlayTake={handlePlayTake}
              onDeleteTake={handleDeleteTake}
              onDeleteTranscript={handleDeleteTranscript}
            />
          )}
        </main>

        {/* Persistent bottom audio playback dock */}
        <AudioDock
          take={activeTake}
          audioUrl={activeAudioUrl}
          autoPlaySignal={autoPlaySignal}
          onClose={() => {
            setActiveTake(null);
            setActiveAudioUrl(null);
          }}
        />
      </div>
    </div>
  );
}
