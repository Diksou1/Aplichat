export type GmailMirrorImagePart = {
    mimeType: string;
    attachmentId?: string;
    inlineData?: string;
};
type MimePart = {
    mimeType?: string;
    filename?: string;
    headers?: {
        name?: string;
        value?: string;
    }[];
    body?: {
        attachmentId?: string;
        data?: string;
        size?: number;
    };
    parts?: MimePart[];
};
export declare function collectOrderedImageParts(payload: MimePart | undefined): GmailMirrorImagePart[];
export {};
//# sourceMappingURL=gmailMirrorParts.d.ts.map