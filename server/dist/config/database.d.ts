/**
 * Configuración de conexión a PostgreSQL
 */
import pg from 'pg';
export declare const pool: pg.Pool;
export declare const testConnection: () => Promise<boolean>;
export declare const query: (text: string, params?: any[]) => Promise<pg.QueryResult<any>>;
//# sourceMappingURL=database.d.ts.map