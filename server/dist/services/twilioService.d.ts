declare function getTwilioConfig(): Promise<{
    accountSid: string;
    authToken: string;
    fromNumber: string;
}>;
declare function sendSMS(to: string, body: string): Promise<{
    sid: string;
}>;
declare function sendMMS(to: string, body: string, mediaUrl: string): Promise<{
    sid: string;
}>;
export declare const twilioService: {
    getTwilioConfig: typeof getTwilioConfig;
    sendSMS: typeof sendSMS;
    sendMMS: typeof sendMMS;
};
export {};
//# sourceMappingURL=twilioService.d.ts.map