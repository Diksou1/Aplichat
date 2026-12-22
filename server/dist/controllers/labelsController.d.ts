/**
 * Controlador de Etiquetas (Labels)
 */
import { Request, Response } from 'express';
/**
 * Obtiene todas las etiquetas
 */
export declare function getLabels(req: Request, res: Response): Promise<void>;
/**
 * Crea una etiqueta
 */
export declare function createLabel(req: Request, res: Response): Promise<any>;
/**
 * Actualiza una etiqueta
 */
export declare function updateLabel(req: Request, res: Response): Promise<void>;
/**
 * Elimina una etiqueta
 */
export declare function deleteLabel(req: Request, res: Response): Promise<void>;
/**
 * Sincroniza etiquetas de un usuario
 */
export declare function syncUserLabels(req: Request, res: Response): Promise<any>;
/**
 * Obtiene etiquetas de un usuario
 */
export declare function getUserLabels(req: Request, res: Response): Promise<void>;
//# sourceMappingURL=labelsController.d.ts.map