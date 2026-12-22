export declare class AiBotService {
    /**
     * Responde consultas puntuales de producto/precio. Nunca devuelve listados masivos.
     */
    static handleMessage(messageText: string, companyId?: string): Promise<{
        answer: string;
        send_image_of: string | null;
    } | null>;
}
//# sourceMappingURL=aiBotService.d.ts.map