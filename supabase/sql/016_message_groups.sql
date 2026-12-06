-- =====================================================================
-- 016_message_groups.sql : หมวดหมู่ของ "ชุดข้อความ" ในหน้าร้าน (แบบหมวดแคปชั่น)
-- วิธีใช้: รันหลัง 015 (Supabase → SQL Editor → New query → วาง → Run)
-- รันซ้ำได้ ไม่พัง
--
-- ทำอะไร:
--   shop_messages.group_id : ชุดข้อความอยู่หมวดไหน (ลบหมวด → ข้อความไม่หาย กลายเป็นไม่มีหมวด)
--   หมวดของชุดข้อความเก็บในตาราง groups เหมือนเดิม โดยใช้ kind = 'message' (ไม่ปนกับหมวดไอเดีย/แคปชั่น)
-- =====================================================================

alter table public.shop_messages add column if not exists group_id uuid references public.groups (id) on delete set null;
comment on column public.shop_messages.group_id is 'ชุดข้อความอยู่หมวดไหน (ว่าง = ไม่มีหมวด)';
create index if not exists shop_messages_group_index on public.shop_messages (group_id);

comment on column public.groups.kind is 'ชนิดหมวด: general = ไอเดีย/งาน, caption = แคปชั่นในหน้าร้าน, message = ชุดข้อความในหน้าร้าน';
