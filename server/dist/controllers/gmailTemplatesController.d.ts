import { Request, Response } from 'express';
export type GmailTemplatePurpose = 'cobro' | 'campana' | 'general';
export interface GmailMessageTemplate {
    id: string;
    name: string;
    purpose: GmailTemplatePurpose;
    subject: string;
    bodyHtml: string;
    bodyText?: string;
    designId?: string;
    updatedAt: number;
    createdAt: number;
}
export declare const listGmailTemplates: (req: Request, res: Response) => Promise<void>;
export declare const upsertGmailTemplate: (req: Request, res: Response) => Promise<void>;
export declare const deleteGmailTemplate: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=gmailTemplatesController.d.ts.map