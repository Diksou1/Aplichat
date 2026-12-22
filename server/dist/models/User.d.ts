export interface User {
    id: string;
    phone: string;
    channel: string;
    name: string | null;
    email: string | null;
    status: 'Lead' | 'Customer' | 'Active' | 'Churned';
    kanban_status: 'new' | 'interested' | 'negotiating' | 'closed' | 'pending_payment' | 'paid' | 'debtor' | 'moroso' | 'new_order' | 'finished_order' | 'moderate' | 'urgent' | 'critical' | 'client' | 'new_client' | 'old_client' | 'low_qty' | 'med_qty' | 'high_qty';
    tags: string[];
    avatar_url: string | null;
    is_bot_enabled: boolean;
    bot_paused_at?: Date | null;
    is_blocked: boolean;
    /** Momento en que se bloqueó al contacto (null si no está bloqueado). */
    blocked_at?: Date | null;
    last_seen: Date;
    created_at: Date;
    updated_at: Date;
    company_id?: string;
    slot_id: string;
}
export interface CreateUserData {
    phone: string;
    channel?: string;
    name?: string;
    email?: string;
    status?: User['status'];
    kanban_status?: User['kanban_status'];
    tags?: string[];
    avatar_url?: string;
    is_bot_enabled?: boolean;
    company_id?: string;
    slot_id?: string;
}
export interface UpdateUserData {
    name?: string;
    channel?: string;
    email?: string;
    status?: User['status'];
    kanban_status?: User['kanban_status'];
    tags?: string[];
    avatar_url?: string;
    is_bot_enabled?: boolean;
    bot_paused_at?: Date | null;
    is_blocked?: boolean;
    blocked_at?: Date | null;
    company_id?: string;
}
export declare class UserModel {
    /**
     * Busca un usuario por número de teléfono
     */
    static findByPhone(phone: string, channel?: string, slotId?: string): Promise<User | null>;
    /**
     * Busca un usuario por ID
     */
    static findById(id: string): Promise<User | null>;
    /**
     * Busca un usuario por su ID externo de plataforma (ej: PSID de Instagram/Messenger).
     */
    static findByExternalId(externalId: string, channel: string, slotId?: string): Promise<User | null>;
    /**
     * Crea un nuevo usuario
     */
    static create(data: CreateUserData): Promise<User>;
    /**
     * Busca o crea un usuario (upsert)
     */
    static findOrCreate(data: CreateUserData): Promise<User>;
    /**
     * Actualiza un usuario
     */
    static update(id: string, data: UpdateUserData): Promise<User>;
    /**
     * Actualiza last_seen de un usuario
     */
    static updateLastSeen(id: string): Promise<void>;
    /**
     * Obtiene todos los usuarios de una empresa
     */
    static findAll(slotId?: string, limit?: number, offset?: number): Promise<User[]>;
    /**
     * Obtiene usuarios con filtros para una empresa
     */
    static findWithFilters(filters: {
        status?: string;
        kanban_status?: string;
        channel?: string;
        search?: string;
        limit?: number;
        offset?: number;
        slotId?: string;
        companyId?: string;
    }): Promise<User[]>;
    /**
     * Contactos bloqueados en un slot (opcionalmente por empresa).
     */
    static findBlocked(filters: {
        slotId?: string;
        companyId?: string;
        limit?: number;
    }): Promise<User[]>;
    /**
     * Elimina un usuario por ID
     */
    static delete(id: string): Promise<void>;
}
//# sourceMappingURL=User.d.ts.map