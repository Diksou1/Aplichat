import { Request, Response } from 'express';
export declare const listSocialPublishPosts: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const createSocialPublishPost: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const retrySocialPublishPost: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteSocialPublishPost: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getSocialPublishPostStats: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getSocialPublishEngagement: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const createSocialCommentReplyRule: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateSocialCommentReplyRule: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteSocialCommentReplyRule: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getSocialAutoReplies: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const createSocialAutoReply: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const reorderSocialAutoReplies: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const setSocialAutoRepliesMaster: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=socialPublishController.d.ts.map