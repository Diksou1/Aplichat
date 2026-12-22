/**
 * Controlador para usuarios
 */
import { Request, Response } from 'express';
/**
 * Actualiza un usuario
 */
export declare const updateUser: (req: Request, res: Response) => Promise<void>;
/**
 * Lista contactos bloqueados del slot actual.
 */
export declare const getBlockedUsers: (req: Request, res: Response) => Promise<void>;
/**
 * Obtiene un usuario por ID o Teléfono
 */
export declare const getUser: (req: Request, res: Response) => Promise<void>;
/**
 * Elimina un usuario por ID o Teléfono
 */
export declare const deleteUser: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=usersController.d.ts.map