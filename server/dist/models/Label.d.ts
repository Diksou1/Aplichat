export interface Label {
    id: string;
    name: string;
    color: string;
    created_at: Date;
    updated_at: Date;
}
export interface CreateLabelData {
    name: string;
    color?: string;
}
export interface UpdateLabelData {
    name?: string;
    color?: string;
}
export declare class LabelModel {
    /**
     * Obtiene todas las etiquetas de una empresa
     */
    static findAll(companyId: string): Promise<Label[]>;
    /**
     * Busca etiqueta por ID y empresa
     */
    static findById(id: string, companyId?: string): Promise<Label | null>;
    /**
     * Busca etiqueta por Nombre y empresa
     */
    static findByName(name: string, companyId: string): Promise<Label | null>;
    /**
     * Crea una nueva etiqueta para una empresa
     */
    static create(data: CreateLabelData & {
        company_id: string;
    }): Promise<Label>;
    /**
     * Actualiza una etiqueta
     */
    static update(id: string, data: UpdateLabelData, companyId?: string): Promise<Label>;
    /**
     * Elimina una etiqueta
     */
    static delete(id: string, companyId?: string): Promise<void>;
    /**
     * Obtiene etiquetas de un usuario (validando empresa)
     */
    static findByUserId(userId: string, companyId: string): Promise<Label[]>;
    /**
     * Asigna una etiqueta a un usuario
     */
    static assignToUser(userId: string, labelId: string): Promise<void>;
    /**
     * Quita una etiqueta de un usuario
     */
    static removeFromUser(userId: string, labelId: string): Promise<void>;
    /**
     * Sincroniza etiquetas de un usuario (reemplaza todas)
     */
    static syncUserLabels(userId: string, labelIds: string[]): Promise<void>;
    /**
     * Obtiene etiquetas para múltiples usuarios (evita N+1) filtrado por empresa
     */
    static findLabelsForUsers(userIds: string[], companyId: string): Promise<Record<string, Label[]>>;
}
//# sourceMappingURL=Label.d.ts.map