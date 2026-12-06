// =====================================================================
// GroupGrid : ตารางการ์ดหมวด (มีภาพปก) สำหรับหน้า "เลือกหมวดก่อน แล้วกดเข้า"
//   การ์ด "ทั้งหมด" → การ์ดแต่ละหมวด → "ไม่มีหมวด" (ถ้ามีของไม่มีหมวด) → "+ หมวดใหม่"
// ใช้ในหน้าไอเดีย และแท็บชุดข้อความของร้าน
// =====================================================================
import { Layers, Plus } from 'lucide-react'
import { GroupCard } from './GroupCard'
import type { Group } from './groupTypes'

/** ค่าพิเศษที่ส่งให้ onSelect */
export const ALL_GROUPS = 'all'
export const NO_GROUP = 'none'

interface GroupGridProps {
  groups: Group[]
  /** จำนวนของในแต่ละหมวด (key = id หมวด / 'none') */
  countByGroup: Map<string, number>
  totalCount: number
  /** คำนับ เช่น "ไอเดีย" / "ชุด" */
  countWord: string
  onSelect: (key: string) => void
  onNewGroup: () => void
  /** การ์ดที่เลือกอยู่ (ใส่มา = มีวงแหวนรอบการ์ดนั้น) */
  selectedKey?: string | null
}

/** วงแหวนรอบการ์ดที่เลือกอยู่ */
const SELECTED_RING = 'ring-2 ring-wine ring-offset-2 ring-offset-cream'

const smallCardClass =
  'flex min-h-[150px] flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] border-line text-center transition hover:-translate-y-0.5 hover:border-pink'

export function GroupGrid({ groups, countByGroup, totalCount, countWord, onSelect, onNewGroup, selectedKey }: GroupGridProps) {
  const noGroupCount = countByGroup.get(NO_GROUP) ?? 0
  const ring = (key: string) => (selectedKey === key ? SELECTED_RING : '')
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      <button type="button" onClick={() => onSelect(ALL_GROUPS)} className={`${smallCardClass} bg-blush/40 ${ring(ALL_GROUPS)}`}>
        <Layers size={24} className="text-wine" aria-hidden="true" />
        <span className="font-cute text-[15px] text-ink">ทั้งหมด</span>
        <span className="font-typewriter text-xs text-soft">
          {totalCount} {countWord}
        </span>
      </button>
      {groups.map((group) => (
        <div key={group.id} className={`rounded-2xl transition ${ring(group.id)}`}>
          <GroupCard group={group} countText={`${countByGroup.get(group.id) ?? 0} ${countWord}`} onClick={() => onSelect(group.id)} />
        </div>
      ))}
      {noGroupCount > 0 && groups.length > 0 && (
        <button type="button" onClick={() => onSelect(NO_GROUP)} className={`${smallCardClass} bg-paper ${ring(NO_GROUP)}`}>
          <span className="font-cute text-[15px] text-ink">ไม่มีหมวด</span>
          <span className="font-typewriter text-xs text-soft">
            {noGroupCount} {countWord}
          </span>
        </button>
      )}
      <button
        type="button"
        onClick={onNewGroup}
        className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-soft transition hover:border-rose hover:text-ink"
      >
        <Plus size={22} aria-hidden="true" />
        <span className="text-sm">หมวดใหม่</span>
      </button>
    </div>
  )
}

/** ปุ่ม "‹ หมวดทั้งหมด" ด้านบนหน้าในหมวด */
export function BackToGroupsButton({ onClick, text = 'หมวดทั้งหมด' }: { onClick: () => void; text?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-2 mb-2 inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[15px] text-wine transition hover:bg-blush"
    >
      <span aria-hidden="true" className="text-xl leading-none">
        ‹
      </span>
      {text}
    </button>
  )
}
