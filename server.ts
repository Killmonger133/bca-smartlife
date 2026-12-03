import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function hasConfiguredGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function getGeminiClient(): GoogleGenAI | null {
  if (!hasConfiguredGeminiKey()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ChatContextPayload {
  userName?: string;
  monthlyEarning?: number;
  monthlySpending?: number;
  rewardPoints?: number;
  goalsSummary?: Array<{ title: string; current: number; target: number }>;
  offersSummary?: Array<{ title: string; merchant: string; category: string; discountLabel: string; promoPrice: number }>;
}

function buildDemoAssistantReply(message: string, context?: ChatContextPayload): string {
  const lower = message.toLowerCase();
  const earning = context?.monthlyEarning ?? 6666000;
  const spending = context?.monthlySpending ?? 6497233;
  const surplus = earning - spending;
  const formatRp = (val: number) => `Rp${Math.round(val).toLocaleString('id-ID')}`;

  if (lower.includes('promo') || lower.includes('makan') || lower.includes('kopi') || lower.includes('food')) {
    return [
      'Berikut beberapa promo demo Food & Beverage yang aktif hari ini di BCA SmartLife:',
      '• Kopi Sore Roastery — Duo Iced Latte & Butter Croissant diskon 35% (Rp68.000 dari Rp105.000).',
      '• Bistro Senja Ramen — Artisan Noodle Bowl & Matcha Set hemat 30% (Rp94.500 dari Rp135.000).',
      '• Kopi Kampus & Co. — Paket Belajar Mingguan 5x Cold Brew (Rp110.000, hemat 27%).',
      'Catatan: Seluruh penawaran di atas adalah simulasi demo untuk prototipe mahasiswa dan tidak terhubung dengan merchant BCA asli.',
    ].join('\n');
  }

  if (lower.includes('akhir pekan') || lower.includes('weekend') || lower.includes('aktivitas') || lower.includes('travel')) {
    return [
      `Dengan sisa arus kas bulanan demo sebesar ${formatRp(surplus)}, kamu bisa memilih aktivitas akhir pekan yang tetap ramah anggaran:`,
      '1. Malam Sinema Hemat — Layar Indie Lounge Premiere Pass untuk 2 orang (Rp130.000, diskon 35% di kategori Entertainment).',
      '2. Kafe & Produktivitas — Kopi Sore Roastery Morning Set (Rp68.000) sambil menyicil target tabungan.',
      '3. Jika ingin liburan ke Lembang (Villa Embun Highland Escape Rp890.000/malam), alokasikan terlebih dahulu ke goal "Holiday Fund" agar cashflow bulanan tetap aman.',
    ].join('\n');
  }

  if (lower.includes('atur') || lower.includes('pengeluaran') || lower.includes('hemat') || lower.includes('cashflow') || lower.includes('budget')) {
    return [
      `Berdasarkan data demo bulan ini, pemasukanmu ${formatRp(earning)} dan pengeluaran ${formatRp(spending)} (sisa ${formatRp(surplus)}).`,
      'Porsi Food & Beverage saat ini mencapai 48% dari total pengeluaran—sedikit di atas batas nyaman ideal 35% untuk mahasiswa.',
      'Saran praktis (simulasi):',
      '• Terapkan batas mingguan F&B sekitar Rp620.000/minggu dan manfaatkan voucher promo di menu Explore Lifestyle.',
      '• Pisahkan otomatis Rp350.000 di awal bulan ke Emergency Savings atau New Laptop melalui tab Goals & Rewards.',
      '• Tinjau ulang transfer rutin (40% pengeluaran) agar kategori kebutuhan pokok dan hiburan tetap terukur.',
    ].join('\n');
  }

  if (lower.includes('layanan') || lower.includes('lifestyle') || lower.includes('fitur') || lower.includes('tersedia')) {
    return [
      'BCA SmartLife menyediakan 4 kategori layanan lifestyle demo yang bisa langsung kamu jelajahi di halaman Explore Lifestyle:',
      '• Food & Beverage — Paket kopi harian, brunch kafe, dan dining bistro dengan potongan harga demo.',
      '• Entertainment — Tiket bioskop indie lounge dan sesi panggung akustik akhir pekan.',
      '• Travel — Penginapan highland villa Lembang dan Weekend Rail Pass antarkota.',
      '• Shopping — Aksesori produktivitas kerja, headphone studio, dan perlengkapan kampus.',
      'Setiap transaksi simulasi juga memberimu SmartLife Reward Points yang dapat ditukar dengan voucher gaya hidup.',
    ].join('\n');
  }

  if (lower.includes('goal') || lower.includes('target') || lower.includes('tabung') || lower.includes('poin') || lower.includes('reward')) {
    const goalsList = context?.goalsSummary?.length
      ? context.goalsSummary
          .map((g) => `• ${g.title}: ${formatRp(g.current)} / ${formatRp(g.target)} (${Math.round((g.current / g.target) * 100)}%)`)
          .join('\n')
      : '• Emergency Savings, New Laptop, dan Holiday Fund';
    return [
      `Kamu saat ini memiliki ${context?.rewardPoints ?? 1450} SmartLife Points (simulasi). Progres target keuanganmu:`,
      goalsList,
      'Kamu bisa klik "Add Demo Progress" di halaman Goals & Rewards untuk mensimulasikan setoran rutin dan membuka badge pencapaian baru.',
    ].join('\n');
  }

  return [
    `Halo ${context?.userName ?? 'Dimas'}! Saya SmartLife Assistant (mode prototipe demo).`,
    `Ringkasan simulasi bulan ini: pemasukan ${formatRp(earning)}, pengeluaran ${formatRp(spending)}, dan poin reward ${context?.rewardPoints ?? 1450} pts.`,
    'Tanyakan tentang promo makanan hari ini, rekomendasi aktivitas akhir pekan, cara mengatur pengeluaran 48% F&B, atau progres target tabunganmu.',
  ].join('\n');
}

function buildDemoForecast(body: {
  periodLabel?: string;
  earning?: number;
  spending?: number;
  fbPercent?: number;
}) {
  const earning = body.earning ?? 6666000;
  const spending = body.spending ?? 6497233;
  const fbPercent = body.fbPercent ?? 48;
  const projectedNextMonth = Math.round(spending * 0.94);
  const potentialSavings = Math.max(0, earning - projectedNextMonth);

  return {
    mode: 'demo' as const,
    estimatedNextMonthSpending: projectedNextMonth,
    projectedSurplus: potentialSavings,
    patternInsight: `Untuk periode ${body.periodLabel ?? 'bulan ini'}, pengeluaran Food & Beverage berada di angka ${fbPercent}% dari total belanja. Aktivitas kafe dan makan di luar meningkat signifikan pada akhir pekan.`,
    budgetWarning:
      spending / earning > 0.9
        ? `Rasio pengeluaran mencapai ${Math.round((spending / earning) * 100)}% dari pemasukan bulanan (Rp${earning.toLocaleString('id-ID')}). Ruang tabungan bersih saat ini tipis dan rentan jika ada pengeluaran mendadak.`
        : `Pengeluaran masih terkendali di ${Math.round((spending / earning) * 100)}% dari pemasukan, namun porsi F&B perlu dijaga agar target tabungan tetap tercapai.`,
    suggestions: [
      `Turunkan porsi Food & Beverage dari ${fbPercent}% menuju 35% dengan memanfaatkan promo paket kopi/bistro di Explore Lifestyle (potensi hemat Rp420.000/bulan).`,
      'Sisihkan otomatis 10% pemasukan (Rp666.000) di hari pertama setelah uang masuk ke goal Emergency Savings.',
      'Kelompokkan pos Account Transfer (40%) antara kewajiban kos/kuliah dan transfer fleksibel agar lebih mudah dipantau.',
    ],
  };
}

function extractReadableError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      return String(parsed.error.message);
    }
  } catch {
    // Not JSON string
  }
  return raw;
}

async function callWithRetry<T>(fn: () => Promise<T>, retries = 2, delayMs = 600): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = extractReadableError(err).toLowerCase();
      const isTransient = msg.includes('503') || msg.includes('unavailable') || msg.includes('high demand');
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: hasConfiguredGeminiKey(),
    });
  });

  app.post('/api/assistant/chat', async (req, res) => {
    const { message, history, context } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json({
        mode: 'demo',
        reply: buildDemoAssistantReply(message, context),
      });
      return;
    }

    try {
      const systemInstruction = [
        'You are SmartLife Assistant, an embedded fintech & lifestyle coach inside BCA SmartLife, an independent student concept prototype.',
        'Always clarify when relevant that figures and offers are simulated demo data, never real BCA banking data.',
        'Reply concisely in natural Indonesian (or match the user language if they write in English). Keep responses practical, structured with short bullet points, and under 140 words.',
        `User context (simulated demo): Name=${context?.userName ?? 'Dimas'}, Monthly Earning=Rp${(context?.monthlyEarning ?? 6666000).toLocaleString('id-ID')}, Monthly Spending=Rp${(context?.monthlySpending ?? 6497233).toLocaleString('id-ID')}, Reward Points=${context?.rewardPoints ?? 1450}.`,
        `Active Goals: ${JSON.stringify(context?.goalsSummary ?? [])}`,
        `Available Demo Offers: ${JSON.stringify(context?.offersSummary ?? [])}`,
      ].join('\n');

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((item: { role?: string; content?: string }) => `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.content ?? ''}`)
            .join('\n')
        : '';

      const prompt = conversationHistory
        ? `Previous conversation:\n${conversationHistory}\n\nUser: ${message}`
        : message;

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
          },
        })
      );

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'Empty response received from Gemini API.' });
        return;
      }

      res.json({
        mode: 'gemini',
        reply: replyText,
      });
    } catch (error) {
      console.error('Gemini chat error:', error);
      const errMessage = extractReadableError(error);
      res.status(502).json({
        error: errMessage,
        fallbackReply: buildDemoAssistantReply(message, context),
      });
    }
  });

  app.post('/api/assistant/forecast', async (req, res) => {
    const body = req.body ?? {};
    const ai = getGeminiClient();

    if (!ai) {
      res.json(buildDemoForecast(body));
      return;
    }

    try {
      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Generate a simulated monthly cashflow projection for a university student named Dimas. Period: ${body.periodLabel ?? 'November 2026'}. Earning: Rp${body.earning ?? 6666000}. Spending: Rp${body.spending ?? 6497233}. Categories: ${JSON.stringify(body.categories ?? [])}. Provide concise Indonesian insights and remind that this is a simulated projection.`,
          config: {
            systemInstruction:
              'You are a financial insights module for a student prototype called BCA SmartLife. Return strictly valid JSON matching the schema. Keep Indonesian prose concise and practical.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                estimatedNextMonthSpending: { type: Type.INTEGER },
                projectedSurplus: { type: Type.INTEGER },
                patternInsight: { type: Type.STRING },
                budgetWarning: { type: Type.STRING },
                suggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'estimatedNextMonthSpending',
                'projectedSurplus',
                'patternInsight',
                'budgetWarning',
                'suggestions',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        mode: 'gemini',
        ...parsed,
      });
    } catch (error) {
      console.error('Gemini forecast error:', error);
      res.status(502).json({
        error: extractReadableError(error),
        fallback: buildDemoForecast(body),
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
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BCA SmartLife server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
