import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'creative-teacher-kuwait' });
});

app.get('/api/ministry-proposal.pdf', (req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'public', 'creative-teacher-ministry-proposal.pdf'),
    path.resolve(process.cwd(), 'dist', 'creative-teacher-ministry-proposal.pdf'),
  ];
  const pdfPath = candidates.find((p) => fs.existsSync(p));
  if (!pdfPath) {
    res.status(404).json({ error: 'ملف العرض التقديمي غير متوفر حاليًا.' });
    return;
  }

  const isDownload = req.query.download === '1';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="Creative-Teacher-MOE-Kuwait.pdf"; filename*=UTF-8''%D8%A7%D9%84%D9%85%D8%B9%D9%84%D9%85-%D8%A7%D9%84%D9%85%D8%A8%D8%AF%D8%B9-%D9%85%D9%84%D9%81-%D8%A7%D9%84%D9%88%D8%B2%D8%A7%D8%B1%D8%A9.pdf`
  );
  res.sendFile(pdfPath);
});

app.post('/api/gemini/suggest-resource', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'خدمة المساعد الذكي غير مفعلة حاليًا (مفتاح GEMINI_API_KEY غير متوفر).',
      });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول لاستخدام المساعد الذكي.' });
      return;
    }

    const body = req.body as {
      stageName?: string;
      gradeNumber?: number;
      subjectName?: string;
      unitTitle?: string;
      lessonTitle?: string;
      teacherIdea?: string;
      selectedTools?: string[];
    };

    const lessonTitle = (body.lessonTitle ?? '').trim();
    const subjectName = (body.subjectName ?? '').trim();
    const teacherIdea = (body.teacherIdea ?? '').trim();

    if (!lessonTitle && !teacherIdea) {
      res.status(400).json({
        error: 'يرجى اختيار الدرس أو كتابة فكرة أولية ليتمكن المساعد من الاقتراح.',
      });
      return;
    }

    const prompt = [
      'أنت خبير تربوي ومصمم تعليمي في مناهج دولة الكويت.',
      'اقترح بيانات لمورد تعليمي رقمي يشاركه المعلم في منصة «المعلم المبدع» باللغة العربية الفصحى التربوية الواضحة.',
      'ملاحظة مهمة: لا تبتكر معلومات منهجية رسمية غير مذكورة؛ التزم بعنوان الدرس والفكرة المقدمة.',
      `المرحلة: ${body.stageName || 'غير محددة'}`,
      `الصف: ${body.gradeNumber ? `الصف ${body.gradeNumber}` : 'غير محدد'}`,
      `المادة: ${subjectName || 'غير محددة'}`,
      `الوحدة: ${body.unitTitle || 'غير محددة'}`,
      `الدرس: ${lessonTitle || 'غير محدد'}`,
      `الأدوات المستخدمة: ${(body.selectedTools || []).join('، ') || 'غير محددة'}`,
      `فكرة المعلم وملاحظاته: ${teacherIdea || 'مورد تعليمي تفاعلي داعم للدرس'}`,
      'أرجع النتيجة بصيغة JSON مطابقة للمخطط المطلوب فقط.',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'أنت مساعد تربوي اختياري يساعد المعلم في صياغة عنوان ووصف وكلمات مفتاحية ونوع نشاط مناسب لمشاركته التعليمية. اكتب بعربية تربوية سليمة وموجزة.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestedTitle: {
              type: Type.STRING,
              description: 'عنوان جذاب وواضح للمورد التعليمي لا يتجاوز ٩٠ حرفًا',
            },
            suggestedDescription: {
              type: Type.STRING,
              description: 'وصف تربوي مختصر يوضح الهدف وطريقة التوظيف في الحصة (٤٠-٩٠ كلمة)',
            },
            suggestedKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '٤ إلى ٦ كلمات مفتاحية تربوية عربية',
            },
            suggestedResourceType: {
              type: Type.STRING,
              enum: [
                'presentation',
                'image',
                'video',
                'interactive_game',
                'worksheet',
                'quiz',
                'activity',
                'other',
              ],
              description: 'أقرب نوع مورد مناسب للفكرة',
            },
          },
          required: [
            'suggestedTitle',
            'suggestedDescription',
            'suggestedKeywords',
            'suggestedResourceType',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = JSON.parse(rawText || '{}');
    res.json({ suggestion: parsed });
  } catch (error) {
    const errObj = error as {
      status?: number;
      code?: number | string;
      message?: string;
      error?: { code?: number; status?: string; message?: string };
    };
    const msg = errObj?.message || String(error);
    let status =
      typeof errObj?.status === 'number'
        ? errObj.status
        : typeof errObj?.error?.code === 'number'
        ? errObj.error.code
        : 500;
    if (status === 500 && msg.includes('"code":')) {
      const m = msg.match(/"code"\s*:\s*(\d{3})/);
      if (m) status = Number(m[1]);
    }
    console.error('Gemini suggestion error:', status, errObj?.code || '', msg.slice(0, 240));
    if (status === 400 || status === 401 || status === 403) {
      res.status(status).json({
        error:
          'تعذر التحقق من مفتاح Gemini API أو صلاحياته في إعدادات الخادم (Settings > Secrets). يمكنك كتابة البيانات يدويًا.',
        upstreamStatus: status,
      });
      return;
    }
    if (status === 404) {
      res.status(404).json({
        error: 'النموذج المطلوب في خدمة Gemini غير متاح حاليًا. يمكنك كتابة البيانات يدويًا.',
        upstreamStatus: 404,
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'تم تجاوز حصة طلبات Gemini حاليًا. حاول مجددًا بعد قليل أو اكتب البيانات يدويًا.',
        upstreamStatus: 429,
      });
      return;
    }
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: 'تعذر الحصول على اقتراح من Gemini حاليًا. يمكنك كتابة البيانات يدويًا.',
      upstreamStatus: status,
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const publicDir = path.resolve(process.cwd(), 'public');
    if (fs.existsSync(publicDir)) {
      app.use(express.static(publicDir));
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Creative Teacher server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
