-- Enable required extensions for Hybrid Search (Vector + Marathi/English Keyword + Trigram)
create extension if not exists vector;
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- 1. Documents Registry (Global SHA-256 Deduplication)
create table if not exists public.documents (
    id uuid primary key default gen_random_uuid(),
    sha256_hash text not null unique,
    title text not null,
    source_url text,
    department text default 'General Administration',
    category text default 'GR',
    is_verified boolean not null default false,
    ocr_used boolean not null default false,
    page_count integer not null default 0,
    document_date date,
    upload_date date not null default current_date,
    created_at timestamptz not null default now()
);

alter table public.documents add column if not exists document_date date;

create index if not exists idx_documents_sha256 on public.documents (sha256_hash);
create index if not exists idx_documents_source_url on public.documents (source_url);

-- 2. Page-Aware Document Chunks (768-dim gemini-embedding-001 + 'simple' tsvector)
create table if not exists public.document_chunks (
    id bigserial primary key,
    document_id uuid not null references public.documents(id) on delete cascade,
    page_number integer not null,
    chunk_index integer not null,
    content text not null,
    embedding vector(768) not null,
    -- Use 'simple' config so Devanagari Marathi tokens are preserved without English stemming distortion
    fts tsvector generated always as (to_tsvector('simple', coalesce(content, ''))) stored,
    created_at timestamptz not null default now()
);

create index if not exists idx_chunks_document_id on public.document_chunks (document_id);
create index if not exists idx_chunks_embedding_hnsw on public.document_chunks using hnsw (embedding vector_cosine_ops);
create index if not exists idx_chunks_fts_gin on public.document_chunks using gin (fts);
create index if not exists idx_chunks_content_trgm on public.document_chunks using gin (content gin_trgm_ops);

-- 3. Semantic Query Cache (0-token repeat responses)
create table if not exists public.query_cache (
    id uuid primary key default gen_random_uuid(),
    normalized_query text not null unique,
    query_embedding vector(768) not null,
    answer text not null,
    citations jsonb not null default '[]'::jsonb,
    hit_count integer not null default 1,
    expires_at timestamptz not null default (now() + interval '30 days'),
    created_at timestamptz not null default now()
);

create index if not exists idx_query_cache_embedding on public.query_cache using hnsw (query_embedding vector_cosine_ops);
create index if not exists idx_query_cache_expires on public.query_cache (expires_at);

-- 4. Semantic Cache Lookup RPC (>0.95 cosine similarity)
create or replace function public.match_query_cache(
    query_embedding vector(768),
    similarity_threshold float default 0.95
)
returns table (
    id uuid,
    answer text,
    citations jsonb,
    similarity float
)
language sql
stable
as $$
    select
        qc.id,
        qc.answer,
        qc.citations,
        1 - (qc.query_embedding <=> match_query_cache.query_embedding) as similarity
    from public.query_cache qc
    where qc.expires_at > now()
      and 1 - (qc.query_embedding <=> match_query_cache.query_embedding) >= similarity_threshold
    order by qc.query_embedding <=> match_query_cache.query_embedding
    limit 1;
$$;

-- 5. Hybrid Search RPC (Vector + PostgreSQL FTS combined via Reciprocal Rank Fusion)
create or replace function public.hybrid_search_chunks(
    query_text text,
    query_embedding vector(768),
    match_count integer default 4,
    only_verified boolean default false,
    rrf_k integer default 60,
    filter_document_id uuid default null
)
returns table (
    chunk_id bigint,
    document_id uuid,
    document_title text,
    source_url text,
    department text,
    category text,
    document_date date,
    page_number integer,
    content text,
    rrf_score float
)
language sql
stable
as $$
    with vector_candidates as (
        select
            dc.id,
            row_number() over (order by dc.embedding <=> query_embedding) as vec_rank
        from public.document_chunks dc
        join public.documents d on d.id = dc.document_id
        where (not only_verified or d.is_verified = true)
          and (filter_document_id is null or d.id = filter_document_id)
        order by dc.embedding <=> query_embedding
        limit 20
    ),
    fts_candidates as (
        select
            dc.id,
            row_number() over (
                order by ts_rank_cd(dc.fts, plainto_tsquery('simple', query_text)) desc
            ) as fts_rank
        from public.document_chunks dc
        join public.documents d on d.id = dc.document_id
        where (not only_verified or d.is_verified = true)
          and (filter_document_id is null or d.id = filter_document_id)
          and (
              dc.fts @@ plainto_tsquery('simple', query_text)
              or dc.content ilike '%' || query_text || '%'
          )
        limit 20
    ),
    fused as (
        select
            coalesce(v.id, f.id) as id,
            coalesce(1.0 / (rrf_k + v.vec_rank), 0.0) +
            coalesce(1.0 / (rrf_k + f.fts_rank), 0.0) as score
        from vector_candidates v
        full outer join fts_candidates f on v.id = f.id
    )
    select
        dc.id as chunk_id,
        d.id as document_id,
        d.title as document_title,
        coalesce(d.source_url, '') as source_url,
        d.department,
        d.category,
        d.document_date,
        dc.page_number,
        dc.content,
        -- Gentle recency boost so newer circulars/GRs rank above older superseded ones
        fused.score + coalesce((extract(year from d.document_date) - 2000) * 0.0002, 0.0) as rrf_score
    from fused
    join public.document_chunks dc on dc.id = fused.id
    join public.documents d on d.id = dc.document_id
    order by rrf_score desc
    limit match_count;
$$;
