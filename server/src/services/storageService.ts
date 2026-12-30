import path from "path";
import fs from "fs";
import crypto from "crypto";
import { logger } from "../utils/logger.js";

/**
 * Almacenamiento de archivos.
 * - Si hay credenciales de Cloudflare R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID,
 *   R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME), todo se sube/sirve desde R2.
 * - Si no, se mantiene el modo legacy de Google Cloud Storage.
 */

const R2_ACCOUNT_ID = (process.env.R2_ACCOUNT_ID || "").trim();
const R2_ACCESS_KEY_ID = (process.env.R2_ACCESS_KEY_ID || "").trim();
const R2_SECRET_ACCESS_KEY = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
const R2_BUCKET_NAME = (process.env.R2_BUCKET_NAME || "").trim();
const R2_PUBLIC_BASE_URL = (process.env.R2_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");

export const R2_ENABLED = Boolean(
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME
);

let r2ClientPromise: Promise<any> | null = null;
async function getR2Client(): Promise<any> {
  if (!r2ClientPromise) {
    r2ClientPromise = import("@aws-sdk/client-s3").then(({ S3Client }) =>
      new S3Client({
        region: "auto",
        endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY,
        },
        forcePathStyle: true,
      })
    );
  }
  return r2ClientPromise;
}

function getR2PublicUrl(key: string): string {
  const safeKey = String(key)
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${R2_PUBLIC_BASE_URL}/${safeKey}`;
}

// Configuración legacy de Google Cloud Storage
const KEY_FILE_PATH_ROOT = path.join(process.cwd(), "config", "service-account.json");
const KEY_FILE_PATH_SRC = path.join(process.cwd(), "src", "config", "service-account.json");
const GCP_PROJECT_ID = process.env.GCP_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || "cubic-9dfb1";
const BUCKET_NAME = process.env.GCS_BUCKET_NAME || "cubic-9dfb1-crm-media";

let gcsBucketPromise: Promise<any> | null = null;
async function getGcsBucket(): Promise<any> {
  if (!gcsBucketPromise) {
    gcsBucketPromise = import("@google-cloud/storage").then(({ Storage }) => {
      let storage: any;
      try {
        if (fs.existsSync(KEY_FILE_PATH_ROOT)) {
          storage = new Storage({ keyFilename: KEY_FILE_PATH_ROOT, projectId: GCP_PROJECT_ID });
          logger.info("Google Cloud Storage inicializado con credenciales de root/config.");
        } else if (fs.existsSync(KEY_FILE_PATH_SRC)) {
          storage = new Storage({ keyFilename: KEY_FILE_PATH_SRC, projectId: GCP_PROJECT_ID });
          logger.info("Google Cloud Storage inicializado con credenciales de src/config.");
        } else {
          storage = new Storage({ projectId: GCP_PROJECT_ID });
          logger.info(`Google Cloud Storage inicializado con credenciales de entorno (Project: ${GCP_PROJECT_ID}).`);
        }
      } catch (error) {
        logger.error("Error al inicializar Google Cloud Storage:", error);
        storage = new Storage({ projectId: GCP_PROJECT_ID });
      }
      return storage.bucket(BUCKET_NAME);
    });
  }
  return gcsBucketPromise;
}

// Caché para URLs firmadas de GCS para evitar llamadas excesivas a la API
const urlCache = new Map<string, { url: string; expiresAt: number }>();
const CACHE_TTL = 50 * 60 * 1000; // 50 minutos (las URLs duran 7 días)

async function checkStorageQuota(additionalBytes: number, slotId: string = 'slot-1'): Promise<void> {
  const { query } = await import("../config/database.js");
  const { SettingsModel } = await import("../models/Settings.js");

  // 1. Obtener uso actual
  try {
    const statsResult = await query(
      "SELECT SUM(file_size) as total_used FROM messages WHERE slot_id = $1",
      [slotId]
    );
    const totalUsed = parseInt(statsResult.rows[0].total_used || "0", 10);

    // 2. Definir límites
    const limitValue = await SettingsModel.get('storage_limit_bytes', undefined, slotId);
    const limit = parseInt(limitValue || String(1024 * 1024 * 1024), 10);

    if (totalUsed + additionalBytes > limit) {
      throw new Error(`Límite de almacenamiento excedido (${Math.round(totalUsed / 1024 / 1024)}MB / ${Math.round(limit / 1024 / 1024)}MB).`);
    }
  } catch (error) {
    throw error;
  }
}

async function optimizeMediaBeforeUpload(tempPath: string, type: string): Promise<{ path: string; mimetype: string }> {
  try {
    const os = await import("os");
    const path = await import("path");

    if (type === 'image') {
      const webpPath = path.join(os.tmpdir(), `opt_${Date.now()}.webp`);
      const { default: ffmpeg } = await import("fluent-ffmpeg");
      const { default: ffmpegPath } = await import("ffmpeg-static");

      if (ffmpegPath) {
        ffmpeg.setFfmpegPath(ffmpegPath);
      }

      return new Promise((resolve) => {
        ffmpeg(tempPath)
          .outputOptions(['-q:v 75', '-vf scale=1200:-1:force_original_aspect_ratio=decrease'])
          .toFormat('webp')
          .on('end', () => resolve({ path: webpPath, mimetype: 'image/webp' }))
          .on('error', (err) => {
            logger.warn("ffmpeg optimization error", err);
            resolve({ path: tempPath, mimetype: 'image/jpeg' });
          })
          .save(webpPath);
      });
    }
  } catch (e) {
    logger.warn("Optimización fallida, subiendo original", e);
  }
  return { path: tempPath, mimetype: '' }; // Sin cambios
}

/**
 * Genera un hash SHA-256 de un archivo o buffer.
 */
function generateFileHash(data: Buffer | string): string {
  const hash = crypto.createHash('sha256');
  if (Buffer.isBuffer(data)) {
    hash.update(data);
  } else {
    hash.update(fs.readFileSync(data));
  }
  return hash.digest('hex');
}

/**
 * @param file Objeto de archivo (compatible con Multer)
 * @param type Tipo de multimedia (image, video, audio, document)
 * @returns Objeto con ruta interna (destination) y tamaño (size)
 */
export async function uploadFileToStorage(
  file: { buffer?: Buffer; path?: string; originalname: string; mimetype: string },
  type: string,
  slotId: string = 'slot-1'
): Promise<{ destination: string; size: number; hash: string }> {
  const provider = R2_ENABLED ? "R2" : "GCS";
  try {
    const fileData = file.buffer || file.path!;
    const fileHash = generateFileHash(fileData);

    // 1. Verificar deduplicación en la base de datos (solo URLs del proveedor activo)
    try {
      const { query } = await import("../config/database.js");
      const existingResult = await query(
        "SELECT media_url, file_size FROM messages WHERE file_hash = $1 AND is_deleted IS NOT TRUE LIMIT 1",
        [fileHash]
      );

      if (existingResult.rows.length > 0) {
        const existing = existingResult.rows[0];
        const reusable =
          R2_ENABLED
            ? !/firebasestorage\.googleapis\.com|googleapis\.com/i.test(String(existing.media_url || ""))
            : !/\.r2\.dev|r2\.cloudflarestorage\.com/i.test(String(existing.media_url || ""));
        if (reusable) {
          logger.info(`Deduplicación activa: usando archivo existente para hash ${fileHash}`);
          return {
            destination: existing.media_url,
            size: parseInt(existing.file_size, 10),
            hash: fileHash,
          };
        }
      }
    } catch (e) {
      logger.warn("Deduplicación fallida (DB error), procediendo con subida", e);
    }

    const safeName = String(file.originalname || "file").replace(/[^a-zA-Z0-9._-]/g, "_");
    const destination = `global/${type}s/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeName}`;

    let size = 0;
    if (file.buffer) {
      size = file.buffer.length;
    } else if (file.path) {
      size = fs.statSync(file.path).size;
    }

    let finalPath = file.path;
    let finalMime = file.mimetype;

    if (file.path) {
      const optimized = await optimizeMediaBeforeUpload(file.path, type);
      if (optimized.path !== file.path) {
        finalPath = optimized.path;
        finalMime = optimized.mimetype;
      }
    }

    if (file.buffer) {
      size = file.buffer.length;
    } else if (finalPath) {
      size = fs.statSync(finalPath).size;
    }

    // Verificar cuota antes de subir
    await checkStorageQuota(size, slotId);

    if (R2_ENABLED) {
      const client = await getR2Client();
      const { PutObjectCommand } = await import("@aws-sdk/client-s3");
      const body = file.buffer || (finalPath ? fs.readFileSync(finalPath) : null);
      if (!body) {
        throw new Error("El archivo no tiene buffer ni ruta local.");
      }
      await client.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET_NAME,
          Key: destination,
          Body: body,
          ContentType: finalMime || file.mimetype || "application/octet-stream",
        })
      );
      if (finalPath && finalPath !== file.path) {
        try { fs.unlinkSync(finalPath); } catch (e) {}
      }
    } else {
      const bucket = await getGcsBucket();
      const blob = bucket.file(destination);
      if (file.buffer) {
        await blob.save(file.buffer, {
          resumable: false,
          contentType: file.mimetype,
        });
      } else if (finalPath) {
        await bucket.upload(finalPath, {
          destination,
          resumable: false,
          metadata: { contentType: finalMime },
        });
        if (finalPath !== file.path) {
          try { fs.unlinkSync(finalPath); } catch (e) {}
        }
      } else {
        throw new Error("El archivo no tiene buffer ni ruta local.");
      }
    }

    logger.info(`Archivo subido a ${provider}: ${destination} (${size} bytes) [Hash: ${fileHash}]`);
    return { destination, size, hash: fileHash };
  } catch (error: any) {
    logger.error(`Error al subir archivo a ${provider}:`, {
      error: error.message,
      stack: error.stack,
      fileName: file.originalname,
      type
    });
    throw error;
  }
}

/**
 * Descarga un archivo privado del bucket por su ruta interna.
 */
export async function downloadFileFromStorage(filePath: string): Promise<Buffer> {
  const trimmed = String(filePath || '').trim();
  if (!trimmed || trimmed.startsWith('http') || trimmed.startsWith('/uploads/')) {
    throw new Error('Ruta de archivo inválida');
  }
  if (R2_ENABLED) {
    const client = await getR2Client();
    const { GetObjectCommand } = await import("@aws-sdk/client-s3");
    const response = await client.send(
      new GetObjectCommand({ Bucket: R2_BUCKET_NAME, Key: trimmed })
    );
    const bytes = await response.Body?.transformToByteArray();
    return Buffer.from(bytes || []);
  }
  const bucket = await getGcsBucket();
  const [data] = await bucket.file(trimmed).download();
  return data;
}

/**
 * Genera la URL para visualizar un archivo.
 * - R2: URL pública del bucket (no caduca).
 * - GCS: URL firmada válida por 7 días.
 */
export async function getSignedUrl(filePath: string): Promise<string> {
  if (!filePath) return "";

  // Si la ruta ya es una URL pública (fallback para compatibilidad), la devolvemos tal cual
  if (filePath.startsWith("http") || filePath.startsWith("/uploads/")) {
    return filePath;
  }

  if (R2_ENABLED) {
    if (R2_PUBLIC_BASE_URL) {
      return getR2PublicUrl(filePath);
    }
    // Sin URL pública configurada, generamos un enlace firmado de 7 días
    try {
      const client = await getR2Client();
      const { GetObjectCommand } = await import("@aws-sdk/client-s3");
      const { getSignedUrl: presign } = await import("@aws-sdk/s3-request-presigner");
      return await presign(
        client,
        new GetObjectCommand({ Bucket: R2_BUCKET_NAME, Key: filePath }),
        { expiresIn: 7 * 24 * 60 * 60 }
      );
    } catch (error) {
      logger.error(`Error al generar URL de R2 para ${filePath}:`, error);
      return "";
    }
  }

  try {
    const cached = urlCache.get(filePath);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.url;
    }

    const bucket = await getGcsBucket();
    const [url] = await bucket.file(filePath).getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    urlCache.set(filePath, { url, expiresAt: Date.now() + CACHE_TTL });
    return url;
  } catch (error) {
    logger.error(`Error al generar URL firmada para ${filePath}:`, error);
    return "";
  }
}

/**
 * Elimina un archivo del almacenamiento.
 */
export async function deleteFileFromStorage(filePath: string): Promise<void> {
  if (!filePath || filePath.startsWith("http") || filePath.startsWith("/uploads/")) {
    return;
  }

  try {
    if (R2_ENABLED) {
      const client = await getR2Client();
      const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
      await client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: filePath }));
      logger.info(`Archivo eliminado de R2: ${filePath}`);
      return;
    }
    const bucket = await getGcsBucket();
    await bucket.file(filePath).delete();
    logger.info(`Archivo eliminado de GCS: ${filePath}`);
  } catch (error) {
    logger.error(`Error al eliminar archivo ${filePath}:`, error);
  }
}
