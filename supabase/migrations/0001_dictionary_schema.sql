-- 0001_dictionary_schema.sql
-- Sheng Ci Epic 1: Dictionary corpus, character metadata, learner reports,
-- and PII-free search analytics.
--
-- Design constraints:
--   - Natural entry key: simplified|traditional|pinyin_numbered (NFC, lowercased)
--     so homographs (行 xíng vs 行 háng, 长 cháng vs 长 zhǎng) never conflate.
--   - E3 invariant enforced in Postgres: unverified entries may NEVER carry a verdict.
--   - PII-free by schema: search_analytics has no user_id, session_id, or ip_address.
--   - Strict RLS on every table; anonymous public read-only for dictionary tables.

-- ---------------------------------------------------------------------------
-- Extensions (installed into dedicated `extensions` schema for Supabase parity)
-- ---------------------------------------------------------------------------
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Deterministic Vietnamese diacritic-folding helper (immutable for indexing)
-- ---------------------------------------------------------------------------
-- Note: assumes `unaccent` is installed in the `extensions` schema above.
-- Explicitly maps đ/Đ -> d because standard Postgres unaccent rules do not
-- always fold Vietnamese barred D.
create or replace function public.fold_vi_text(input text)
returns text
language sql
immutable
parallel safe
set search_path = public, extensions, pg_temp
as $$
  select lower(
    replace(
      replace(
        extensions.unaccent(
          'extensions.unaccent'::regdictionary,
          normalize(coalesce(input, ''), NFC)
        ),
        'đ',
        'd'
      ),
      'Đ',
      'd'
    )
  );
$$;

comment on function public.fold_vi_text(text) is
  'NFC-normalizes, strips diacritics via extensions.unaccent, maps đ/Đ->d, and lowercases for deterministic Vietnamese indexing and search.';

-- ---------------------------------------------------------------------------
-- Table: public.dictionary_entries
-- ---------------------------------------------------------------------------
create table if not exists public.dictionary_entries (
  -- Natural key: normalized `simplified|traditional|pinyin_numbered`
  id text primary key check (char_length(btrim(id)) > 0),

  simplified text not null check (char_length(simplified) > 0),
  traditional text not null check (char_length(traditional) > 0),
  traditional_variants text[] not null default '{}',

  pinyin_toned text not null check (char_length(pinyin_toned) > 0),
  pinyin_numbered text not null check (char_length(pinyin_numbered) > 0),
  pinyin_toneless text not null check (char_length(pinyin_toneless) > 0),
  -- Space-free lowercase ASCII toneless pinyin (e.g. "nihao", "xuesheng", "luyou")
  pinyin_compact text not null check (char_length(pinyin_compact) > 0),

  han_viet text not null default '',
  han_viet_folded text not null default '',

  hsk_level smallint check (hsk_level is null or hsk_level between 1 and 9),
  -- Ranking signal only — never displayed in the learner UI
  frequency_rank integer check (frequency_rank is null or frequency_rank > 0),

  source text not null check (source in ('hsk_bundled', 'cedict', 'cvdict', 'curated')),
  is_verified boolean not null default false,
  provenance jsonb not null default '{}'::jsonb,
  verdict jsonb,

  senses jsonb not null default '[]'::jsonb,
  -- Precomputed folded definition text for fast trigram/substring search
  definitions_vi_folded text not null default '',
  definitions_en_folded text not null default '',

  related_ids text[] not null default '{}',
  updated_at timestamptz not null default now(),

  -- E3 invariant: unverified entries must NEVER hold a verdict payload
  constraint chk_dictionary_entries_e3_verdict
    check (is_verified = true or verdict is null),
  constraint chk_dictionary_entries_provenance_obj
    check (jsonb_typeof(provenance) = 'object'),
  constraint chk_dictionary_entries_verdict_obj
    check (verdict is null or jsonb_typeof(verdict) = 'object'),
  constraint chk_dictionary_entries_senses_array
    check (jsonb_typeof(senses) = 'array')
);

comment on table public.dictionary_entries is
  'Sheng Ci dictionary corpus keyed on simplified|traditional|pinyin_numbered.';
comment on column public.dictionary_entries.verdict is
  'Curated Vietnamese-learner verdict metadata. Enforced NULL whenever is_verified = false (E3 invariant).';
comment on column public.dictionary_entries.frequency_rank is
  'Internal search ranking metadata only; never rendered in the UI.';

-- ---------------------------------------------------------------------------
-- Table: public.dictionary_characters
-- ---------------------------------------------------------------------------
create table if not exists public.dictionary_characters (
  -- Single Unicode code point; Postgres UTF-8 char_length('𠮷') = 1 (Ext-B safe)
  char text primary key check (char_length(char) = 1),
  code_point_hex text not null check (code_point_hex ~ '^U\+[0-9A-F]{4,6}$'),

  han_viet_readings text[] not null default '{}',
  pinyin_readings text[] not null default '{}',

  radical text not null check (char_length(radical) > 0),
  radical_number smallint check (radical_number is null or radical_number between 1 and 214),
  stroke_count smallint not null check (stroke_count > 0),

  components text[] not null default '{}',
  decomposition text,

  hsk_level smallint check (hsk_level is null or hsk_level between 1 and 9),
  hsk_skill text check (hsk_skill is null or hsk_skill in ('writing', 'recognition')),

  stroke_data jsonb,
  is_verified boolean not null default false,
  provenance jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),

  constraint chk_dictionary_characters_provenance_obj
    check (jsonb_typeof(provenance) = 'object')
);

comment on table public.dictionary_characters is
  'Single-code-point hanzi metadata (Unihan + HSK 3.0 + optional stroke order data).';

-- ---------------------------------------------------------------------------
-- Table: public.entry_reports
-- ---------------------------------------------------------------------------
create table if not exists public.entry_reports (
  id uuid primary key default gen_random_uuid(),
  entry_id text not null references public.dictionary_entries(id) on delete cascade,
  category text not null check (category in ('definition_vi', 'han_viet', 'pinyin', 'verdict', 'other')),
  note text check (note is null or (char_length(btrim(note)) > 0 and char_length(note) <= 1000)),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

comment on table public.entry_reports is
  'Anonymous learner-submitted error reports for dictionary entries. Public INSERT only.';

-- ---------------------------------------------------------------------------
-- Table: public.search_analytics (PII-FREE BY SCHEMA)
-- ---------------------------------------------------------------------------
-- Intentionally omits user_id, session_id, ip_address, or any device identifier.
create table if not exists public.search_analytics (
  id bigint generated always as identity primary key,
  query_norm text not null check (char_length(query_norm) between 1 and 80),
  query_kind text not null check (query_kind in ('hanzi', 'pinyin', 'vietnamese', 'empty')),
  result_count integer not null check (result_count >= 0),
  created_at timestamptz not null default now()
);

comment on table public.search_analytics is
  'PII-free aggregate search demand telemetry written exclusively by search_dictionary() SECURITY DEFINER RPC.';

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
-- Prefix B-tree indexes (text_pattern_ops works across non-C locales)
create index if not exists idx_dict_entries_simplified_prefix
  on public.dictionary_entries (simplified text_pattern_ops);
create index if not exists idx_dict_entries_traditional_prefix
  on public.dictionary_entries (traditional text_pattern_ops);
create index if not exists idx_dict_entries_pinyin_toneless_prefix
  on public.dictionary_entries (pinyin_toneless text_pattern_ops);
create index if not exists idx_dict_entries_pinyin_compact_prefix
  on public.dictionary_entries (pinyin_compact text_pattern_ops);
create index if not exists idx_dict_entries_pinyin_numbered_prefix
  on public.dictionary_entries (pinyin_numbered text_pattern_ops);
create index if not exists idx_dict_entries_han_viet_folded_prefix
  on public.dictionary_entries (han_viet_folded text_pattern_ops);

-- GIN trigram indexes for substring / fuzzy search
create index if not exists idx_dict_entries_simplified_trgm
  on public.dictionary_entries using gin (simplified extensions.gin_trgm_ops);
create index if not exists idx_dict_entries_traditional_trgm
  on public.dictionary_entries using gin (traditional extensions.gin_trgm_ops);
create index if not exists idx_dict_entries_definitions_vi_trgm
  on public.dictionary_entries using gin (definitions_vi_folded extensions.gin_trgm_ops);
create index if not exists idx_dict_entries_definitions_en_trgm
  on public.dictionary_entries using gin (definitions_en_folded extensions.gin_trgm_ops);
create index if not exists idx_dict_entries_han_viet_trgm
  on public.dictionary_entries using gin (han_viet_folded extensions.gin_trgm_ops);

-- Variant array membership lookup
create index if not exists idx_dict_entries_trad_variants
  on public.dictionary_entries using gin (traditional_variants);

-- Filter & operational indexes
create index if not exists idx_dict_entries_hsk_level
  on public.dictionary_entries (hsk_level)
  where hsk_level is not null;
create index if not exists idx_dict_entries_verified
  on public.dictionary_entries (is_verified);

create index if not exists idx_dict_chars_hsk_level
  on public.dictionary_characters (hsk_level)
  where hsk_level is not null;

create index if not exists idx_entry_reports_entry_id
  on public.entry_reports (entry_id);
create index if not exists idx_entry_reports_status_created
  on public.entry_reports (status, created_at desc);

create index if not exists idx_search_analytics_created_at
  on public.search_analytics (created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security (strict defaults on all 4 tables)
-- ---------------------------------------------------------------------------
alter table public.dictionary_entries enable row level security;
alter table public.dictionary_characters enable row level security;
alter table public.entry_reports enable row level security;
alter table public.search_analytics enable row level security;

-- Revoke broad defaults, then grant minimal privileges per table
revoke all on public.dictionary_entries from anon, authenticated;
revoke all on public.dictionary_characters from anon, authenticated;
revoke all on public.entry_reports from anon, authenticated;
revoke all on public.search_analytics from anon, authenticated;

grant select on public.dictionary_entries to anon, authenticated;
grant select on public.dictionary_characters to anon, authenticated;
grant insert (entry_id, category, note, status) on public.entry_reports to anon, authenticated;

-- Public read-only dictionary corpus (no public writes)
drop policy if exists "dictionary_entries_public_read" on public.dictionary_entries;
create policy "dictionary_entries_public_read"
  on public.dictionary_entries
  for select
  to anon, authenticated
  using (true);

drop policy if exists "dictionary_characters_public_read" on public.dictionary_characters;
create policy "dictionary_characters_public_read"
  on public.dictionary_characters
  for select
  to anon, authenticated
  using (true);

-- Anonymous public report submission only (must start in 'open' status)
drop policy if exists "entry_reports_public_insert_open" on public.entry_reports;
create policy "entry_reports_public_insert_open"
  on public.entry_reports
  for insert
  to anon, authenticated
  with check (status = 'open');

-- search_analytics intentionally has NO public policies; writes happen solely
-- inside the search_dictionary() SECURITY DEFINER RPC.
