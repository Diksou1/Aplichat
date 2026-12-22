/**
 * API de leads para Apli Gestión (maestro de clientes / CRM).
 * Expone contactos de Apli Chat como leads.
 */
import { Request, Response } from 'express';
export declare const listCrmLeads: (req: Request, res: Response) => Promise<void>;
export declare const createCrmLead: (req: Request, res: Response) => Promise<void>;
export declare const updateCrmLead: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=crmLeadsController.d.ts.map