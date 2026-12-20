
import { GoogleGenAI, Type } from "@google/genai";

// Initialize the GoogleGenAI client using the named parameter 'apiKey'
const getAIClient = () => {
  // Use the process.env.API_KEY string directly as per guidelines
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const getBotResponse = async (history: { role: string; text: string }[], systemInstruction: string) => {
  const ai = getAIClient();

  // Format history for Gemini contents structure
  const contents = history.map(h => ({
    role: h.role === 'user' ? 'user' : 'model',
    parts: [{ text: h.text }]
  }));

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      },
    });
    return response.text || "Lo siento, estoy teniendo problemas para procesar tu mensaje ahora mismo.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Lo siento, el asistente de IA no está disponible en este momento.";
  }
};

export const getSuggestedReply = async (chatHistory: string) => {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: `Based on this chat history, suggest a professional and helpful reply for a human support agent to send. Return only the suggested text.\n\nHistory:\n${chatHistory}` }] }],
      config: {
        temperature: 0.5,
      }
    });
    return response.text;
  } catch (error) {
    return null;
  }
};

export const getUserInsights = async (userMessages: string[]) => {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: `Analyze these user messages and provide a brief summary of their sentiment, needs, and potential tags (max 3 tags). Format as JSON.\n\nMessages:\n${userMessages.join('\n')}` }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            sentiment: { type: Type.STRING },
            suggestedTags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["summary", "sentiment", "suggestedTags"]
        }
      }
    });
    // Accessing response.text as a property and trimming before parsing
    const jsonStr = response.text?.trim() || '{}';
    return JSON.parse(jsonStr);
  } catch (e) {
    return null;
  }
}
