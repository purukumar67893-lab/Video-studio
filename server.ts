import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const apiKey = process.env.GEMINI_API_KEY;

// Shared client for text, multimodal analysis, translation, and script generation.
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client required for Gemini TTS and audio transcription models.
const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'API key is not configured. Check the Secrets panel in Settings.',
    };
  }
  if (status === 403 || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API rejected the configured key. Please verify it in Settings > Secrets.',
    };
  }
  if (status === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached for this request. Please wait a moment and try again.',
    };
  }
  if (status === 404 || raw.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Requested speech model was not found on the upstream API: ${raw.slice(0, 180)}`,
    };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: raw.slice(0, 320) };
}

function estimateWavDurationSeconds(base64Wav: string): number {
  const byteLen = Math.floor((base64Wav.length * 3) / 4);
  if (byteLen <= 44) return 0;
  // Standard Gemini TTS unary output is 24kHz mono 16-bit PCM (48,000 bytes/sec).
  return Math.max(0.5, Number(((byteLen - 44) / 48000).toFixed(2)));
}

function hasExpressiveCues(text: string): boolean {
  return /<(breath|laugh|gasp|sigh|chuckle|pause|whisper|cough|clear_throat)>/i.test(text) || /\|[^|]+\|/.test(text);
}

const VALID_VOICES = new Set([
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
  'Aoede',
  'Leda',
  'Orus',
  'Enceladus',
  'Iapetus',
  'Umbriel',
  'Algieba',
  'Despina',
  'Erinome',
  'Algenib',
  'Rasalgethi',
  'Laomedeia',
  'Achernar',
  'Alnilam',
  'Schedar',
  'Gacrux',
  'Pulcherrima',
  'Achird',
  'Zubenelgenubi',
  'Vindemiatrix',
  'Sadachbia',
  'Sadaltager',
  'Sulafat',
]);

function normalizeVoice(voice: unknown, fallback = 'Kore'): string {
  if (typeof voice === 'string' && VALID_VOICES.has(voice)) return voice;
  return fallback;
}

const app = express();
app.use(express.json({ limit: '50mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'VoiceStudio' });
});

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const voice = normalizeVoice(body.voice, 'Kore');
    const language = typeof body.language === 'string' && body.language.trim() ? body.language.trim() : 'en-US';
    const style = typeof body.style === 'string' ? body.style.trim() : '';
    const requestedModel = typeof body.model === 'string' ? body.model : '';

    if (!text) {
      res.status(400).json({ error: 'Please enter text to synthesize.' });
      return;
    }

    const useFlagship =
      requestedModel === 'gemini-3.8-flash-tts' ||
      hasExpressiveCues(text) ||
      style.length > 60;
    const model = useFlagship ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

    const textBlock: Record<string, unknown> = {
      type: 'text',
      text,
    };
    if (style) {
      textBlock.annotations = [
        {
          type: 'speech_metadata',
          style,
        },
      ];
    }

    const interaction = await audioAi.interactions.create({
      model,
      input: [textBlock] as never,
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      } as never,
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'No audio data returned by the speech model.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      durationSeconds: estimateWavDurationSeconds(audio.data),
      modelUsed: model,
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/tts/dialogue', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const lines = Array.isArray(body.lines) ? body.lines : [];
    const speakersInput = Array.isArray(body.speakers) ? body.speakers : [];

    const cleanLines = lines
      .map((line: Record<string, unknown>) => ({
        speaker: typeof line?.speaker === 'string' && line.speaker.trim() ? line.speaker.trim() : 'Speaker 1',
        text: typeof line?.text === 'string' ? line.text.trim() : '',
        style: typeof line?.style === 'string' ? line.style.trim() : '',
      }))
      .filter((l: { text: string }) => l.text.length > 0);

    if (cleanLines.length === 0) {
      res.status(400).json({ error: 'Add at least one line of dialogue before rendering.' });
      return;
    }

    const speakerMap = new Map<string, string>();
    for (const entry of speakersInput) {
      if (entry && typeof entry.speaker === 'string' && entry.speaker.trim()) {
        speakerMap.set(entry.speaker.trim(), normalizeVoice(entry.voice, 'Kore'));
      }
    }

    const defaultVoices = ['Puck', 'Kore', 'Charon', 'Aoede', 'Fenrir', 'Zephyr'];
    let fallbackIdx = 0;
    const uniqueSpeakers: Array<{ speaker: string; voice: string }> = [];
    const seen = new Set<string>();

    for (const line of cleanLines) {
      if (!seen.has(line.speaker)) {
        seen.add(line.speaker);
        const mapped = speakerMap.get(line.speaker) || defaultVoices[fallbackIdx % defaultVoices.length];
        fallbackIdx += 1;
        uniqueSpeakers.push({ speaker: line.speaker, voice: mapped });
      }
    }

    // Single speaker fallback if only one unique speaker exists
    if (uniqueSpeakers.length === 1) {
      const onlySpeaker = uniqueSpeakers[0];
      const joinedText = cleanLines.map((l: { text: string }) => l.text).join('\n\n');
      const style = cleanLines.find((l: { style: string }) => l.style)?.style || '';
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'text',
            text: joinedText,
            ...(style
              ? {
                  annotations: [{ type: 'speech_metadata', style }],
                }
              : {}),
          },
        ] as never,
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: onlySpeaker.voice }],
        } as never,
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No audio data returned by the speech model.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        durationSeconds: estimateWavDurationSeconds(audio.data),
        modelUsed: 'gemini-3.8-flash-tts',
      });
      return;
    }

    const inputBlocks = cleanLines.map((line: { speaker: string; text: string; style: string }) => ({
      type: 'text',
      text: `${line.speaker}: ${line.text}`,
      annotations: [
        {
          type: 'speech_metadata',
          speaker: line.speaker,
          ...(line.style ? { style: line.style } : {}),
        },
      ],
    }));

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-tts',
      input: inputBlocks as never,
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: {
          speakers: uniqueSpeakers,
        },
      } as never,
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'No audio data returned by the multi-speaker speech model.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      durationSeconds: estimateWavDurationSeconds(audio.data),
      modelUsed: 'gemini-3.8-flash-tts',
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/transcribe', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
    const mimeType = typeof body.mimeType === 'string' && body.mimeType ? body.mimeType : 'audio/webm';
    const targetLanguage = typeof body.targetLanguage === 'string' ? body.targetLanguage.trim() : '';
    const summarize = Boolean(body.summarize);

    if (!audioBase64) {
      res.status(400).json({ error: 'No audio data received for transcription.' });
      return;
    }

    const transcription = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: 'Transcribe this audio accurately with proper punctuation and natural paragraph breaks. Label different speakers only if clearly distinguishable.',
        },
      ] as never,
      store: false,
    });

    const text = transcription.output_text?.trim() || '';
    if (!text) {
      res.status(502).json({ error: 'The transcription model returned an empty transcript. Ensure the clip contains clear speech.' });
      return;
    }

    let translatedText: string | undefined;
    let summary: string | undefined;

    if (targetLanguage && targetLanguage.toLowerCase() !== 'original') {
      const tr = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Translate the following transcript naturally into ${targetLanguage}. Return only the translated text.\n\n${text}`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      translatedText = tr.output_text?.trim();
    }

    if (summarize) {
      const sum = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Summarize the following transcript in 2 to 4 concise bullet points.\n\n${text}`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      summary = sum.output_text?.trim();
    }

    res.json({
      text,
      translatedText,
      summary,
      modelUsed: 'gemini-3.5-transcribe',
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/voice-design/suggest', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Describe the voice you want to design.' });
      return;
    }

    const allowedVoices = Array.from(VALID_VOICES).join(', ');
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a voice casting director for an audio production studio. Turn a short creative voice description into a structured studio voice profile. Choose baseVoice strictly from the provided list.',
      input: `Voice idea: "${prompt}"\nAllowed baseVoice values: ${allowedVoices}`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Short 2-word memorable persona name.' },
            genderPresentation: { type: 'string', description: 'e.g., Warm Alto, Deep Baritone, Neutral Tenor' },
            ageRange: { type: 'string', description: 'e.g., 30s, 50s, Young Adult' },
            accent: { type: 'string', description: 'e.g., General American, Soft British, Neutral International' },
            tone: { type: 'string', description: 'Concise 2-4 word vocal tone' },
            pacing: { type: 'string', description: 'e.g., Measured and unhurried, Crisp and energetic' },
            baseVoice: { type: 'string', description: 'One exact voice name from the allowed list' },
            stylePrompt: { type: 'string', description: 'Detailed TTS speech style direction (1-2 sentences)' },
            sampleLine: { type: 'string', description: 'A natural 1-2 sentence audition line fitting this persona' },
          },
          required: ['name', 'genderPresentation', 'ageRange', 'accent', 'tone', 'pacing', 'baseVoice', 'stylePrompt', 'sampleLine'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    parsed.baseVoice = normalizeVoice(parsed.baseVoice, 'Kore');
    res.json(parsed);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/voice-reference/analyze', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
    const mimeType = typeof body.mimeType === 'string' && body.mimeType ? body.mimeType : 'audio/wav';
    if (!audioBase64) {
      res.status(400).json({ error: 'Upload or record a reference audio clip first.' });
      return;
    }

    const allowedVoices = Array.from(VALID_VOICES).join(', ');
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: `Analyze this speaker's voice characteristics (pitch register, warmth, pacing, energy, accent/diction, emotional timbre) and map them to the closest studio base voice from: ${allowedVoices}. Do not attempt to identify a real person.`,
        },
      ] as never,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            suggestedName: { type: 'string', description: 'Short descriptive label for this voice profile' },
            baseVoice: { type: 'string', description: 'Exact voice name from the allowed list' },
            stylePrompt: { type: 'string', description: 'Detailed speaking style direction capturing cadence, timbre, and tone' },
            tone: { type: 'string', description: 'Concise tone summary' },
            pacing: { type: 'string', description: 'Observed speaking speed and rhythm' },
            accent: { type: 'string', description: 'Observed accent or diction character' },
            notes: { type: 'string', description: 'Brief 1-sentence acoustic quality note' },
          },
          required: ['suggestedName', 'baseVoice', 'stylePrompt', 'tone', 'pacing', 'accent', 'notes'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    parsed.baseVoice = normalizeVoice(parsed.baseVoice, 'Zephyr');
    res.json(parsed);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/dub/translate', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const segments = Array.isArray(body.segments) ? body.segments : [];
    const sourceLanguage = typeof body.sourceLanguage === 'string' ? body.sourceLanguage : 'English';
    const targetLanguage = typeof body.targetLanguage === 'string' ? body.targetLanguage : 'Spanish';
    const tone = typeof body.tone === 'string' ? body.tone.trim() : 'Natural, cinematic dubbing';

    if (segments.length === 0) {
      res.status(400).json({ error: 'Add at least one script segment to translate.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a professional dubbing script adapter. Translate each segment faithfully while matching natural spoken length and cadence for lip-sync dubbing.',
      input: JSON.stringify({
        sourceLanguage,
        targetLanguage,
        tone,
        segments: segments.map((s: Record<string, unknown>) => ({
          id: String(s.id ?? ''),
          speaker: String(s.speaker ?? 'Narrator'),
          text: String(s.text ?? ''),
          targetSeconds: typeof s.targetSeconds === 'number' ? s.targetSeconds : undefined,
        })),
      }),
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            segments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  translatedText: { type: 'string' },
                  timingNote: { type: 'string', description: 'Short pacing/length note, e.g. Matches 4.5s window' },
                  styleHint: { type: 'string', description: 'Brief vocal delivery direction for TTS' },
                },
                required: ['id', 'translatedText', 'timingNote', 'styleHint'],
              },
            },
          },
          required: ['segments'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"segments":[]}');
    res.json(parsed);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/script/generate', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const format = typeof body.format === 'string' ? body.format : 'podcast';
    const speakers = Array.isArray(body.speakers) && body.speakers.length > 0
      ? body.speakers.map((s: unknown) => String(s).trim()).filter(Boolean)
      : ['Alex', 'Maya'];

    if (!topic) {
      res.status(400).json({ error: 'Enter a topic or premise to draft a script.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You write crisp, natural audio scripts tailored for voice synthesis. Keep lines punchy and conversational (6-10 lines total). For multi-speaker formats, sprinkle occasional realistic cues like <breath>, <laugh>, |yeah|, or |mhm| sparingly where natural.',
      input: `Format: ${format}\nSpeakers: ${speakers.join(', ')}\nTopic: ${topic}`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            lines: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: { type: 'string' },
                  text: { type: 'string' },
                  style: { type: 'string', description: 'Short delivery direction for this line' },
                },
                required: ['speaker', 'text', 'style'],
              },
            },
          },
          required: ['title', 'lines'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"title":"Untitled","lines":[]}');
    res.json(parsed);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

const distDir = path.resolve(__dirname, 'dist');
const isProd =
  process.env.NODE_ENV === 'production' ||
  (process.env.npm_lifecycle_event === 'start' && fs.existsSync(distDir));

async function startServer() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`VoiceStudio listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VoiceStudio server:', err);
  process.exit(1);
});
