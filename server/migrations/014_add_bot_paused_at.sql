-- Migration: 014_add_bot_paused_at
-- Marca cuándo un agente pausó el bot manualmente (auto-reanuda tras 1 hora).

ALTER TABLE users
ADD COLUMN IF NOT EXISTS bot_paused_at TIMESTAMPTZ;

-- Reactivar contactos con pausa automática antigua (sin pausa manual registrada)
UPDATE users
SET is_bot_enabled = true, bot_paused_at = NULL
WHERE is_blocked = false
  AND bot_paused_at IS NULL
  AND is_bot_enabled = false;
