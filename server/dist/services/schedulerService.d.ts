export declare function checkAndSendScheduledEvents(): Promise<void>;
/**
 * Dispara los eventos programados configurados con 'sendWhen': 'conversation_end'
 * para un usuario específico.
 */
export declare function triggerConversationEndEvents(user: any): Promise<void>;
export declare function sendEventContents(event: any): Promise<boolean>;
//# sourceMappingURL=schedulerService.d.ts.map