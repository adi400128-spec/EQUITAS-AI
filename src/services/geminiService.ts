import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateFairnessInsights(metrics: any, dataSummary: any) {
  const prompt = `
    Task: Decision Fairness Audit.
    Analysis Inputs: ${JSON.stringify(metrics)} (Metrics) and ${JSON.stringify(dataSummary)} (Data).

    Write a super-short summary (max 100 words) for a casual reader:
    1. The Verdict: Start with "This system is [FAIR/UNFAIR] because..." (One sentence).
    2. Deep Scan: What did we find in the data? (One short sentence).
    3. The Danger: What happens if this isn't fixed? (One short sentence).
    4. Simple Fix: One bullet point on what to do next.

    Avoid all technical jargon. Use plain English.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: prompt }] }],
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Insights Error:", error);
    return "Failed to generate AI insights. Please check the metrics manually.";
  }
}
