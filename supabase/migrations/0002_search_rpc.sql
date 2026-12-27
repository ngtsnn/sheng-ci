-- 0002_search_rpc.sql
-- Sheng Ci Epic 1: Multi-mode server search RPC, public health ping,
-- and service-role watchdog stats RPC.

-- ---------------------------------------------------------------------------
-- Internal helper: escape LIKE metacharacters (\, %, _)
-- ---------------------------------------------------------------------------
create or replace function public._escape_like(input text)
returns text
language sql
immutable
parallel safe
as $$
  select replace(replace(replace(coalesce(input, ''), '\', '\\'), '%', '\%'), '_', '\_');
$$;

-- ---------------------------------------------------------------------------
-- Internal helper: detect whether text contains any CJK Han code point
-- Covers Ext-A, BMP Unified, Compatibility, and supplementary-plane Ext-B..I
-- (e.g. 𠮷 U+20BB7 = 134071). Uses ascii() which returns full UTF-8 code points.
-- ---------------------------------------------------------------------------
create or replace function public._contains_han(input text)
returns boolean
language sql
immutable
parallel safe
as $$
  select exists (
    select 1
    from unnest(string_to_array(coalesce(input, ''), null)) as ch
    where ascii(ch) between x'3400'::int and x'4DBF'::int
       or ascii(ch) between x'4E00'::int and x'9FFF'::int
       or ascii(ch) between x'F900'::int and x'FAFF'::int
       or ascii(ch) between x'20000'::int and x'323AF'::int
  );
$$;

-- ---------------------------------------------------------------------------
-- RPC: public.search_dictionary(p_query, p_limit)
-- ---------------------------------------------------------------------------
create or replace function public.search_dictionary(
  p_query text,
  p_limit integer default 20
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_limit integer;
  v_query text;
  v_query_lower text;
  v_query_lower_compact text;
  v_query_folded text;
  v_query_compact text;
  v_pinyin_norm text;
  v_pinyin_compact text;
  v_pinyin_numbered_norm text;
  v_like_raw text;
  v_like_folded text;
  v_like_pinyin text;
  v_like_pinyin_compact text;
  v_like_pinyin_num text;
  v_has_han boolean;
  v_has_vi_diacritics boolean;
  v_has_pinyin_marks boolean;
  v_query_kind text;
  v_top_match_reason text;
  v_items jsonb;
  v_total integer;
begin
  v_limit := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_query := normalize(btrim(coalesce(p_query, '')), NFC);

  if v_query = '' then
    return jsonb_build_object(
      'items', '[]'::jsonb,
      'total', 0,
      'query', '',
      'queryNorm', '',
      'queryKind', 'empty'
    );
  end if;

  v_has_han := public._contains_han(v_query);

  -- Egress guard mirrors client: Han allows length >= 1; Latin/Vietnamese requires >= 2
  if (not v_has_han) and char_length(v_query) < 2 then
    return jsonb_build_object(
      'items', '[]'::jsonb,
      'total', 0,
      'query', v_query,
      'queryNorm', left(public.fold_vi_text(v_query), 80),
      'queryKind', 'empty'
    );
  end if;

  v_query_lower := lower(v_query);
  v_query_lower_compact := regexp_replace(v_query_lower, '\s+', '', 'g');
  v_query_folded := regexp_replace(public.fold_vi_text(v_query), '\s+', ' ', 'g');
  v_query_compact := regexp_replace(v_query_folded, '\s+', '', 'g');

  -- Pinyin normalization: treat u: and ü as u for toneless index lookups;
  -- only map v -> u for Mandarin (l|n)v syllables so Vietnamese words starting with v stay clean.
  v_pinyin_norm := replace(replace(v_query_folded, 'u:', 'u'), 'ü', 'u');
  v_pinyin_norm := regexp_replace(v_pinyin_norm, '(^|[^a-z])([ln])v', '\1\2u', 'g');
  v_pinyin_compact := regexp_replace(v_pinyin_norm, '\s+', '', 'g');

  -- Numbered pinyin normalization preserves ü for matching pinyin_numbered (e.g. "lv3" -> "lü3", "lu:3" -> "lü3")
  v_pinyin_numbered_norm := regexp_replace(v_query_lower, '\s+', ' ', 'g');
  v_pinyin_numbered_norm := replace(v_pinyin_numbered_norm, 'u:', 'ü');
  v_pinyin_numbered_norm := regexp_replace(v_pinyin_numbered_norm, '(^|[^a-z])([ln])v', '\1\2ü', 'g');

  v_like_raw := public._escape_like(v_query);
  v_like_folded := public._escape_like(v_query_folded);
  v_like_pinyin := public._escape_like(v_pinyin_norm);
  v_like_pinyin_compact := public._escape_like(v_pinyin_compact);
  v_like_pinyin_num := public._escape_like(v_pinyin_numbered_norm);

  v_has_vi_diacritics := v_query_lower ~ '[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]';
  v_has_pinyin_marks := v_query_lower ~ '[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]'
    or v_query_lower ~ '[a-zü]+:?[1-5](\s|$)'
    or v_query_lower ~ '(^|[^a-z])[ln]v[e]?([1-5]|\s|$)';

  with candidates as (
    select
      e.id,
      e.simplified,
      e.traditional,
      e.traditional_variants,
      e.pinyin_toned,
      e.pinyin_numbered,
      e.pinyin_toneless,
      e.han_viet,
      e.han_viet_folded,
      e.hsk_level,
      e.frequency_rank,
      e.source,
      e.is_verified,
      e.provenance,
      -- Defense-in-depth alongside DB CHECK constraint (E3 invariant)
      case when e.is_verified then e.verdict else null end as verdict,
      e.senses,
      e.related_ids,
      case
        when e.simplified = v_query or e.traditional = v_query then 'hanzi_exact'
        when v_query = any(e.traditional_variants) then 'hanzi_exact'
        when lower(e.pinyin_toned) = v_query_lower
          or regexp_replace(lower(e.pinyin_toned), '\s+', '', 'g') = v_query_lower_compact
          or e.pinyin_numbered = v_pinyin_numbered_norm
          or e.pinyin_toneless = v_pinyin_norm
          or e.pinyin_compact = v_pinyin_compact then 'pinyin_exact'
        when e.han_viet_folded <> '' and e.han_viet_folded = v_query_folded then 'han_viet_exact'
        when v_has_han and (
          e.simplified like v_like_raw || '%' escape '\'
          or e.traditional like v_like_raw || '%' escape '\'
        ) then 'hanzi_prefix'
        when (not v_has_han) and (
          e.pinyin_toneless like v_like_pinyin || '%' escape '\'
          or e.pinyin_compact like v_like_pinyin_compact || '%' escape '\'
          or e.pinyin_numbered like v_like_pinyin_num || '%' escape '\'
        ) then 'pinyin_prefix'
        when (not v_has_han) and e.han_viet_folded <> ''
          and e.han_viet_folded like v_like_folded || '%' escape '\' then 'han_viet_prefix'
        when v_has_han then 'hanzi_contains'
        when e.definitions_vi_folded like '%' || v_like_folded || '%' escape '\'
          or (char_length(v_query_folded) >= 3 and e.definitions_vi_folded % v_query_folded) then 'vi_definition'
        when e.han_viet_folded <> ''
          and char_length(v_query_folded) >= 3
          and e.han_viet_folded % v_query_folded then 'han_viet_prefix'
        else 'en_definition'
      end as match_reason,
      (
        case
          when e.simplified = v_query or e.traditional = v_query then 1000
          when v_query = any(e.traditional_variants) then 980
          when lower(e.pinyin_toned) = v_query_lower
            or regexp_replace(lower(e.pinyin_toned), '\s+', '', 'g') = v_query_lower_compact then 945
          when e.pinyin_numbered = v_pinyin_numbered_norm then 940
          when e.pinyin_toneless = v_pinyin_norm or e.pinyin_compact = v_pinyin_compact then 920
          when e.han_viet_folded <> '' and e.han_viet_folded = v_query_folded then 900
          when v_has_han and (
            e.simplified like v_like_raw || '%' escape '\'
            or e.traditional like v_like_raw || '%' escape '\'
          ) then 760
          when (not v_has_han) and (
            e.pinyin_toneless like v_like_pinyin || '%' escape '\'
            or e.pinyin_compact like v_like_pinyin_compact || '%' escape '\'
            or e.pinyin_numbered like v_like_pinyin_num || '%' escape '\'
          ) then 720
          when (not v_has_han) and e.han_viet_folded <> ''
            and e.han_viet_folded like v_like_folded || '%' escape '\' then 700
          when v_has_han then 520
          when e.definitions_vi_folded like '%' || v_like_folded || '%' escape '\' then 460
          when char_length(v_query_folded) >= 3 and e.definitions_vi_folded % v_query_folded then 420
          when e.han_viet_folded <> ''
            and char_length(v_query_folded) >= 3
            and e.han_viet_folded % v_query_folded then 380
          else 260
        end
        + case when e.is_verified then 30 else 0 end
        + case when e.hsk_level is not null then (10 - e.hsk_level) * 5 else 0 end
        + case
            when e.frequency_rank is not null then greatest(0, 25 - (e.frequency_rank / 1000))
            else 0
          end
      ) as score
    from public.dictionary_entries as e
    where (
      v_has_han and (
        e.simplified = v_query
        or e.traditional = v_query
        or v_query = any(e.traditional_variants)
        or e.simplified like v_like_raw || '%' escape '\'
        or e.traditional like v_like_raw || '%' escape '\'
        or e.simplified like '%' || v_like_raw || '%' escape '\'
        or e.traditional like '%' || v_like_raw || '%' escape '\'
      )
    ) or (
      (not v_has_han) and (
        (not v_has_vi_diacritics and (
          e.pinyin_toneless like v_like_pinyin || '%' escape '\'
          or e.pinyin_compact like v_like_pinyin_compact || '%' escape '\'
          or e.pinyin_numbered like v_like_pinyin_num || '%' escape '\'
        ))
        or (e.han_viet_folded <> '' and (
          e.han_viet_folded like v_like_folded || '%' escape '\'
          or (char_length(v_query_folded) >= 3 and e.han_viet_folded % v_query_folded)
        ))
        or e.definitions_vi_folded like '%' || v_like_folded || '%' escape '\'
        or (char_length(v_query_folded) >= 3 and e.definitions_vi_folded % v_query_folded)
        or (not v_has_vi_diacritics and (
          e.definitions_en_folded like '%' || v_like_folded || '%' escape '\'
          or (char_length(v_query_folded) >= 3 and e.definitions_en_folded % v_query_folded)
        ))
      )
    )
  ),
  ranked as (
    select
      c.*,
      count(*) over () as total_count
    from candidates as c
    order by
      c.score desc,
      c.is_verified desc,
      coalesce(c.hsk_level, 99) asc,
      coalesce(c.frequency_rank, 9999999) asc,
      char_length(c.simplified) asc,
      c.id asc
    limit v_limit
  )
  select
    coalesce(max(r.total_count), 0)::integer,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'entry', jsonb_build_object(
            'id', r.id,
            'simplified', r.simplified,
            'traditional', r.traditional,
            'traditionalVariants', r.traditional_variants,
            'pinyinToned', r.pinyin_toned,
            'pinyinNumbered', r.pinyin_numbered,
            'pinyinToneless', r.pinyin_toneless,
            'hanViet', r.han_viet,
            'hanVietFolded', r.han_viet_folded,
            'hskLevel', r.hsk_level,
            'frequencyRank', r.frequency_rank,
            'source', r.source,
            'isVerified', r.is_verified,
            'provenance', r.provenance,
            'verdict', r.verdict,
            'senses', r.senses,
            'relatedIds', r.related_ids
          ),
          'matchReason', r.match_reason,
          'score', r.score
        )
        order by
          r.score desc,
          r.is_verified desc,
          coalesce(r.hsk_level, 99) asc,
          coalesce(r.frequency_rank, 9999999) asc,
          char_length(r.simplified) asc,
          r.id asc
      ),
      '[]'::jsonb
    )
  into v_total, v_items
  from ranked as r;

  v_top_match_reason := v_items -> 0 ->> 'matchReason';

  -- Classify query kind using Han check, top match signal, then diacritic heuristic
  if v_has_han then
    v_query_kind := 'hanzi';
  elsif v_top_match_reason in ('pinyin_exact', 'pinyin_prefix') then
    v_query_kind := 'pinyin';
  elsif v_has_vi_diacritics then
    v_query_kind := 'vietnamese';
  elsif v_has_pinyin_marks then
    v_query_kind := 'pinyin';
  elsif v_top_match_reason in ('han_viet_exact', 'han_viet_prefix', 'vi_definition', 'en_definition') then
    v_query_kind := 'vietnamese';
  else
    v_query_kind := 'vietnamese';
  end if;

  -- Exactly 1 anonymous analytics row per eligible server search (PII-free)
  begin
    insert into public.search_analytics (query_norm, query_kind, result_count)
    values (left(v_query_folded, 80), v_query_kind, v_total);
  exception when others then
    -- Never break learner search if telemetry insertion fails
    null;
  end;

  return jsonb_build_object(
    'items', v_items,
    'total', v_total,
    'query', v_query,
    'queryNorm', left(v_query_folded, 80),
    'queryKind', v_query_kind
  );
end;
$$;

comment on function public.search_dictionary(text, integer) is
  'Public multi-mode dictionary search (hanzi, pinyin, Hán-Việt, Vietnamese, English fallback) with egress guard and PII-free analytics.';

revoke execute on function public._escape_like(text) from public, anon, authenticated;
revoke execute on function public._contains_han(text) from public, anon, authenticated;
revoke execute on function public.search_dictionary(text, integer) from public;
grant execute on function public.search_dictionary(text, integer) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RPC: public.health_ping() — public-safe liveness check (no DB internals)
-- ---------------------------------------------------------------------------
create or replace function public.health_ping()
returns jsonb
language sql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select jsonb_build_object(
    'ok', true,
    'entry_count', count(*),
    'verified_count', count(*) filter (where is_verified = true),
    'checked_at', now()
  )
  from public.dictionary_entries;
$$;

revoke execute on function public.health_ping() from public;
grant execute on function public.health_ping() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RPC: public.watchdog_stats() — service_role-only keep-alive, pruning & storage check
-- ---------------------------------------------------------------------------
create or replace function public.watchdog_stats()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_pruned_rows bigint;
  v_entry_count bigint;
  v_verified_count bigint;
  v_character_count bigint;
  v_open_reports_count bigint;
  v_analytics_rows_24h bigint;
begin
  -- Keep free-tier DB storage bounded by retaining 90 days of anonymous search analytics
  delete from public.search_analytics
  where created_at < now() - interval '90 days';
  get diagnostics v_pruned_rows = row_count;

  select
    count(*),
    count(*) filter (where is_verified = true)
  into v_entry_count, v_verified_count
  from public.dictionary_entries;

  select count(*) into v_character_count from public.dictionary_characters;
  select count(*) into v_open_reports_count from public.entry_reports where status = 'open';
  select count(*) into v_analytics_rows_24h
  from public.search_analytics
  where created_at >= now() - interval '24 hours';

  return jsonb_build_object(
    'ok', true,
    'entry_count', v_entry_count,
    'verified_count', v_verified_count,
    'character_count', v_character_count,
    'open_reports_count', v_open_reports_count,
    'analytics_rows_24h', v_analytics_rows_24h,
    'pruned_analytics_rows', v_pruned_rows,
    'db_size_bytes', pg_database_size(current_database()),
    'checked_at', now()
  );
end;
$$;

revoke execute on function public.watchdog_stats() from public, anon, authenticated;
grant execute on function public.watchdog_stats() to service_role;
