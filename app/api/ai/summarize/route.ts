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
    const text = String(body?.extractedText || body?.abstractText || "").trim().slice(0, 18000);
    const domain = String(body?.domain || "Computer Science").trim().slice(0, 120);

    if (!title || text.length < 20) {
      return NextResponse.json(
        { error: "Paper title and sufficient extracted text are required." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Analyze this academic research paper thoroughly and produce a structured summary plus concrete Limitation -> Proposed Solution audits.
Title: ${title}
Domain: ${domain}
Paper Content:
${text}`,
      config: {
        systemInstruction:
          "You are a senior academic peer reviewer at REVA University. Produce concise, rigorous, evidence-grounded structured summaries and concrete Limitation-to-Proposed-Solution cards naming specific architectures, algorithms, or benchmark datasets.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            objectives: { type: Type.STRING },
            methodology: { type: Type.STRING },
            experimentsResults: { type: Type.STRING },
            conclusions: { type: Type.STRING },
            limitations: { type: Type.STRING },
            researchGaps: { type: Type.STRING },
            methodologyType: { type: Type.STRING },
            reproducibilityScore: { type: Type.NUMBER },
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
          required: [
            "objectives",
            "methodology",
            "experimentsResults",
            "conclusions",
            "limitations",
            "researchGaps",
            "drawbackSolutions",
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Gemini summarize API error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gemini AI summarization request failed.",
      },
      { status: 502 }
    );
  }
}
