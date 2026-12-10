import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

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
    const domain = String(body?.domain || "Computer Science").trim().slice(0, 120);
    const text = String(body?.extractedText || body?.abstractText || "").trim().slice(0, 18000);
    const limitations = String(body?.limitations || "").trim().slice(0, 3000);

    if (!title || text.length < 20) {
      return NextResponse.json(
        { error: "Paper title and text are required to run the Drawback & Solution Engine." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Audit the following research paper and return 3 to 5 specific technical drawbacks/limitations (such as dataset bias, scalability bottlenecks, compute cost, lack of real-world validation, or narrow domain scope), each paired with a High/Medium/Low severity impact tag and a concrete technical solution naming real architectures, algorithms, or benchmark datasets.

Title: ${title}
Domain: ${domain}
Reported Limitations: ${limitations}
Manuscript Excerpt:
${text}`,
      config: {
        systemInstruction:
          "You are a competition-grade academic reviewer specializing in technical drawback detection and actionable engineering solutions. Return crisp, high-signal JSON items with zero fluff.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            drawbackSolutions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  category: { type: Type.STRING },
                  limitation: { type: Type.STRING },
                  evidence: { type: Type.STRING },
                  severity: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
                  proposedSolution: { type: Type.STRING },
                  suggestedArchitectureOrDataset: { type: Type.STRING },
                },
                required: [
                  "category",
                  "limitation",
                  "evidence",
                  "severity",
                  "proposedSolution",
                  "suggestedArchitectureOrDataset",
                ],
              },
            },
          },
          required: ["drawbackSolutions"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Gemini drawback engine API error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gemini AI Drawback & Solution Engine failed.",
      },
      { status: 502 }
    );
  }
}
