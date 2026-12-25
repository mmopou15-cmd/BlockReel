import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(['Puck', 'Kore', 'Fenrir', 'Zephyr', 'Charon']);
const MAX_CACHE_ENTRIES = 40;

// In-memory LRU-like cache so duplicate voiceover lines never burn API quota
const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();

function cacheGet(key: string) {
  const hit = ttsCache.get(key);
  if (!hit) return null;
  ttsCache.delete(key);
  ttsCache.set(key, hit);
  return hit;
}

function cacheSet(key: string, value: { audioBase64: string; mimeType: string }) {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = ttsCache.keys().next().value;
    if (oldest) ttsCache.delete(oldest);
  }
  ttsCache.set(key, value);
}

function makeCacheKey(text: string, voice: string, style: string): string {
  return crypto.createHash('sha256').update(`${voice}||${style}||${text}`).digest('hex');
}

// Dedicated v1beta client for Gemini 3.8 TTS models
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function formatTtsError(err: unknown): { status: number; message: string; isRateLimit: boolean } {
  const raw = err instanceof Error ? err.message : String(err || 'Failed to generate voiceover.');
  const lower = raw.toLowerCase();
  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    const retryMatch = raw.match(/retry in\s+([0-9hms.\s]+)/i);
    const waitHint = retryMatch ? ` Please retry in ${retryMatch[1].trim()}` : ' Please wait briefly';
    const isDaily = lower.includes('per day') || lower.includes('rpd');
    const detail = isDaily
      ? 'Daily Free Tier TTS limit reached (10 requests/day).'
      : 'Free Tier TTS rate limit reached (3 requests/minute).';
    return {
      status: 429,
      isRateLimit: true,
      message: `${detail}${waitHint} or select a billing-enabled API key in Settings > Secrets.`,
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      isRateLimit: false,
      message: 'API key rejected or missing permission. Please check your key in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    isRateLimit: false,
    message: raw,
  };
}

async function synthesizeTts(
  text: string,
  voice: string,
  style: string
): Promise<{ audioBase64: string; mimeType: string; cached: boolean }> {
  const key = makeCacheKey(text, voice, style);
  const cached = cacheGet(key);
  if (cached) {
    return { ...cached, cached: true };
  }

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: 'en-US',
          voice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('No audio was returned by the speech generator.');
  }

  const result = {
    audioBase64: audio.data,
    mimeType: audio.mime_type || 'audio/wav',
  };
  cacheSet(key, result);
  return { ...result, cached: false };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Single-clip TTS endpoint (cached)
  app.post('/api/voiceover', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'Voiceover service is not configured yet. Please check Settings > Secrets.',
        });
        return;
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const rawVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Puck';
      const rawStyle =
        typeof req.body?.style === 'string'
          ? req.body.style.trim().slice(0, 140)
          : 'Energetic, expressive short-form storyteller';

      if (!rawText) {
        res.status(400).json({ error: 'Text is required to generate voiceover.' });
        return;
      }
      if (rawText.length > 600) {
        res.status(400).json({ error: 'Voiceover text must be 600 characters or fewer.' });
        return;
      }

      const voice = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'Puck';
      const result = await synthesizeTts(rawText, voice, rawStyle);
      res.json(result);
    } catch (err) {
      const formatted = formatTtsError(err);
      console.error('[voiceover error]', formatted.message);
      res.status(formatted.status).json({
        error: formatted.message,
        rateLimited: formatted.isRateLimit,
      });
    }
  });

  // Batched full-timeline TTS endpoint: voices ALL clips in ONE single Gemini API call!
  app.post('/api/voiceover/batch', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'Voiceover service is not configured yet. Please check Settings > Secrets.',
        });
        return;
      }

      const rawLines = Array.isArray(req.body?.lines) ? req.body.lines : [];
      const lines = rawLines
        .filter((x: unknown): x is string => typeof x === 'string')
        .map((x: string) => x.trim().slice(0, 220))
        .filter((x: string) => x.length > 0);

      if (lines.length === 0) {
        res.status(400).json({ error: 'At least one clip line is required.' });
        return;
      }
      if (lines.length > 20) {
        res.status(400).json({ error: 'Batch voiceover supports up to 20 clips per request.' });
        return;
      }

      const combinedText = lines.join('\n\n\n');
      if (combinedText.length > 2200) {
        res.status(400).json({ error: 'Combined script is too long (max 2,200 characters).' });
        return;
      }

      const rawVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Puck';
      const voice = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'Puck';
      const baseStyle =
        typeof req.body?.style === 'string'
          ? req.body.style.trim().slice(0, 110)
          : 'Energetic, playful short-form storyteller';
      const batchStyle = `${baseStyle}. Pause clearly for one full second of silence between each separate paragraph line.`;

      const result = await synthesizeTts(combinedText, voice, batchStyle);
      res.json({
        ...result,
        lineCount: lines.length,
      });
    } catch (err) {
      const formatted = formatTtsError(err);
      console.error('[voiceover error]', formatted.message);
      res.status(formatted.status).json({
        error: formatted.message,
        rateLimited: formatted.isRateLimit,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BlockReel server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
