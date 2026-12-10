import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = String(body?.title || "").trim().slice(0, 300);
    const context = String(body?.context || "").trim().slice(0, 16000);
    const question = String(body?.question || "").trim().slice(0, 600);

    if (!question || !context) {
      return NextResponse.json(
        { error: "Both paper context and a question are required." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Paper Title: ${title}\n\nPaper Context:\n${context}\n\nResearcher Question: ${question}`,
      config: {
        systemInstruction:
          "Answer the researcher's question strictly grounded in the provided paper context. Cite exact metrics, architectures, or limitations when present, and state clearly if something is not covered in the paper. Keep the answer concise and clear (3-5 sentences).",
      },
    });

    return NextResponse.json({ answer: (response.text ?? "").trim() });
  } catch (err) {
    console.error("Gemini Q&A API error:", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Gemini AI Q&A request failed.",
      },
      { status: 502 }
    );
  }
}
