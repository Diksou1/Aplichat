-- Allow Iconos store IDs (Firestore) and company UUIDs in the same column.
-- Store IDs look like KNpmFDFX3ILXKJ1sI8xD (not UUID).
ALTER TABLE companies
  ALTER COLUMN iconos_company_id TYPE text
  USING iconos_company_id::text;
