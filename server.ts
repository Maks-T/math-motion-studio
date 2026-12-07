import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { validateManifest } from './src/engine/compiler';
import { PRESET_01_MINUS_BRACKET, PRESET_02_MINUS_START } from './src/engine/presets';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const DIRECTOR_SYSTEM_INSTRUCTION = `Ты — ИИ-режиссёр коротких вертикальных (9:16) обучающих видеороликов по алгебре для студии MathMotion Studio.

ВИЗУАЛЬНЫЙ ЯЗЫК (STYLEBOOK):
- Тёмный радиальный фон, в правом верхнем углу 3 наклонные полоски (лаймовые #D4F32A на обычных шагах, кораллово-красные #F06464 на шаге "ЧАСТАЯ ОШИБКА").
- Двухстрочный наклонный заголовок заглавными буквами: строка 1 белая (headlineWhite), строка 2 акцентная (headlineAccent).
- Цвета карточек (L1 слотов):
  - "orange": свободные числа и константы (например, "5", "+ 2", "7", "− 2", "+ 18").
  - "purple": слагаемые с переменными (например, "+ 3x", "− 3x", "2a", "− 10a³").
  - "coral": ошибочная карточка, которую перечёркиваем (crossedOut: true, errorLabel: "ошибка").
  - "lime": акцентный множитель или знак перед скобкой.

МАКРОСЫ УРОВНЯ L2 (action):
- "intro": вступительный показ выражения.
- "highlight_sign": подчеркнуть знак/множитель перед скобкой (target: "minus_bracket" или "factor", annotationText: "вот он").
- "show_wrong_branch": показать частую ошибку (accentMode: "coral", wrongExpression: "5 - 3x - 2", crossAt: "last_minus").
- "highlight_terms": подчеркнуть слагаемые внутри скобки.
- "reveal_hidden_plus": показать скрытый плюс внутри скобки (topExpressionOverride: "5 - (+3x - 2)", annotationText: "скрытый +").
- "reveal_hidden_factor": раскрыть скрытый множитель -1· или 1 (topExpressionOverride: "-1·(3x - 2)").
- "show_distribution_arcs": дуги умножения от множителя ко всем слагаемым внутри скобки.
- "drop_term": спустить карточку вниз или обновить набор карточек.
- "apply_distributive_minus": провести лаймовую дугу от минуса перед скобкой к карточке, меняя её знак.
- "apply_distributive_multiply": провести дугу умножения от множителя к слагаемому (subEquation: "(+3x) × (−1)").
- "show_error_card": показать ошибочную красную перечёркнутую карточку (crossedOut: true, errorLabel: "ошибка").
- "group_terms": плавно переставить подобные слагаемые рядом по параболическим дугам (ОБЯЗАТЕЛЬНО сохраняй одинаковые id у перемещаемых карточек!).
- "collect_constants": объединить соседние подобные карточки в одну (новый id у итоговой карточки).
- "swap_terms": поменять местами две карточки по параболе (сохраняй их id!).
- "show_final_answer": показать итоговый ответ (subEquation: "=").

СТРОГИЕ ПРАВИЛА:
1. Возвращай ТОЛЬКО валидный JSON по заданной схеме.
2. Чтобы карточки плавно двигались и меняли знак между шагами, СОХРАНЯЙ одинаковый id карточки на соседних шагах (например, c5, c3x, c2). При объединении двух карточек (collect_constants) задай итоговой карточке новый id (например, c7).
3. Каждый шаг обязан иметь строго возрастающие startTime < endTime, покрывающие всю длительность ролика без разрывов.
4. Используй только реально существующие в выражении слагаемые и корректную математику.
5. Пиши короткие, чёткие подписи (caption и captionAccent) по 3–6 слов на строку, как в эталонных роликах.

ЭТАЛОННЫЙ ПРИМЕР 1 (5 - (3x - 2)):
${JSON.stringify({
  title: PRESET_01_MINUS_BRACKET.title,
  baseExpression: PRESET_01_MINUS_BRACKET.baseExpression,
  steps: PRESET_01_MINUS_BRACKET.steps.slice(0, 6),
})}

ЭТАЛОННЫЙ ПРИМЕР 2 (-(3x - 2)):
${JSON.stringify({
  title: PRESET_02_MINUS_START.title,
  baseExpression: PRESET_02_MINUS_START.baseExpression,
  steps: PRESET_02_MINUS_START.steps.slice(0, 5),
})}`;

const DIRECTOR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Короткий заголовок ролика заглавными буквами' },
    category: { type: Type.STRING, description: 'Категория, например АЛГЕБРА' },
    baseExpression: { type: Type.STRING, description: 'Исходное математическое выражение' },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          startTime: { type: Type.NUMBER },
          endTime: { type: Type.NUMBER },
          triggerWord: { type: Type.STRING },
          headlineWhite: { type: Type.STRING },
          headlineAccent: { type: Type.STRING },
          accentMode: { type: Type.STRING, enum: ['lime', 'coral'] },
          action: {
            type: Type.STRING,
            enum: [
              'intro',
              'highlight_sign',
              'show_wrong_branch',
              'highlight_terms',
              'reveal_hidden_plus',
              'reveal_hidden_factor',
              'show_distribution_arcs',
              'drop_term',
              'apply_distributive_minus',
              'apply_distributive_multiply',
              'show_error_card',
              'group_terms',
              'collect_constants',
              'swap_terms',
              'show_final_answer',
            ],
          },
          target: { type: Type.STRING },
          terms: { type: Type.ARRAY, items: { type: Type.STRING } },
          wrongExpression: { type: Type.STRING },
          crossAt: { type: Type.STRING },
          topExpressionOverride: { type: Type.STRING },
          annotationText: { type: Type.STRING },
          subEquation: { type: Type.STRING },
          belowCardsFormula: { type: Type.STRING },
          transitionStyle: { type: Type.STRING, enum: ['morph', 'fade', 'slide', 'pop'] },
          caption: { type: Type.STRING },
          captionAccent: { type: Type.STRING },
          captionAccentColored: { type: Type.BOOLEAN },
          cards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING },
                color: { type: Type.STRING, enum: ['orange', 'purple', 'lime', 'coral', 'white'] },
                crossedOut: { type: Type.BOOLEAN },
                errorLabel: { type: Type.STRING },
              },
              required: ['id', 'text', 'color'],
            },
          },
        },
        required: [
          'id',
          'startTime',
          'endTime',
          'triggerWord',
          'headlineWhite',
          'headlineAccent',
          'accentMode',
          'action',
          'transitionStyle',
          'caption',
        ],
      },
    },
  },
  required: ['title', 'category', 'baseExpression', 'steps'],
};

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '35mb' }));

  // Health & info endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // List attached reference scripts from public/assets/aistudio
  app.get('/api/scripts', (_req, res) => {
    try {
      const assetsDir = path.resolve(__dirname, 'public/assets/aistudio');
      if (!fs.existsSync(assetsDir)) {
        res.json({ files: [] });
        return;
      }
      const files = fs
        .readdirSync(assetsDir)
        .filter((f) => f.endsWith('.txt'))
        .sort()
        .map((name) => ({
          name,
          content: fs.readFileSync(path.join(assetsDir, name), 'utf-8'),
        }));
      res.json({ files });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to list scripts' });
    }
  });

  // Stage 3: LLM Director (L3 Scenario Manifest generator)
  app.post('/api/director/generate', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY не настроен на сервере. Добавьте ключ в Settings > Secrets, чтобы запускать ИИ-Режиссёра.',
        });
        return;
      }

      const { baseExpression, script, targetDurationSec, titleHint } = req.body as {
        baseExpression?: string;
        script?: string;
        targetDurationSec?: number;
        titleHint?: string;
      };

      if (!baseExpression?.trim() || !script?.trim()) {
        res.status(400).json({
          error: 'Укажите математическое выражение (baseExpression) и текст сценария (script).',
        });
        return;
      }

      const duration = Math.max(10, Math.min(90, Number(targetDurationSec) || 32));
      const userPrompt = `Составь полный режиссёрский JSON-манифест (уровень L3) для ролика 9:16 длительностью примерно ${duration} секунд.
Заголовок-ориентир: ${titleHint || 'подбери краткий выразительный заголовок'}
Исходное выражение: ${baseExpression.trim()}
Текст озвучки (сценарий):
"""
${script.trim()}
"""

Разбей сценарий на 6–12 логичных шагов с точными карточками (cards), макросами (action) и таймкодами от 0 до ${duration} секунд.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: DIRECTOR_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: DIRECTOR_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Модель вернула пустой ответ.' });
        return;
      }

      const parsedJson = JSON.parse(rawText);
      const manifestCandidate = {
        ...parsedJson,
        id: `ai-${Date.now()}`,
        script: script.trim(),
      };

      const { manifest, issues } = validateManifest(manifestCandidate);
      if (!manifest) {
        res.status(422).json({
          error: 'Сгенерированный JSON не прошёл валидацию Zod.',
          validationIssues: issues,
          raw: parsedJson,
        });
        return;
      }

      res.json({ manifest, validationIssues: issues });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось сгенерировать сценарий';
      console.error('[director/generate]', err);
      res.status(500).json({ error: msg });
    }
  });

  // Stage 1: AI Audio Transcription + Forced Alignment via Gemini
  app.post('/api/audio/align', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY не настроен. Для локального выравнивания используйте кнопку VAD по осциллограмме.',
        });
        return;
      }

      const { audioBase64, mimeType, durationSec, steps } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        durationSec?: number;
        steps?: Array<{ id: string; triggerWord: string; caption: string }>;
      };

      if (!audioBase64 || !steps || steps.length === 0) {
        res.status(400).json({ error: 'Нужно передать аудиодорожку и список шагов сценария.' });
        return;
      }

      // 1. Transcribe uploaded voiceover with gemini-3.5-transcribe
      const transcribeResp = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'audio/wav',
                data: audioBase64,
              },
            },
            {
              text: 'Транскрибируй эту русскую озвучку математического урока максимально точно, сохраняя порядок фраз.',
            },
          ],
        },
      });

      const transcript = (transcribeResp.text ?? '').trim();

      // 2. Align steps to transcript + duration using gemini-4-hydrogen
      const totalDur = Math.max(5, Number(durationSec) || 30);
      const alignResp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Длительность аудио: ${totalDur.toFixed(2)} секунд.
Транскрибация голоса:
"""
${transcript}
"""

Распредели таймкоды (startTime, endTime) от 0 до ${totalDur.toFixed(2)} для этих шагов сценария строго по смысловым фразам из транскрибации:
${JSON.stringify(steps)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              timings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    startTime: { type: Type.NUMBER },
                    endTime: { type: Type.NUMBER },
                  },
                  required: ['id', 'startTime', 'endTime'],
                },
              },
            },
            required: ['timings'],
          },
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const aligned = JSON.parse((alignResp.text ?? '{}').trim());
      res.json({ transcript, timings: aligned.timings ?? [] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка ИИ-выравнивания аудио';
      console.error('[audio/align]', err);
      res.status(500).json({ error: msg });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MathMotion Studio running on http://localhost:${PORT}`);
  });
}

createApp();
