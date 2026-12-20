-- Migration: 017_add_blocked_at
-- Fecha de bloqueo: no guardar ni conservar mensajes desde ese momento.

ALTER TABLE users
ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ;

-- Estimar blocked_at para ya bloqueados: último mensaje del agente, o updated_at
UPDATE users u
SET blocked_at = COALESCE(
  (
    SELECT MAX(m.timestamp)
    FROM messages m
    WHERE m.user_id = u.id
      AND m.sender IN ('human', 'bot')
      AND COALESCE(m.is_deleted, false) = false
  ),
  u.updated_at,
  NOW()
)
WHERE u.is_blocked = true
  AND u.blocked_at IS NULL;

-- Ocultar mensajes recibidos/enviados desde el bloqueo
UPDATE messages m
SET is_deleted = true
FROM users u
WHERE m.user_id = u.id
  AND u.is_blocked = true
  AND u.blocked_at IS NOT NULL
  AND m.timestamp >= u.blocked_at
  AND COALESCE(m.is_deleted, false) = false;
