-- Sheng Ci database seed placeholder.
--
-- Dictionary entries and character metadata are loaded via the idempotent
-- batched ETL uploader in scripts/corpus/seed-supabase.ts so large corpora
-- stay outside SQL migrations and `supabase db reset` always succeeds cleanly.
--
-- Usage:
--   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
--     npx tsx scripts/corpus/seed-supabase.ts \
--     --entries scripts/corpus/dist/entries.jsonl \
--     --characters scripts/corpus/dist/characters.jsonl

select 'Sheng Ci seed is managed by scripts/corpus/seed-supabase.ts' as info;
