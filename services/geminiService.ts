import { GoogleGenAI, Type } from "@google/genai";
import { Intersection, AIAnalysisResult, Car, CCTVAnalysisResult, DeepDiagnosticResult } from "../types";

const apiKey = process.env.API_KEY || ''; // Injected by environment

// Initialize the client conditionally
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// 1. Feature: Search Grounding using gemini-2.5-flash
export const analyzeTraffic = async (
  intersections: Intersection[],
  averageWaitTime: number
): Promise<AIAnalysisResult | null> => {
  if (!ai) return null;

  const intersectionData = intersections.map(i => ({
    id: i.id,
    name: i.name,
    queueNS: i.queueNS,
    queueEW: i.queueEW,
  }));

  const prompt = `
    Analyze the traffic data for a city grid in Bhubaneswar, India.
    Current Average Wait Time: ${averageWaitTime.toFixed(1)}s.
    Intersections: ${JSON.stringify(intersectionData)}

    1. Use 'googleSearch' to check for current weather in Bhubaneswar, major local events, or traffic news that might impact flow right now.
    2. Use 'googleMaps' to verify intersection context.
    3. Provide optimized green light durations.
    4. Provide a 'suggestedSpawnRateModifier'.
    5. In 'generalAdvice', explicitly mention any external factors (weather/news) found via Search that influenced your decision.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        // Combined tools: Search for real-time events, Maps for static geo-context
        tools: [{ googleSearch: {} }, { googleMaps: {} }], 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intersectionUpdates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  suggestedGreenDurationNS: { type: Type.NUMBER },
                  suggestedGreenDurationEW: { type: Type.NUMBER },
                  reasoning: { type: Type.STRING },
                },
                required: ["id", "suggestedGreenDurationNS", "suggestedGreenDurationEW", "reasoning"],
              },
            },
            generalAdvice: { type: Type.STRING },
            suggestedSpawnRateModifier: { 
              type: Type.NUMBER, 
              description: "Multiplier for traffic generation. < 1.0 to reduce traffic, > 1.0 to increase." 
            }
          },
          required: ["intersectionUpdates", "generalAdvice", "suggestedSpawnRateModifier"],
        },
      },
    });

    if (response.text) {
      const result = JSON.parse(response.text) as AIAnalysisResult;

      // Extract grounding metadata (Search and Maps)
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        result.groundingLinks = chunks
          .map((c: any) => {
            if (c.web) return { title: c.web.title, uri: c.web.uri };
            if (c.maps) return { title: c.maps.title, uri: c.maps.uri };
            return null;
          })
          .filter((l: any) => l !== null);
      }

      return result;
    }
    return null;

  } catch (error) {
    console.error("AI Analysis Failed:", error);
    return null;
  }
};

// 2. Feature: Fast AI Responses using gemini-2.5-flash-lite-latest
export const generateEmergencyProtocol = async (location: string): Promise<string> => {
  if (!ai) return "AI Offline. Standard emergency override engaged.";

  try {
    // Use Flash Lite for lowest latency on urgent requests
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite-latest", 
      contents: `An emergency vehicle has been detected at ${location}. Generate a short, tactical status log message (max 15 words) describing the immediate signal override. Use technical, authoritative language.`,
    });
    return response.text || "Emergency override sequence initiated.";
  } catch (e) {
    return "Emergency override initiated.";
  }
};

// 3. Feature: Thinking Mode using gemini-3-pro-preview
export const performDeepSystemAnalysis = async (
  stats: any,
  intersections: Intersection[]
): Promise<DeepDiagnosticResult | null> => {
  if (!ai) return null;

  const prompt = `
    Conduct a deep strategic audit of the Bhubaneswar Traffic Grid.
    
    Current Stats: ${JSON.stringify(stats)}
    Grid Configuration: ${JSON.stringify(intersections.map(i => ({ name: i.name, light: i.lightState })))}
    
    The user is asking for a complex long-term optimization strategy.
    Please think deeply about the topology, the ripple effects of signal timing, and potential structural improvements to the road network itself.
    
    Output JSON with:
    1. strategicAnalysis: A detailed paragraph analyzing hidden bottlenecks.
    2. longTermRecommendation: A complex, high-level suggestion (e.g., "Implement a green wave corridor...").
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        // Thinking Mode Configuration
        thinkingConfig: { thinkingBudget: 32768 }, 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategicAnalysis: { type: Type.STRING },
            longTermRecommendation: { type: Type.STRING },
          },
          required: ["strategicAnalysis", "longTermRecommendation"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as DeepDiagnosticResult;
    }
    return null;

  } catch (error) {
    console.error("Deep Diagnostic Failed:", error);
    return null;
  }
};

export const analyzeIntersectionScene = async (
  intersection: Intersection,
  cars: Car[],
  imageBase64?: string
): Promise<CCTVAnalysisResult | null> => {
  if (!ai) return null;

  const carData = cars.map(c => ({
    dir: c.direction,
    isEmergency: c.isEmergency,
    speed: c.speed,
    waiting: c.waitingTime > 0
  }));

  const promptText = `
    Analyze this specific traffic camera feed metadata (and visual frame if provided) for Intersection: ${intersection.name}.
    Data: Signal State: ${intersection.lightState}, Queue NS: ${intersection.queueNS}, Queue EW: ${intersection.queueEW}.
    Vehicles: ${JSON.stringify(carData)}

    Assess Risk Level (LOW, MODERATE, CRITICAL), describe scene, and recommend action.
  `;

  const parts: any[] = [{ text: promptText }];
  
  if (imageBase64) {
    const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    parts.unshift({
        inlineData: {
            mimeType: "image/jpeg",
            data: base64Data
        }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", 
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING, enum: ["LOW", "MODERATE", "CRITICAL"] },
            description: { type: Type.STRING },
            recommendation: { type: Type.STRING },
          },
          required: ["riskLevel", "description", "recommendation"],
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as CCTVAnalysisResult;
    }
    return null;
  } catch (error) {
    console.error("CCTV Analysis Failed:", error);
    return null;
  }
}