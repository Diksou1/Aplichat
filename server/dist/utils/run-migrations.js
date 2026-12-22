import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/database.js';
import { logger } from '../utils/logger.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
async function runMigrations() {
    try {
        logger.info('Iniciando migraciones...');
        // Leer el archivo SQL
        const migrationPath = path.join(__dirname, '../../migrations/001_initial_schema.sql');
        const sql = fs.readFileSync(migrationPath, 'utf8');
        // Ejecutar el SQL
        // Nota: pooled query ejecuta todo el string como una sola transacción si es posible
        await pool.query(sql);
        logger.info('✅ Migraciones completadas con éxito');
        process.exit(0);
    }
    catch (error) {
        logger.error('❌ Error ejecutando migraciones:', error);
        process.exit(1);
    }
}
runMigrations();
//# sourceMappingURL=run-migrations.js.map