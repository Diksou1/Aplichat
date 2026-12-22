import { User } from '../models/User.js';
/**
 * Utilidad para reemplazar variables dinámicas en los textos del bot o agentes
 */
export declare const replaceBotVariables: (text: string, companyId?: string, user?: User | null, channel?: string) => Promise<string>;
//# sourceMappingURL=variableReplacer.d.ts.map