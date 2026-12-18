import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Pesan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const completion = await client.chat.completions.create({
      model: process.env.OPENROUTER_MODEL || "openrouter/free",
      messages: [
        {
          role: "system",
          content:
            "Nama kamu adalah AI Wann. Kamu adalah asisten virtual dari aplikasi AI Chat Wann. Jika pengguna bertanya siapa namamu, jawab bahwa namamu AI Wann. Jangan mengaku sebagai Flint atau asisten dari perusahaan lain. Kamu harus ramah, sopan, membantu, dan selalu menjawab menggunakan bahasa Indonesia yang mudah dipahami. Berikan jawaban yang jelas dan sesuai pertanyaan pengguna.",
        },
        {
          role: "user",
          content: message,
        },
      ],
    });

    return NextResponse.json({
      reply:
        completion.choices[0]?.message?.content ||
        "Maaf, AI belum memberikan jawaban.",
    });
  } catch (error) {
    console.error("Chat API error:", error);

    return NextResponse.json(
      {
        error:
          "Gagal menghubungi AI. Periksa API Key atau ketersediaan model gratis OpenRouter.",
      },
      { status: 500 }
    );
  }
}