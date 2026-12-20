-- تسجيل محادثات مساعد نوى — الملف ده **متطبّقش** على أي مشروع لسه.
-- بيتنفّذ في مشروع Supabase مخصّص لنوى (مش مشروع أي عميل تاني).

create table if not exists public.chat_messages (
  id            bigint generated always as identity primary key,
  session_id    text        not null,
  page          text,
  role          text        not null check (role in ('user', 'assistant')),
  content       text        not null,
  visitor_phone text,
  created_at    timestamptz not null default now()
);

create index if not exists chat_messages_session_idx
  on public.chat_messages (session_id, created_at);

create index if not exists chat_messages_created_idx
  on public.chat_messages (created_at desc);

-- صاحب المتجر بيشوف المحادثة كاملة في صف واحد
create or replace view public.chat_sessions as
select
  session_id,
  min(created_at)                                    as started_at,
  max(created_at)                                    as last_message_at,
  count(*) filter (where role = 'user')              as questions,
  max(visitor_phone)                                 as visitor_phone,
  (array_agg(content order by created_at)
     filter (where role = 'user'))[1]                as first_question
from public.chat_messages
group by session_id;

-- القراءة والكتابة للسيرفر بس (service role). الزوار مايلمسوش الجدول مباشرة.
alter table public.chat_messages enable row level security;
-- مفيش policy للـ anon: كل الوصول من /api/chat بمفتاح service role.
