import { Request, Response, NextFunction } from 'express';
export interface AuthRequest extends Request {
    user?: any;
    company_id?: string;
}
export declare const authMiddleware: (req: AuthRequest, res: Response, next: NextFunction) => Promise<any>;
export declare const checkProductLimit: (req: AuthRequest, res: Response, next: NextFunction) => Promise<any>;
//# sourceMappingURL=auth.d.ts.map