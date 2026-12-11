import 'dotenv/config';
import './src/subjects/register';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { validateManifest } from './src/core/compiler';
import { SUBJECT_THEMES, SubjectId } from './src/core/dsl';
import {
  CHEM_04_MR_AL2SO43,
  CHEM_06_VALENCE_CROSS,
  PRESET_01_MINUS_BRACKET,
  PRESET_02_MINUS_START,
} from './src/catalog';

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

const CHEMISTRY_DIRECTOR_INSTRUCTION = `Ты — ИИ-режиссёр коротких вертикальных (9:16) обучающих видеороликов по ХИМИИ.

ВИЗУАЛЬНЫЙ ЯЗЫК (CHEMISTRY STYLEBOOK):
- Глубокий тёмно-бирюзовый лабораторный фон (#0F2630 → #060F14), в правом верхнем углу 3 наклонные полоски (мятно-бирюзовые #2EE6B8 на обычных шагах, кораллово-красные #FF5D6C на шаге "ЧАСТАЯ ОШИБКА").
- Двухстрочный наклонный заголовок заглавными буквами: строка 1 белая (headlineWhite), строка 2 акцентная (headlineAccent).
- Запись валентности над элементами в baseExpression / topExpressionOverride: используй квадратные скобки сразу после символа элемента, например "P[V] O[II]", "S[x]O[II]₃", "C[IV] O[II]".
- Запись индексов: используй нижние индексы (H₂SO₄, Al₂(SO₄)₃, P₂O₅, CO₂).
- Цвета карточек (L1 слотов):
  - "orange": атомные массы Ar, числа, подсчёты и индексы (например, "2·27", "+ 96", "II · 3").
  - "purple": химические элементы, группы и формулы (например, "2 Al", "3 S", "C₁O₂").
  - "lime": ключевой акцент, множитель за скобкой, итоговый ответ ("342", "98", "P₂O₅", "CO₂", "17 атомов").
  - "coral": ошибочная карточка, которую перечёркиваем (crossedOut: true, errorLabel: "не сократили!").

МАКРОСЫ УРОВНЯ L2 ДЛЯ ХИМИИ (action):
- "intro": вступительный показ формулы.
- "show_valence": показать и подчеркнуть валентности над элементами (используй P[V] O[II] или S[x]O[II]₃ в topExpressionOverride).
- "cross_valence": анимированные стрелки крест-накрест от валентностей к индексам соседних элементов.
- "expand_brackets": дуги от внешнего индекса за скобкой (например 3 в Al₂(SO₄)₃) ко всем элементам внутри скобки (target: "bracket_subscript").
- "substitute_mass": подсветить элементы и вывести плашки атомных масс Ar / числа атомов.
- "simplify_indices": сокращение индексов (например C₂O₄ → CO₂).
- "highlight_sign": подчеркнуть коэффициент спереди формулы (target: "coefficient").
- "show_wrong_branch": показать частую ошибку (accentMode: "coral", wrongExpression, crossAt).
- "show_error_card": перечёркнутая коралловая карточка ошибки.
- "drop_term": обновить или вывести плашки расчёта.
- "collect_constants": сложить плашки масс/атомов и схлопнуть в итоговое число (новый id у итоговой карточки).
- "show_final_answer": показать итоговый ответ (subEquation: "=").

СТРОГИЕ ПРАВИЛА:
1. Возвращай ТОЛЬКО валидный JSON по схеме. category всегда "ХИМИЯ".
2. Сохраняй одинаковые id у карточек между шагами для плавных переходов, а при collect_constants давай итоговой карточке новый id.
3. startTime < endTime строго возрастают без разрывов.
4. Проверяй химическую точность: атомные массы Ar (H=1, C=12, N=14, O=16, Na=23, Mg=24, Al=27, P=31, S=32, Cl=35.5, K=39, Ca=40, Fe=56, Cu=64), валентности (H=I, O=II) и формулы.

ЭТАЛОННЫЙ ПРИМЕР ХИМИИ 1 (Mr(Al₂(SO₄)₃)):
${JSON.stringify({
  title: CHEM_04_MR_AL2SO43.title,
  category: 'ХИМИЯ',
  baseExpression: CHEM_04_MR_AL2SO43.baseExpression,
  steps: CHEM_04_MR_AL2SO43.steps.slice(0, 5),
})}

ЭТАЛОННЫЙ ПРИМЕР ХИМИИ 2 (Крест-накрест и ловушка CO₂):
${JSON.stringify({
  title: CHEM_06_VALENCE_CROSS.title,
  category: 'ХИМИЯ',
  baseExpression: CHEM_06_VALENCE_CROSS.baseExpression,
  steps: CHEM_06_VALENCE_CROSS.steps.slice(0, 5),
})}`;

const ALGEBRA_DIRECTOR_INSTRUCTION = `Ты — ИИ-режиссёр коротких вертикальных (9:16) обучающих видеороликов по алгебре для студии MathMotion Studio.

ВИЗУАЛЬНЫЙ ЯЗЫК (STYLEBOOK):
- Тёмный радиальный фон, в правом верхнем углу 3 наклонные полоски (лаймовые #D4F32A на обычных шагах, кораллово-красные #F06464 на шаге "ЧАСТАЯ ОШИБКА").
- Двухстрочный наклонный заголовок заглавными буквами: строка 1 белая (headlineWhite), строка 2 акцентная (headlineAccent).
- Цвета карточек (L1 слотов):
  - "orange": свободные числа и константы (например, "5", "+ 2", "7", "− 2", "+ 18").
  - "purple": слагаемые с переменными (например, "+ 3x", "− 3x", "2a", "− 10a³").
  - "coral": ошибочная карточка, которую перечёркиваем (crossedOut: true, errorLabel: "ошибка").
  - "lime": акцентный множитель или знак перед скобкой.

МАКРОСЫ УРОВНЯ L2 (action):
- "intro", "highlight_sign", "show_wrong_branch", "highlight_terms", "reveal_hidden_plus", "reveal_hidden_factor", "show_distribution_arcs", "drop_term", "apply_distributive_minus", "apply_distributive_multiply", "show_error_card", "group_terms", "collect_constants", "swap_terms", "show_final_answer".

СТРОГИЕ ПРАВИЛА:
1. Возвращай ТОЛЬКО валидный JSON по заданной схеме.
2. Чтобы карточки плавно двигались и меняли знак между шагами, СОХРАНЯЙ одинаковый id карточки на соседних шагах. При collect_constants задай итоговой карточке новый id.
3. Каждый шаг обязан иметь строго возрастающие startTime < endTime, покрывающие всю длительность ролика без разрывов.
4. Используй только реально существующие в выражении слагаемые и корректную математику.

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
    category: { type: Type.STRING, description: 'Категория: ХИМИЯ, АЛГЕБРА или ФИЗИКА' },
    baseExpression: { type: Type.STRING, description: 'Исходная формула или выражение' },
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
              'show_valence',
              'cross_valence',
              'expand_brackets',
              'substitute_mass',
              'simplify_indices',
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
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '35mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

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

  // Stage 3: Subject-aware LLM Director (L3 Scenario Manifest generator)
  app.post('/api/director/generate', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY не настроен на сервере. Добавьте ключ в Settings > Secrets, чтобы запускать ИИ-Режиссёра.',
        });
        return;
      }

      const { baseExpression, script, targetDurationSec, titleHint, subject } = req.body as {
        baseExpression?: string;
        script?: string;
        targetDurationSec?: number;
        titleHint?: string;
        subject?: SubjectId;
      };

      if (!baseExpression?.trim() || !script?.trim()) {
        res.status(400).json({
          error: 'Укажите исходную формулу (baseExpression) и текст сценария (script).',
        });
        return;
      }

      const resolvedSubject: SubjectId =
        subject && subject in SUBJECT_THEMES ? subject : 'chemistry';
      const theme = SUBJECT_THEMES[resolvedSubject];
      const duration = Math.max(10, Math.min(90, Number(targetDurationSec) || 28));

      const userPrompt = `Составь полный режиссёрский JSON-манифест (уровень L3) для ролика 9:16 по предмету ${theme.categoryLabel} длительностью примерно ${duration} секунд.
Заголовок-ориентир: ${titleHint || 'подбери краткий выразительный заголовок'}
Исходная формула / выражение: ${baseExpression.trim()}
Текст озвучки (сценарий):
"""
${script.trim()}
"""

Разбей сценарий на 6–10 логичных шагов с точными карточками (cards), макросами (action) и таймкодами от 0 до ${duration} секунд.`;

      const systemInstruction =
        resolvedSubject === 'chemistry'
          ? CHEMISTRY_DIRECTOR_INSTRUCTION
          : ALGEBRA_DIRECTOR_INSTRUCTION;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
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
        id: `ai-${resolvedSubject}-${Date.now()}`,
        subject: resolvedSubject,
        category: parsedJson.category || theme.categoryLabel,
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
              text: 'Транскрибируй эту русскую озвучку учебного урока (химия / математика) максимально точно, сохраняя порядок фраз.',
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
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: { server: httpServer },
        allowedHosts: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`MathMotion Studio running on http://localhost:${PORT}`);
  });
}

createApp();
