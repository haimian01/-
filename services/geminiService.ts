
import { GoogleGenAI, Type } from "@google/genai";
import { PixelConfig, AISuggestion } from "../types";

// Fix: Moved instance creation inside the function to follow API key selection guidelines
export async function suggestPixelStyle(imageDataBase64: string): Promise<AISuggestion> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: imageDataBase64.split(',')[1] || imageDataBase64,
              },
            },
            {
              text: "Analyze this image and suggest a cool retro pixel art style. Return the result in JSON format including a name, a short lore description, and recommended parameters for pixel size (4-32), color count (2-64), brightness (0.5-1.5), and contrast (0.5-1.5).",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            styleName: { type: Type.STRING },
            description: { type: Type.STRING },
            recommendedConfig: {
              type: Type.OBJECT,
              properties: {
                pixelSize: { type: Type.INTEGER },
                colorCount: { type: Type.INTEGER },
                brightness: { type: Type.NUMBER },
                contrast: { type: Type.NUMBER },
              },
              required: ["pixelSize", "colorCount", "brightness", "contrast"],
            },
          },
          required: ["styleName", "description", "recommendedConfig"],
        },
      },
    });

    // Fix: Added .trim() and simplified extraction
    const text = response.text?.trim();
    if (!text) throw new Error("Empty response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini Suggestion Error:", error);
    return {
      styleName: "Classic 8-Bit",
      description: "A standard retro arcade look.",
      recommendedConfig: { pixelSize: 8, colorCount: 16, brightness: 1, contrast: 1 }
    };
  }
}
