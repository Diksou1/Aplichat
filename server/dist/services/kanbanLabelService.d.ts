export declare const STATUS_TO_LABEL: Record<string, {
    name: string;
    color: string;
}>;
/**
 * Garantiza que todas las etiquetas de Kanban existan en la base de datos.
 * Útil para inicializar la lista de etiquetas que ve el usuario.
 */
export declare function ensureAllKanbanLabelsExist(companyId: string): Promise<void>;
/**
 * Sincroniza las etiquetas de un usuario basándose en su estado Kanban.
 * Si el estado tiene una etiqueta asociada, se asegura de que el usuario la tenga
 * y elimina cualquier otra etiqueta que pertenezca a la gestión de estados Kanban.
 */
export declare function syncKanbanLabel(userId: string, kanbanStatus: string, companyId: string): Promise<void>;
//# sourceMappingURL=kanbanLabelService.d.ts.map