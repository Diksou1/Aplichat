export interface PublicOrderChannel {
    id: 'whatsapp' | 'telegram' | 'instagram' | 'messenger' | 'sms' | 'email';
    name: string;
    icon: string;
    phone?: string;
    username?: string;
    pageId?: string;
    email?: string;
}
export declare function getPublicOrderChannels(companyId: string, slotId?: string): Promise<PublicOrderChannel[]>;
//# sourceMappingURL=publicOrderChannelsService.d.ts.map