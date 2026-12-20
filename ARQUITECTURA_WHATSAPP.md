# 🏗️ ARQUITECTURA: Integración WhatsApp Business API

## 📋 RESUMEN EJECUTIVO

Este documento describe la arquitectura completa para integrar **WhatsApp Business API (Meta Cloud API)** con el CRM existente, manteniendo el frontend intacto y creando un backend robusto y escalable.

---

## 🎯 COMPONENTES DEL SISTEMA

### 1. **Frontend (React - EXISTENTE, NO MODIFICAR)**
- **Ubicación**: `/` (raíz del proyecto)
- **Stack**: React 19 + TypeScript + Vite
- **Función**: Interfaz de usuario para gestionar conversaciones
- **Cambios**: Solo adaptar llamadas API (de mock a endpoints reales)

### 2. **Backend (Node.js + Express - NUEVO)**
- **Ubicación**: `/server/` (nueva carpeta)
- **Stack**: Node.js + Express + TypeScript + PostgreSQL
- **Función**: 
  - API REST para el frontend
  - Webhook handler para WhatsApp
  - Lógica de negocio (bot, horarios, etc.)
  - Integración con Meta Cloud API

### 3. **Base de Datos (PostgreSQL - NUEVO)**
- **Tablas principales**:
  - `users` - Contactos/usuarios de WhatsApp
  - `messages` - Historial de mensajes
  - `message_status` - Estados de mensajes (sent, delivered, read)
  - `conversations` - Conversaciones activas
  - `settings` - Configuración del sistema (horarios, mensajes, etc.)

### 4. **WhatsApp Business API (Meta Cloud API)**
- **Proveedor**: Meta (Facebook)
- **Acceso**: API REST oficial
- **Autenticación**: Access Token + App Secret
- **Webhooks**: Para recibir mensajes y estados

---

## 🔄 FLUJO DE MENSAJES - ARQUITECTURA COMPLETA

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLUJO DE MENSAJES ENTRANTES                  │
└─────────────────────────────────────────────────────────────────┘

1. Usuario envía mensaje por WhatsApp
   ↓
2. Meta Cloud API recibe el mensaje
   ↓
3. Meta envía webhook a nuestro servidor
   POST https://tu-dominio.com/api/webhook/whatsapp
   ↓
4. Backend valida la firma del webhook (seguridad)
   ↓
5. Backend procesa el mensaje:
   - Extrae: phone, message, timestamp, message_id
   - Busca/crea usuario en BD
   - Guarda mensaje en BD
   - Verifica horario de atención
   - Verifica si es primer mensaje (bienvenida)
   ↓
6. Backend decide acción:
   ├─ Si es horario laboral + bot activo → Genera respuesta con IA
   ├─ Si es fuera de horario → Envía mensaje de ausencia
   └─ Si bot desactivado → Notifica al frontend (intervención humana)
   ↓
7. Backend envía respuesta a Meta Cloud API
   POST https://graph.facebook.com/v21.0/{phone-number-id}/messages
   ↓
8. Meta entrega el mensaje al usuario
   ↓
9. Meta envía webhook de estado (sent/delivered/read)
   ↓
10. Backend actualiza estado en BD
   ↓
11. Frontend recibe actualización vía WebSocket o polling
```

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLUJO DE MENSAJES SALIENTES                  │
└─────────────────────────────────────────────────────────────────┘

1. Agente humano escribe mensaje en el frontend
   ↓
2. Frontend envía POST a backend
   POST /api/messages/send
   Body: { phone: "+51987654321", text: "Hola, ¿cómo estás?" }
   ↓
3. Backend valida permisos y datos
   ↓
4. Backend envía a Meta Cloud API
   POST https://graph.facebook.com/v21.0/{phone-number-id}/messages
   ↓
5. Meta Cloud API responde con message_id
   ↓
6. Backend guarda mensaje en BD con estado "sent"
   ↓
7. Backend responde al frontend con éxito
   ↓
8. Meta envía webhook de estado (delivered/read)
   ↓
9. Backend actualiza estado en BD
   ↓
10. Frontend muestra estado actualizado (✓✓ azul)
```

---

## 🗄️ ESQUEMA DE BASE DE DATOS

### Tabla: `users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255),
  email VARCHAR(255),
  status VARCHAR(50) DEFAULT 'Lead', -- Lead, Customer, Active, Churned
  kanban_status VARCHAR(50) DEFAULT 'new', -- new, interested, negotiating, closed
  tags TEXT[], -- Array de tags
  avatar_url TEXT,
  is_bot_enabled BOOLEAN DEFAULT true,
  last_seen TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Tabla: `messages`
```sql
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  whatsapp_message_id VARCHAR(255) UNIQUE, -- ID de Meta
  sender VARCHAR(20) NOT NULL, -- 'user', 'bot', 'human'
  text TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'sent', -- sent, delivered, read, failed
  timestamp TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Tabla: `message_status`
```sql
CREATE TABLE message_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  whatsapp_message_id VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL, -- sent, delivered, read, failed
  timestamp TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Tabla: `settings`
```sql
CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) UNIQUE NOT NULL,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Datos iniciales
INSERT INTO settings (key, value, description) VALUES
  ('welcome_message', '¡Hola! Bienvenido a nuestro servicio. ¿En qué puedo ayudarte?', 'Mensaje de bienvenida'),
  ('away_message', 'Gracias por contactarnos. Estamos fuera de horario. Te responderemos pronto.', 'Mensaje de ausencia'),
  ('business_hours_start', '09:00', 'Hora de inicio de atención'),
  ('business_hours_end', '18:00', 'Hora de fin de atención'),
  ('business_timezone', 'America/Lima', 'Zona horaria'),
  ('bot_enabled', 'true', 'Bot activo por defecto');
```

---

## 🔌 ENDPOINTS DEL BACKEND

### **API REST (Frontend → Backend)**

#### 1. Obtener conversaciones
```
GET /api/conversations
Response: { conversations: BotUser[] }
```

#### 2. Obtener mensajes de una conversación
```
GET /api/conversations/:userId/messages
Response: { messages: ChatMessage[] }
```

#### 3. Enviar mensaje (intervención humana)
```
POST /api/messages/send
Body: { userId: string, text: string }
Response: { message: ChatMessage, success: boolean }
```

#### 4. Actualizar usuario
```
PUT /api/users/:userId
Body: { status?, kanbanStatus?, tags?, isBotEnabled? }
Response: { user: BotUser }
```

#### 5. Obtener estadísticas
```
GET /api/stats
Response: { totalUsers, activeChats, botResolutionRate, newLeadsToday }
```

### **Webhooks (Meta → Backend)**

#### 1. Webhook de verificación (GET)
```
GET /api/webhook/whatsapp
Query: hub.mode, hub.challenge, hub.verify_token
Response: hub.challenge (texto plano)
```

#### 2. Webhook de mensajes (POST)
```
POST /api/webhook/whatsapp
Headers: X-Hub-Signature-256 (firma de seguridad)
Body: Webhook payload de Meta
```

---

## 🔐 SEGURIDAD Y CONFIGURACIÓN

### Variables de Entorno (.env)
```env
# Servidor
PORT=3001
NODE_ENV=development

# Base de Datos
DATABASE_URL=postgresql://user:password@localhost:5432/whatsapp_crm

# WhatsApp Business API (Meta Cloud API)
WHATSAPP_PHONE_NUMBER_ID=123456789012345
WHATSAPP_ACCESS_TOKEN=EAABwzLixnjYBO...
WHATSAPP_APP_SECRET=tu_app_secret_aqui
WHATSAPP_VERIFY_TOKEN=tu_token_secreto_aleatorio
WHATSAPP_API_VERSION=v21.0

# Gemini AI (existente)
GEMINI_API_KEY=tu_gemini_key

# Webhook URL (para configurar en Meta)
WEBHOOK_URL=https://tu-dominio.com/api/webhook/whatsapp
```

### Configuración en Meta (Facebook Developers)
1. **Crear App** en https://developers.facebook.com
2. **Agregar producto** "WhatsApp"
3. **Configurar webhook**:
   - URL: `https://tu-dominio.com/api/webhook/whatsapp`
   - Verify Token: `tu_token_secreto_aleatorio` (debe coincidir con `.env`)
   - Suscribirse a eventos: `messages`, `message_status`
4. **Obtener credenciales**:
   - Phone Number ID
   - Access Token (temporal o permanente)
   - App Secret

---

## 📦 ESTRUCTURA DE CARPETAS (Backend)

```
server/
├── src/
│   ├── config/
│   │   ├── database.ts          # Configuración PostgreSQL
│   │   └── whatsapp.ts          # Configuración Meta API
│   ├── controllers/
│   │   ├── conversations.ts     # CRUD conversaciones
│   │   ├── messages.ts           # Enviar mensajes
│   │   ├── users.ts              # CRUD usuarios
│   │   └── webhook.ts            # Handler de webhooks
│   ├── services/
│   │   ├── whatsappService.ts    # Cliente Meta API
│   │   ├── botService.ts         # Lógica del bot
│   │   └── geminiService.ts      # Integración Gemini (existente)
│   ├── models/
│   │   ├── User.ts               # Modelo de usuario
│   │   ├── Message.ts            # Modelo de mensaje
│   │   └── Settings.ts           # Modelo de configuración
│   ├── routes/
│   │   ├── api.ts                # Rutas API REST
│   │   └── webhook.ts            # Rutas webhook
│   ├── middleware/
│   │   ├── auth.ts               # Autenticación (si aplica)
│   │   └── webhookVerify.ts      # Verificación de firma webhook
│   ├── utils/
│   │   ├── logger.ts             # Logging
│   │   └── validators.ts         # Validaciones
│   └── index.ts                  # Punto de entrada
├── migrations/
│   └── 001_initial_schema.sql    # Migraciones SQL
├── .env.example                   # Ejemplo de variables
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🚀 PLAN DE IMPLEMENTACIÓN (PASO A PASO)

### **FASE 1: Setup Inicial**
1. ✅ Crear estructura de carpetas del backend
2. ✅ Configurar TypeScript y dependencias
3. ✅ Configurar PostgreSQL y crear esquema
4. ✅ Configurar variables de entorno

### **FASE 2: Servicios Base**
5. ✅ Crear cliente de WhatsApp (Meta API)
6. ✅ Crear modelos de base de datos
7. ✅ Implementar servicios de negocio

### **FASE 3: Webhooks**
8. ✅ Implementar webhook de verificación (GET)
9. ✅ Implementar webhook de mensajes (POST)
10. ✅ Validar firma de seguridad

### **FASE 4: Lógica de Bot**
11. ✅ Implementar mensaje de bienvenida
12. ✅ Implementar mensaje de ausencia por horario
13. ✅ Integrar con Gemini para respuestas automáticas

### **FASE 5: API REST**
14. ✅ Endpoints para conversaciones
15. ✅ Endpoint para enviar mensajes
16. ✅ Endpoints para usuarios y estadísticas

### **FASE 6: Integración Frontend**
17. ✅ Adaptar frontend para consumir API real
18. ✅ Implementar WebSocket o polling para actualizaciones en tiempo real

### **FASE 7: Testing y Deploy**
19. ✅ Testing local con ngrok
20. ✅ Configuración en Meta
21. ✅ Deploy a producción

---

## 📝 EJEMPLOS DE PAYLOADS

### Webhook de Mensaje Entrante (Meta → Backend)
```json
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "WHATSAPP_BUSINESS_ACCOUNT_ID",
      "changes": [
        {
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "15550555555",
              "phone_number_id": "123456789012345"
            },
            "contacts": [
              {
                "profile": {
                  "name": "Juan Pérez"
                },
                "wa_id": "51987654321"
              }
            ],
            "messages": [
              {
                "from": "51987654321",
                "id": "wamid.XXX",
                "timestamp": "1699999999",
                "text": {
                  "body": "Hola, necesito ayuda"
                },
                "type": "text"
              }
            ]
          },
          "field": "messages"
        }
      ]
    }
  ]
}
```

### Enviar Mensaje (Backend → Meta)
```json
POST https://graph.facebook.com/v21.0/123456789012345/messages
Headers: {
  "Authorization": "Bearer EAABwzLixnjYBO...",
  "Content-Type": "application/json"
}
Body: {
  "messaging_product": "whatsapp",
  "to": "51987654321",
  "type": "text",
  "text": {
    "body": "¡Hola! Gracias por contactarnos."
  }
}
```

### Respuesta de Meta (al enviar mensaje)
```json
{
  "messaging_product": "whatsapp",
  "contacts": [
    {
      "input": "51987654321",
      "wa_id": "51987654321"
    }
  ],
  "messages": [
    {
      "id": "wamid.XXX"
    }
  ]
}
```

### Webhook de Estado (Meta → Backend)
```json
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "WHATSAPP_BUSINESS_ACCOUNT_ID",
      "changes": [
        {
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "15550555555",
              "phone_number_id": "123456789012345"
            },
            "statuses": [
              {
                "id": "wamid.XXX",
                "status": "delivered",
                "timestamp": "1699999999",
                "recipient_id": "51987654321"
              }
            ]
          },
          "field": "messages"
        }
      ]
    }
  ]
}
```

---

## ✅ CHECKLIST DE CONFIGURACIÓN EN META

- [ ] Crear cuenta en Facebook Developers
- [ ] Crear aplicación nueva
- [ ] Agregar producto "WhatsApp"
- [ ] Obtener Phone Number ID
- [ ] Generar Access Token (temporal para pruebas, permanente para producción)
- [ ] Configurar webhook URL (usar ngrok para desarrollo local)
- [ ] Configurar Verify Token
- [ ] Suscribirse a eventos: `messages`, `message_status`
- [ ] Verificar webhook (debe responder 200 OK)
- [ ] Probar envío de mensaje de prueba desde Meta

---

## 🔍 VALIDACIONES Y SEGURIDAD

1. **Verificación de firma webhook**: Validar `X-Hub-Signature-256` usando App Secret
2. **Validación de datos**: Verificar formato de teléfono, contenido de mensajes
3. **Rate limiting**: Limitar requests por minuto
4. **Logging**: Registrar todos los eventos importantes
5. **Error handling**: Manejar errores de API de Meta gracefully

---

## 📚 RECURSOS OFICIALES

- **Documentación Meta Cloud API**: https://developers.facebook.com/docs/whatsapp/cloud-api
- **Guía de Webhooks**: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks
- **Referencia de API**: https://developers.facebook.com/docs/whatsapp/cloud-api/reference

---

**¿Procedo con la implementación paso a paso?**

