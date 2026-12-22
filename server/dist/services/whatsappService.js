import axios from 'axios';
import { whatsappConfig, META_API_BASE_URL } from '../config/whatsapp.js';
import { logger } from '../utils/logger.js';
import { normalizePhoneNumber, isValidPhoneNumber, isValidMessage } from '../utils/validators.js';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import { getWhatsAppRuntimeConfig } from './whatsappConfigService.js';
class WhatsAppService {
    client;
    phoneNumberId;
    constructor() {
        this.phoneNumberId = whatsappConfig.phoneNumberId;
        this.client = axios.create({
            baseURL: META_API_BASE_URL,
            headers: {
                'Authorization': `Bearer ${whatsappConfig.accessToken}`,
                'Content-Type': 'application/json',
            },
            timeout: 120000, // 2 min: subida de video/audio a Meta puede tardar
        });
        // Interceptor para logging
        this.client.interceptors.request.use((config) => {
            logger.debug('Enviando request a Meta API', {
                url: config.url,
                method: config.method,
            });
            return config;
        }, (error) => {
            logger.error('Error en request a Meta API', error);
            return Promise.reject(error);
        });
        this.client.interceptors.response.use((response) => {
            logger.debug('Respuesta de Meta API', {
                status: response.status,
                url: response.config.url,
            });
            return response;
        }, (error) => {
            logger.error('Error en respuesta de Meta API', {
                status: error.response?.status,
                data: error.response?.data,
                url: error.config?.url,
            });
            return Promise.reject(error);
        });
    }
    /**
     * Envía un mensaje de texto a un número de WhatsApp
     * @param to Número de teléfono (formato: 51987654321)
     * @param text Texto del mensaje
     * @returns ID del mensaje enviado
     */
    async sendTextMessage(to, text) {
        // Validaciones
        const normalizedPhone = normalizePhoneNumber(to);
        if (!isValidPhoneNumber(normalizedPhone)) {
            throw new Error(`Número de teléfono inválido: ${to}`);
        }
        if (!isValidMessage(text)) {
            throw new Error('El mensaje debe tener entre 1 y 4096 caracteres');
        }
        try {
            const url = `/${this.phoneNumberId}/messages`;
            const payload = {
                messaging_product: 'whatsapp',
                to: normalizedPhone,
                type: 'text',
                text: {
                    body: text,
                },
            };
            logger.info('Enviando mensaje de texto', { to: normalizedPhone, textLength: text.length });
            const response = await this.client.post(url, payload);
            const messageId = response.data.messages[0]?.id;
            if (!messageId) {
                throw new Error('No se recibió message_id de Meta API');
            }
            logger.info('Mensaje enviado exitosamente', { messageId, to: normalizedPhone });
            return messageId;
        }
        catch (error) {
            logger.error('Error al enviar mensaje', {
                to: normalizedPhone,
                error: error.response?.data || error.message,
            });
            throw new Error(`Error al enviar mensaje: ${error.response?.data?.error?.message || error.message}`);
        }
    }
    /**
     * Obtiene información de un número de teléfono
     * @param phoneNumber Número de teléfono
     * @returns Información del contacto
     */
    async getPhoneNumberInfo(phoneNumber) {
        const normalizedPhone = normalizePhoneNumber(phoneNumber);
        try {
            const url = `/${normalizedPhone}`;
            const response = await this.client.get(url);
            return response.data;
        }
        catch (error) {
            logger.error('Error al obtener información del número', {
                phoneNumber: normalizedPhone,
                error: error.response?.data || error.message,
            });
            throw error;
        }
    }
    /**
     * Verifica el estado de un mensaje
     * @param messageId ID del mensaje
     * @returns Estado del mensaje
     */
    async getMessageStatus(messageId) {
        try {
            // Nota: Meta no tiene un endpoint directo para esto,
            // los estados llegan vía webhook
            logger.debug('Consultando estado de mensaje', { messageId });
            // Esta función es principalmente para logging
            // Los estados reales se reciben vía webhook
            return null;
        }
        catch (error) {
            logger.error('Error al consultar estado', { messageId, error: error.message });
            return null;
        }
    }
    /**
     * Marca un mensaje como leído (opcional, para futuras implementaciones)
     * @param messageId ID del mensaje
     */
    async markAsRead(messageId) {
        try {
            const url = `/${this.phoneNumberId}/messages`;
            const payload = {
                messaging_product: 'whatsapp',
                status: 'read',
                message_id: messageId,
            };
            await this.client.post(url, payload);
            logger.info('Mensaje marcado como leído', { messageId });
        }
        catch (error) {
            logger.error('Error al marcar mensaje como leído', {
                messageId,
                error: error.response?.data || error.message,
            });
            throw error;
        }
    }
    /**
     * Envía un mensaje multimedia (imagen, video, audio, documento)
     * @param to Número de teléfono
     * @param type Tipo de media
     * @param mediaIdOrUrl ID de media en Meta o URL directa
     * @param caption Pie de foto/video (opcional)
     */
    async sendMediaMessage(to, type, mediaIdOrUrl, caption) {
        const normalizedPhone = normalizePhoneNumber(to);
        // Meta no puede descargar URLs localhost; solo aceptar media_id o URLs públicas
        if (mediaIdOrUrl.startsWith('http') && (mediaIdOrUrl.includes('localhost') || mediaIdOrUrl.includes('127.0.0.1'))) {
            throw new Error('No se puede enviar media con URL localhost a WhatsApp. Sube el archivo a Meta primero (processLocalhostMedia).');
        }
        try {
            const url = `/${this.phoneNumberId}/messages`;
            const isUrl = mediaIdOrUrl.startsWith('http');
            const payload = {
                messaging_product: 'whatsapp',
                to: normalizedPhone,
                type: type === 'audio' ? 'audio' : type, // Meta usa 'audio' en el payload de mensaje incluso para notas de voz
                [type]: isUrl ? { link: mediaIdOrUrl } : { id: mediaIdOrUrl },
            };
            if (caption && (type === 'image' || type === 'video' || type === 'document')) {
                payload[type].caption = caption;
            }
            logger.info(`Enviando mensaje multimedia (${type})`, { to: normalizedPhone, isUrl });
            const response = await this.client.post(url, payload);
            logger.info('Respuesta de envío multimedia Meta:', response.data);
            return response.data.messages[0]?.id;
        }
        catch (error) {
            logger.error(`Error al enviar multimedia (${type})`, {
                to: normalizedPhone,
                error: error.response?.data || error.message,
            });
            throw new Error(`Error al enviar multimedia: ${error.response?.data?.error?.message || error.message}`);
        }
    }
    /**
     * Sube un archivo a Meta para obtener un media_id
     * @param filePath Ruta local del archivo
     * @param type Tipo de media según Meta (audio, image, video, document, sticker)
     * @param mimeType MIME type real del archivo
     */
    async uploadMedia(filePath, type, mimeType) {
        try {
            const url = `/${this.phoneNumberId}/media`;
            const form = new FormData();
            form.append('messaging_product', 'whatsapp');
            // Meta es muy estricto con el MIME type limpio para audios
            let cleanMime = mimeType.split(';')[0].trim();
            // Forzar MIME compatible si detectamos formatos del browser
            if (type === 'audio' || type === 'voice') {
                if (cleanMime.includes('mp4') || cleanMime.includes('m4r') || cleanMime.includes('m4a')) {
                    cleanMime = 'audio/mp4';
                }
                else if (cleanMime.includes('mpeg') || cleanMime.includes('mp3')) {
                    cleanMime = 'audio/mpeg';
                }
                else if (cleanMime.includes('ogg') || cleanMime.includes('opus')) {
                    cleanMime = 'audio/ogg';
                }
                else if (cleanMime.includes('webm')) {
                    // Si el browser mandó webm y no hemos convertido, intentamos que Meta lo acepte como audio plano
                    cleanMime = 'audio/ogg';
                }
            }
            // Adjuntar archivo con metadatos de nombre y tipo
            const fileExt = cleanMime === 'audio/mp4' ? 'm4a' : (cleanMime === 'audio/mpeg' ? 'mp3' : (cleanMime === 'audio/ogg' ? 'ogg' : 'bin'));
            form.append('file', fs.createReadStream(filePath), {
                filename: path.basename(filePath).includes('.') ? path.basename(filePath) : `${path.basename(filePath)}.${fileExt}`,
                contentType: cleanMime,
            });
            // PUNTO CRÍTICO: Meta espera el MIME TYPE real en el campo 'type' al subir, no la categoría.
            form.append('type', cleanMime);
            const response = await this.client.post(url, form, {
                headers: {
                    ...form.getHeaders(),
                },
            });
            const mediaId = response.data.id;
            logger.info('Upload a Meta exitoso', { mediaId, type, cleanMime });
            // DIAGNÓSTICO (Punto 4 de tu sugerencia): Verificar qué vió Meta realmente
            try {
                const info = await this.client.get(`/${mediaId}`);
                logger.info('Diagnóstico de Media en Meta:', {
                    id: info.data.id,
                    mime_type: info.data.mime_type,
                    file_size: info.data.file_size,
                    sha256: info.data.sha256
                });
            }
            catch (diagError) {
                logger.warn('No se pudo obtener diagnóstico inmediato de media', diagError);
            }
            return mediaId;
        }
        catch (error) {
            const metaError = error.response?.data?.error?.message || error.message;
            logger.error('Error al subir media a Meta', {
                errorMessage: metaError,
                fullError: error.response?.data,
                type,
                mime: mimeType,
            });
            throw new Error(`WhatsApp Media Error: ${metaError}`);
        }
    }
    /**
     * Descarga un archivo multimedia desde Meta
     * @param mediaId ID de media
     * @param fileName Nombre sugerido para el archivo
     */
    async downloadMedia(mediaId, fileName) {
        try {
            // 1. Obtener la URL de descarga
            const infoResponse = await this.client.get(`/${mediaId}`);
            const downloadUrl = infoResponse.data.url;
            // 2. Descargar el archivo
            const downloadResponse = await axios.get(downloadUrl, {
                headers: {
                    'Authorization': `Bearer ${whatsappConfig.accessToken}`,
                },
                responseType: 'arraybuffer',
            });
            // 3. Guardar localmente
            const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
            if (!fs.existsSync(uploadsDir)) {
                fs.mkdirSync(uploadsDir, { recursive: true });
            }
            const filePath = path.join(uploadsDir, `${Date.now()}_${fileName}`);
            fs.writeFileSync(filePath, downloadResponse.data);
            // Retornar URL relativa para el frontend
            const relativeUrl = `/uploads/${path.basename(filePath)}`;
            logger.info('Multimedia descargado y guardado', { mediaId, relativeUrl });
            return relativeUrl;
        }
        catch (error) {
            logger.error('Error al descargar multimedia de Meta', {
                mediaId,
                error: error.response?.data || error.message,
            });
            throw error;
        }
    }
    /**
     * Envía un mensaje interactivo (botones, listas, catálogo)
     * @param to Número de teléfono
     * @param interactive Objeto interactivo según Meta API
     */
    async sendInteractiveMessage(to, interactive) {
        const normalizedPhone = normalizePhoneNumber(to);
        try {
            const url = `/${this.phoneNumberId}/messages`;
            const payload = {
                messaging_product: 'whatsapp',
                to: normalizedPhone,
                type: 'interactive',
                interactive,
            };
            logger.info('Solicitando envío de mensaje interactivo a Meta', {
                to: normalizedPhone,
                type: interactive.type,
                buttonCount: interactive.action?.buttons?.length,
                hasBody: !!interactive.body?.text
            });
            const response = await this.client.post(url, payload);
            logger.info('Respuesta exitosa de Meta para mensaje interactivo', { messageId: response.data.messages[0]?.id });
            return response.data.messages[0]?.id;
        }
        catch (error) {
            const errorData = error.response?.data || error.message;
            logger.error('Error al enviar mensaje interactivo a Meta', {
                to: normalizedPhone,
                error: errorData,
                payload: JSON.stringify(interactive).substring(0, 500) // Log parcial del payload para debug
            });
            throw new Error(`Error Meta API: ${errorData.error?.message || error.message}`);
        }
    }
    /**
     * Obtiene detalles del número de teléfono (nombre verificado, etc)
     */
    async getPhoneNumberDetails() {
        try {
            const response = await this.client.get(`/${this.phoneNumberId}`);
            return response.data;
        }
        catch (error) {
            logger.error('Error al obtener detalles del teléfono:', error.response?.data || error.message);
            throw error;
        }
    }
    /**
     * Obtiene el perfil de negocio de WhatsApp
     */
    async getBusinessProfile() {
        try {
            const url = `/${this.phoneNumberId}/whatsapp_business_profile`;
            const params = {
                fields: 'about,address,description,email,profile_picture_url,websites,vertical'
            };
            const response = await this.client.get(url, { params });
            return response.data;
        }
        catch (error) {
            logger.error('Error al obtener perfil de negocio:', error.response?.data || error.message);
            throw error;
        }
    }
    /**
     * Envía un mensaje basado en una plantilla (Template) de WhatsApp
     * Útil para iniciar conversaciones fuera de la ventana de 24 horas.
     * @param to Número de teléfono
     * @param templateName Nombre de la plantilla (ej: 'hello_world')
     * @param languageCode Código de idioma (ej: 'en_US' o 'es')
     * @param components Componentes variables (opcional)
     */
    async sendTemplateMessage(to, templateName, languageCode = 'es', components = []) {
        const normalizedPhone = normalizePhoneNumber(to);
        try {
            const url = `/${this.phoneNumberId}/messages`;
            const payload = {
                messaging_product: 'whatsapp',
                to: normalizedPhone,
                type: 'template',
                template: {
                    name: templateName,
                    language: {
                        code: languageCode,
                    },
                    components: components.length > 0 ? components : undefined
                },
            };
            logger.info('Enviando plantilla de WhatsApp', { to: normalizedPhone, template: templateName });
            const response = await this.client.post(url, payload);
            const messageId = response.data.messages[0]?.id;
            if (!messageId) {
                throw new Error('No se recibió message_id de Meta API');
            }
            return messageId;
        }
        catch (error) {
            logger.error('Error al enviar plantilla', {
                to: normalizedPhone,
                error: error.response?.data || error.message,
            });
            throw new Error(`Error al enviar plantilla: ${error.response?.data?.error?.message || error.message}`);
        }
    }
}
// Exportar instancia singleton
export const whatsappService = new WhatsAppService();
/** Instancia WhatsApp con credenciales del tenant (Settings/ENV). */
export async function getWhatsAppService(companyId, slotId = 'slot-1') {
    const cfg = await getWhatsAppRuntimeConfig(companyId || undefined, slotId);
    if (!cfg.phoneNumberId || !cfg.accessToken) {
        throw new Error('WhatsApp no configurado para este slot');
    }
    const svc = new WhatsAppService();
    svc.phoneNumberId = cfg.phoneNumberId;
    const client = svc.client;
    if (client?.defaults) {
        client.defaults.headers = client.defaults.headers || {};
        client.defaults.headers['Authorization'] = `Bearer ${cfg.accessToken}`;
        if (cfg.apiVersion) {
            client.defaults.baseURL = `https://graph.facebook.com/${cfg.apiVersion}`;
        }
    }
    return svc;
}
//# sourceMappingURL=whatsappService.js.map