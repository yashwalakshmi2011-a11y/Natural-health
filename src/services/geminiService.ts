import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface HealthResult {
  disease: string;
  description: string;
  remedy: string;
  remedyImagePrompt: string;
  prevention: string[];
  preventionImagePrompt: string;
  recipe: {
    name: string;
    instructions: string;
  };
  dietImagePrompt: string;
  videoPrompt: string;
}

export class AIAnalysisError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = 'AIAnalysisError';
  }
}

const cache = new Map<string, HealthResult>();

export async function analyzeSymptom(symptom: string): Promise<HealthResult> {
  const normalizedSymptom = symptom.trim().toLowerCase();
  if (cache.has(normalizedSymptom)) {
    return cache.get(normalizedSymptom)!;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following symptom and provide natural remedies, prevention tips, and a healthy recipe: "${symptom}". 
      Also provide highly descriptive AI image generation prompts for each section (remedy, prevention, diet) and one cinematic motion/video prompt that captures the essence of the healing process. 
      The prompts should result in beautiful, calming, and high-quality wellness photography and cinematic motion.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            disease: {
              type: Type.STRING,
              description: "The likely natural condition or health concern.",
            },
            description: {
              type: Type.STRING,
              description: "A brief, comforting description of the condition.",
            },
            remedy: {
              type: Type.STRING,
              description: "A natural treatment or remedy.",
            },
            remedyImagePrompt: {
              type: Type.STRING,
              description: "A detailed prompt for an AI image generator showing the natural remedy in a beautiful setting.",
            },
            prevention: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "A list of ways to prevent this condition.",
            },
            preventionImagePrompt: {
              type: Type.STRING,
              description: "A detailed prompt for an AI image generator showing a healthy lifestyle or preventive measure.",
            },
            recipe: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: "Name of a healthy recipe/tea." },
                instructions: { type: Type.STRING, description: "Step-by-step instructions for the recipe." },
              },
              required: ["name", "instructions"],
            },
            dietImagePrompt: {
              type: Type.STRING,
              description: "A detailed prompt for an AI image generator showing the finished healthy recipe in an appetizing way.",
            },
            videoPrompt: {
              type: Type.STRING,
              description: "A cinematic motion prompt for a video generator showing a peaceful healing scene (e.g., steam rising from tea, leaves swaying in sunlight).",
            },
          },
          required: ["disease", "description", "remedy", "remedyImagePrompt", "prevention", "preventionImagePrompt", "recipe", "dietImagePrompt", "videoPrompt"],
        },
        systemInstruction: "You are a natural health expert. Provide helpful, safe, and natural advice. Always include a disclaimer that this is not medical advice. Your image and video prompts should be artistic, high-quality, and focused on natural wellness aesthetics.",
      },
    });

    const text = response.text;
    if (!text) {
      throw new AIAnalysisError("The AI couldn't generate a response for this symptom.", "EMPTY_RESPONSE");
    }

    try {
      const result = JSON.parse(text);
      cache.set(normalizedSymptom, result);
      return result;
    } catch (e) {
      throw new AIAnalysisError("The AI response was not in the expected format.", "INVALID_FORMAT");
    }
  } catch (error: any) {
    if (error instanceof AIAnalysisError) throw error;
    
    // Handle specific Gemini errors if possible, or generic ones
    const message = error?.message || "An unexpected error occurred while connecting to the AI.";
    throw new AIAnalysisError(message, "CONNECTION_ERROR");
  }
}
