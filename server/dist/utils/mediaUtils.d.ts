/** Convierte un video a MP4 (H.264/AAC) para compatibilidad con WhatsApp/Meta. */
export declare function convertVideoToMp4(inputPath: string): Promise<string>;
/**
 * Meta devuelve error "Archivo demasiado grande" si excede su límite.
 * Esta función intenta recomprimir (MP4 H.264/AAC) hasta quedar por debajo de `targetMaxBytes`.
 */
export declare function compressVideoToMp4UnderSize(inputPath: string, targetMaxBytes: number): Promise<string>;
/**
 * Si la URL es de localhost (o ruta relativa), descarga el archivo y lo sube a Meta
 * para obtener un media_id que WhatsApp pueda usar.
 */
export declare function processLocalhostMedia(url: string, mediaType: string): Promise<string | null>;
//# sourceMappingURL=mediaUtils.d.ts.map