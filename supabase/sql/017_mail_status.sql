-- =====================================================================
-- 017_mail_status.sql : ระบบเก็บเมล → ติ๊ก "ใช้แล้ว / ยังไม่ใช้" + วันหมดอายุ
-- วิธีใช้: รันหลัง 006 (Supabase → SQL Editor → New query → วาง → Run)
-- รันซ้ำได้ ไม่พัง
-- =====================================================================

alter table public.mail_sets add column if not exists is_used boolean not null default false;
alter table public.mail_sets add column if not exists expires_on date;

comment on column public.mail_sets.is_used    is 'ใช้งานเมลชุดนี้แล้วหรือยัง';
comment on column public.mail_sets.expires_on is 'วันหมดอายุ (ว่าง = ไม่มีวันหมดอายุ)';
