create extension if not exists vector;

create type document_status as enum (
  'UPLOADING',
  'QUEUED',
  'PROCESSING',
  'READY',
  'FAILED',
  'DELETING'
);

create type message_role as enum ('USER', 'ASSISTANT');

create type message_status as enum ('STREAMING', 'COMPLETE', 'INTERRUPTED', 'FAILED');

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text,
  created_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  original_filename text not null,
  storage_key text not null,
  mime_type text not null,
  file_size bigint not null,
  page_count int,
  status document_status not null default 'QUEUED',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_user_id_created_at_idx on documents(user_id, created_at);

create table if not exists document_pages (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  page_number int not null,
  content text not null,
  unique(document_id, page_number)
);

create table if not exists document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  page_number int not null,
  chunk_index int not null,
  content text not null,
  embedding vector(1536),
  created_at timestamptz not null default now()
);

create index if not exists document_chunks_doc_page_idx on document_chunks(document_id, page_number);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx on conversations(user_id, updated_at);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role message_role not null,
  content text not null,
  status message_status not null default 'COMPLETE',
  created_at timestamptz not null default now()
);

create index if not exists messages_conv_created_idx on messages(conversation_id, created_at);

create table if not exists message_sources (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  chunk_id uuid not null references document_chunks(id) on delete cascade,
  page_number int not null,
  excerpt text not null
);

create table if not exists document_summaries (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  content jsonb not null,
  model text not null,
  created_at timestamptz not null default now()
);

create index if not exists document_summaries_doc_created_idx on document_summaries(document_id, created_at);

create or replace function match_document_chunks(
  p_document_id uuid,
  p_query_embedding vector(1536),
  p_match_count int default 6
)
returns table (
  id uuid,
  page_number int,
  content text
)
language sql
stable
as $$
  select id, page_number, content
  from document_chunks
  where document_id = p_document_id
    and embedding is not null
  order by embedding <=> p_query_embedding
  limit p_match_count;
$$;
