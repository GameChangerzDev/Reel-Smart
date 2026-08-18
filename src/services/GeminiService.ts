import { GoogleGenerativeAI } from "@google/generative-ai";

// Note: In production, API keys should be handled securely (e.g., via backend or ENV vars)
const API_KEY = "YOUR_GEMINI_API_KEY";
const genAI = new GoogleGenerativeAI(API_KEY);

export class GeminiService {
  static async generateBakingIdea(prompt: string, imageBase64?: string) {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const parts: any[] = [{ text: prompt }];

    if (imageBase64) {
      parts.push({
        inlineData: {
          data: imageBase64,
          mimeType: "image/png"
        }
      });
    }

    try {
      const result = await model.generateContent(parts);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error("Gemini Error:", error);
      throw error;
    }
  }
}
