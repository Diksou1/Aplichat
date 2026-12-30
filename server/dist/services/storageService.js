import path from "path";
import fs from "fs";
import crypto from "crypto";
import { logger } from "../utils/logger.js";
const R2_ACCOUNT_ID = (process.env.R2_ACCOUNT_ID || "").trim();
const R2_ACCESS_KEY_ID = (process.env.R2_ACCESS_KEY_ID || "").trim();
const R2_SECRET_ACCESS_KEY = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
const R2_BUCKET_NAME = (process.env.R2_BUCKET_NAME || "").trim();
const R2_PUBLIC_BASE_URL = (process.env.R2_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
const R2_ENABLED = Boolean(
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME
);
let r2ClientPromise = null;
async function getR2Client() {
  if (!r2ClientPromise) {
    r2ClientPromise = import("@aws-sdk/client-s3").then(
      ({ S3Client }) => new S3Client({
        region: "auto",
        endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY
        },
        forcePathStyle: true
      })
    );
  }
  return r2ClientPromise;
}
function getR2PublicUrl(key) {
  const safeKey = String(key).split("/").map((segment) => encodeURIComponent(segment)).join("/");
  return `${R2_PUBLIC_BASE_URL}/${safeKey}`;
}
const KEY_FILE_PATH_ROOT = path.join(process.cwd(), "config", "service-account.json");
const KEY_FILE_PATH_SRC = path.join(process.cwd(), "src", "config", "service-account.json");
const GCP_PROJECT_ID = process.env.GCP_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || "cubic-9dfb1";
const BUCKET_NAME = process.env.GCS_BUCKET_NAME || "cubic-9dfb1-crm-media";
let gcsBucketPromise = null;
async function getGcsBucket() {
  if (!gcsBucketPromise) {
    gcsBucketPromise = import("@google-cloud/storage").then(({ Storage }) => {
      let storage;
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
const urlCache = /* @__PURE__ */ new Map();
const CACHE_TTL = 50 * 60 * 1e3;
async function checkStorageQuota(additionalBytes, slotId = "slot-1") {
  const { query } = await import("../config/database.js");
  const { SettingsModel } = await import("../models/Settings.js");
  try {
    const statsResult = await query(
      "SELECT SUM(file_size) as total_used FROM messages WHERE slot_id = $1",
      [slotId]
    );
    const totalUsed = parseInt(statsResult.rows[0].total_used || "0", 10);
    const limitValue = await SettingsModel.get("storage_limit_bytes", void 0, slotId);
    const limit = parseInt(limitValue || String(1024 * 1024 * 1024), 10);
    if (totalUsed + additionalBytes > limit) {
      throw new Error(`L\xEDmite de almacenamiento excedido (${Math.round(totalUsed / 1024 / 1024)}MB / ${Math.round(limit / 1024 / 1024)}MB).`);
    }
  } catch (error) {
    throw error;
  }
}
async function optimizeMediaBeforeUpload(tempPath, type) {
  try {
    const os = await import("os");
    const path2 = await import("path");
    if (type === "image") {
      const webpPath = path2.join(os.tmpdir(), `opt_${Date.now()}.webp`);
      const { default: ffmpeg } = await import("fluent-ffmpeg");
      const { default: ffmpegPath } = await import("ffmpeg-static");
      if (ffmpegPath) {
        ffmpeg.setFfmpegPath(ffmpegPath);
      }
      return new Promise((resolve) => {
        ffmpeg(tempPath).outputOptions(["-q:v 75", "-vf scale=1200:-1:force_original_aspect_ratio=decrease"]).toFormat("webp").on("end", () => resolve({ path: webpPath, mimetype: "image/webp" })).on("error", (err) => {
          logger.warn("ffmpeg optimization error", err);
          resolve({ path: tempPath, mimetype: "image/jpeg" });
        }).save(webpPath);
      });
    }
  } catch (e) {
    logger.warn("Optimizaci\xF3n fallida, subiendo original", e);
  }
  return { path: tempPath, mimetype: "" };
}
function generateFileHash(data) {
  const hash = crypto.createHash("sha256");
  if (Buffer.isBuffer(data)) {
    hash.update(data);
  } else {
    hash.update(fs.readFileSync(data));
  }
  return hash.digest("hex");
}
async function uploadFileToStorage(file, type, slotId = "slot-1") {
  const provider = R2_ENABLED ? "R2" : "GCS";
  try {
    const fileData = file.buffer || file.path;
    const fileHash = generateFileHash(fileData);
    try {
      const { query } = await import("../config/database.js");
      const existingResult = await query(
        "SELECT media_url, file_size FROM messages WHERE file_hash = $1 AND is_deleted IS NOT TRUE LIMIT 1",
        [fileHash]
      );
      if (existingResult.rows.length > 0) {
        const existing = existingResult.rows[0];
        const reusable = R2_ENABLED ? !/firebasestorage\.googleapis\.com|googleapis\.com/i.test(String(existing.media_url || "")) : !/\.r2\.dev|r2\.cloudflarestorage\.com/i.test(String(existing.media_url || ""));
        if (reusable) {
          logger.info(`Deduplicaci\xF3n activa: usando archivo existente para hash ${fileHash}`);
          return {
            destination: existing.media_url,
            size: parseInt(existing.file_size, 10),
            hash: fileHash
          };
        }
      }
    } catch (e) {
      logger.warn("Deduplicaci\xF3n fallida (DB error), procediendo con subida", e);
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
          ContentType: finalMime || file.mimetype || "application/octet-stream"
        })
      );
      if (finalPath && finalPath !== file.path) {
        try {
          fs.unlinkSync(finalPath);
        } catch (e) {
        }
      }
    } else {
      const bucket = await getGcsBucket();
      const blob = bucket.file(destination);
      if (file.buffer) {
        await blob.save(file.buffer, {
          resumable: false,
          contentType: file.mimetype
        });
      } else if (finalPath) {
        await bucket.upload(finalPath, {
          destination,
          resumable: false,
          metadata: { contentType: finalMime }
        });
        if (finalPath !== file.path) {
          try {
            fs.unlinkSync(finalPath);
          } catch (e) {
          }
        }
      } else {
        throw new Error("El archivo no tiene buffer ni ruta local.");
      }
    }
    logger.info(`Archivo subido a ${provider}: ${destination} (${size} bytes) [Hash: ${fileHash}]`);
    return { destination, size, hash: fileHash };
  } catch (error) {
    logger.error(`Error al subir archivo a ${provider}:`, {
      error: error.message,
      stack: error.stack,
      fileName: file.originalname,
      type
    });
    throw error;
  }
}
async function downloadFileFromStorage(filePath) {
  const trimmed = String(filePath || "").trim();
  if (!trimmed || trimmed.startsWith("http") || trimmed.startsWith("/uploads/")) {
    throw new Error("Ruta de archivo inv\xE1lida");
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
async function getSignedUrl(filePath) {
  if (!filePath) return "";
  if (filePath.startsWith("http") || filePath.startsWith("/uploads/")) {
    return filePath;
  }
  if (R2_ENABLED) {
    if (R2_PUBLIC_BASE_URL) {
      return getR2PublicUrl(filePath);
    }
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
      version: "v4",
      action: "read",
      expires: Date.now() + 7 * 24 * 60 * 60 * 1e3
    });
    urlCache.set(filePath, { url, expiresAt: Date.now() + CACHE_TTL });
    return url;
  } catch (error) {
    logger.error(`Error al generar URL firmada para ${filePath}:`, error);
    return "";
  }
}
async function deleteFileFromStorage(filePath) {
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
export {
  R2_ENABLED,
  deleteFileFromStorage,
  downloadFileFromStorage,
  getSignedUrl,
  uploadFileToStorage
};
