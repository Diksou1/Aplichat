/**
 * Obtiene respuesta del bot usando Gemini
 * @param history Historial de conversación
 * @param systemInstruction Instrucciones del sistema
 * @returns Respuesta del bot
 */
export declare const getBotResponse: (history: {
    role: string;
    text: string;
}[], systemInstruction: string) => Promise<string | null>;
/**
 * Obtiene sugerencia de respuesta para agente humano
 */
export declare const getSuggestedReply: (chatHistory: string) => Promise<string | null>;
/**
 * Obtiene insights del usuario basado en sus mensajes
 */
export declare const getUserInsights: (userMessages: string[]) => Promise<{
    summary: string;
    sentiment: string;
    suggestedTags: string[];
} | null>;
//# sourceMappingURL=geminiService.d.ts.map