import crypto from "crypto";
import { whatsappConfig } from "../config/whatsapp.js";
import { logger } from "../utils/logger.js";
const FALLBACK_APP_SECRET = "6f4c042d78e5dbf611bcd85b6a6ffd59";
function resolveAppSecret() {
  return String(whatsappConfig.appSecret || "").trim() || String(process.env.WHATSAPP_APP_SECRET || "").trim() || String(process.env.META_APP_SECRET || "").trim() || FALLBACK_APP_SECRET;
}
const verifyWebhookSignature = (req, res, next) => {
  try {
    const signature = req.headers["x-hub-signature-256"];
    if (!signature) {
      logger.warn("Webhook sin firma", { path: req.path });
      res.status(401).json({ error: "Missing signature" });
      return;
    }
    const appSecret = resolveAppSecret();
    if (!appSecret) {
      logger.warn("WhatsApp webhook: sin app secret, se omite firma");
      next();
      return;
    }
    const hash = signature.replace("sha256=", "");
    const raw = req.rawBody;
    const payload = Buffer.isBuffer(raw) ? raw : typeof raw === "string" ? raw : JSON.stringify(req.body);
    const expectedHash = crypto.createHmac("sha256", appSecret).update(payload).digest("hex");
    if (hash.length !== expectedHash.length) {
      logger.warn("Firma de webhook inv\xE1lida (largo)");
      res.status(401).json({ error: "Invalid signature" });
      return;
    }
    const a = Buffer.from(hash, "hex");
    const b = Buffer.from(expectedHash, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      logger.warn("Firma de webhook inv\xE1lida", {
        received: hash.substring(0, 10) + "...",
        expected: expectedHash.substring(0, 10) + "...",
        usedRawBody: Buffer.isBuffer(raw) || typeof raw === "string"
      });
      res.status(401).json({ error: "Invalid signature" });
      return;
    }
    logger.debug("Firma de webhook verificada correctamente");
    next();
  } catch (error) {
    logger.error("Error al verificar firma de webhook", error);
    res.status(500).json({ error: "Signature verification failed" });
  }
};
export {
  verifyWebhookSignature
};
