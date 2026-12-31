import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  Mic,
  Square,
  Upload,
} from 'lucide-react';
import { transcribeAudio } from '../lib/api';
import {
  blobToBase64,
  formatClock,
  LANGUAGES,
  makeId,
  type TranscriptRecord,
} from '../lib/voices';

interface TranscribePageProps {
  onTranscriptSaved: (record: TranscriptRecord) => void;
}

export function TranscribePage({ onTranscriptSaved }: TranscribePageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState<string>('');
  const [targetLanguage, setTargetLanguage] = useState('original');
  const [summarize, setSummarize] = useState(false);

  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [summary, setSummary] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, [audioUrl]);

  const setLoadedAudio = (blob: Blob, label: string) => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const nextUrl = URL.createObjectURL(blob);
    setAudioBlob(blob);
    setAudioUrl(nextUrl);
    setSourceName(label);
    setError(null);
  };

  const handleStartRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is not supported in this browser. Upload an audio file instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setLoadedAudio(blob, `Microphone recording (${formatClock(recordSeconds)})`);
      };

      recorderRef.current = recorder;
      setRecordSeconds(0);
      setIsRecording(true);
      recorder.start();
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Microphone access was denied. Check browser permissions or upload an audio file.');
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    setLoadedAudio(file, file.name);
  };

  const handleTranscribe = async () => {
    if (!audioBlob) {
      setError('Record or upload an audio clip first.');
      return;
    }
    setError(null);
    setIsTranscribing(true);
    try {
      const base64 = await blobToBase64(audioBlob);
      const mimeType = audioBlob.type.split(';')[0] || 'audio/webm';
      const result = await transcribeAudio({
        audioBase64: base64,
        mimeType,
        targetLanguage,
        summarize,
      });
      setTranscript(result.text);
      setTranslatedText(result.translatedText || '');
      setSummary(result.summary || '');

      const record: TranscriptRecord = {
        id: makeId('tr'),
        title: sourceName || 'Audio transcript',
        sourceName: sourceName || 'Uploaded clip',
        text: result.text,
        translatedText: result.translatedText,
        summary: result.summary,
        targetLanguage: targetLanguage === 'original' ? undefined : targetLanguage,
        createdAt: Date.now(),
      };
      onTranscriptSaved(record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transcription failed.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopy = async () => {
    const combined = [
      transcript,
      translatedText ? `\n\n--- Translation (${targetLanguage}) ---\n${translatedText}` : '',
      summary ? `\n\n--- Summary ---\n${summary}` : '',
    ].join('');
    await navigator.clipboard.writeText(combined).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    const combined = [
      transcript,
      translatedText ? `\n\nTranslation (${targetLanguage}):\n${translatedText}` : '',
      summary ? `\n\nSummary:\n${summary}` : '',
    ].join('');
    const blob = new Blob([combined], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(sourceName || 'transcript').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
          Transcribe &amp; Dictate
        </h1>
        <p className="text-sm text-[var(--studio-muted)]">
          Capture speech straight from your microphone or upload an audio file for accurate transcription, translation, and summary notes.
        </p>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Input capture panel */}
      <div className="studio-panel p-6 space-y-5">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            {isRecording ? (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop recording ({formatClock(recordSeconds)})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartRecording}
                className="studio-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap"
              >
                <Mic className="h-4 w-4" />
                <span>Record from mic</span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/mp4,video/webm"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isRecording}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--studio-border-strong)] px-4 py-2.5 text-sm font-medium text-[var(--studio-text)] transition-colors hover:bg-[var(--studio-raised)] disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>Upload audio</span>
            </button>
          </div>

          {sourceName && (
            <span className="truncate text-xs text-[var(--studio-muted)] max-w-xs">
              Selected: {sourceName}
            </span>
          )}
        </div>

        {audioUrl && (
          <audio controls src={audioUrl} className="w-full h-10" aria-label="Loaded audio preview" />
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--studio-border)] pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="transcribe-translate" className="text-xs font-medium text-[var(--studio-muted)]">
                Translate to
              </label>
              <select
                id="transcribe-translate"
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="studio-field px-2.5 py-1.5 text-xs"
              >
                <option value="original">Keep original language</option>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.label}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--studio-muted)]">
              <input
                type="checkbox"
                checked={summarize}
                onChange={(e) => setSummarize(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--studio-action)]"
              />
              <span>Include summary notes</span>
            </label>
          </div>

          <button
            type="button"
            onClick={handleTranscribe}
            disabled={!audioBlob || isTranscribing || isRecording}
            className="studio-btn-primary inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-medium whitespace-nowrap"
          >
            {isTranscribing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Transcribing…</span>
              </>
            ) : (
              <span>Transcribe audio</span>
            )}
          </button>
        </div>
      </div>

      {/* Transcript output */}
      {transcript && (
        <div className="studio-panel p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-border)] pb-3">
            <h2 className="text-sm font-semibold text-[var(--studio-text)]">Transcript</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--studio-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--studio-text)] transition-colors hover:bg-[var(--studio-raised)]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--studio-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--studio-text)] transition-colors hover:bg-[var(--studio-raised)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>

          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={8}
            aria-label="Editable transcript"
            className="studio-field w-full resize-y px-4 py-3 text-[15px] leading-relaxed"
          />

          {translatedText && (
            <div className="space-y-2 border-t border-[var(--studio-border)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--studio-muted)]">
                Translation ({targetLanguage})
              </h3>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--studio-text)]">
                {translatedText}
              </p>
            </div>
          )}

          {summary && (
            <div className="space-y-2 border-t border-[var(--studio-border)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--studio-muted)]">Summary</h3>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--studio-text)]">
                {summary}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
