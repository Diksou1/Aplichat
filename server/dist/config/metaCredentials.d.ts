export declare function loadMetaCredentialsFromDb(): Promise<void>;
export declare function getMetaAppId(): string;
export declare function getMetaAppSecret(): string;
/** Guarda credenciales desde el CRM y recarga en memoria. Secret vacío = mantener el actual si ya existe. */
export declare function saveMetaCredentialsToDb(appId: string, appSecret: string): Promise<void>;
//# sourceMappingURL=metaCredentials.d.ts.map