-- Collegamento facoltativo a TMDB. Si può ripetere senza danni.
-- Da eseguire PRIMA di pubblicare il backend che usa queste colonne.
ALTER TABLE media
  ADD COLUMN IF NOT EXISTS tmdb_id INTEGER,
  ADD COLUMN IF NOT EXISTS tmdb_type VARCHAR(10);
