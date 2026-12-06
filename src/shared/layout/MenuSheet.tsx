// =====================================================================
// MenuSheet : แผ่นเมนูรวมทุกระบบ (เปิดจากปุ่ม "เมนู" / "เพิ่มเติม")
//   มือถือ : เด้งขึ้นจากด้านล่าง / จอคอม : กล่องกลางจอ
//   ข้างในเป็นตารางไอคอนใหญ่ๆ กดง่าย + ปุ่มค้นหา + ปุ่มโหมดมืด
// ปุ่มหลัก (isMainMenu) อยู่ในแถบเมนูตลอด ที่เหลือจะถูกเก็บไว้ในแผ่นนี้
// =====================================================================
import { NavLink } from 'react-router-dom'
import { Search } from 'lucide-react'
import type { AppFeature } from '@/features/AppFeature'
import { PopupBox } from '@/shared/parts/PopupBox'
import { ThemePicker } from '@/shared/theme/ThemeButton'

interface MenuSheetProps {
  isOpen: boolean
  onClose: () => void
  menuFeatures: AppFeature[]
  onSearch: () => void
}

/** ปุ่มเมนูหลัก (โชว์ในแถบตลอด) — ไม่เกิน 4 ปุ่ม */
export function getMainMenuFeatures(menuFeatures: AppFeature[]) {
  return menuFeatures.filter((feature) => feature.isMainMenu).slice(0, 4)
}

/** หน้าที่เปิดอยู่เป็นของระบบนี้ไหม */
export function isFeatureActive(feature: AppFeature, pathname: string) {
  if (feature.mainPath === '/') return pathname === '/'
  return pathname === feature.mainPath || pathname.startsWith(`${feature.mainPath}/`)
}

const tileClass = 'flex flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] px-1 py-3.5 text-[13px] transition'

export function MenuSheet({ isOpen, onClose, menuFeatures, onSearch }: MenuSheetProps) {
  return (
    <PopupBox isOpen={isOpen} title="เมนู" onClose={onClose}>
      <nav aria-label="เมนูทั้งหมด" className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            onClose()
            onSearch()
          }}
          className={`${tileClass} border-line bg-paper text-ink hover:border-pink hover:bg-blush/50`}
        >
          <Search size={24} strokeWidth={1.6} aria-hidden="true" />
          ค้นหา
        </button>
        {menuFeatures.map((feature) => (
          <NavLink
            key={feature.id}
            to={feature.mainPath}
            end={feature.mainPath === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              `${tileClass} ${isActive ? 'border-wine bg-wine text-paper' : 'border-line bg-paper text-ink hover:border-pink hover:bg-blush/50'}`
            }
          >
            <feature.menuIcon size={24} strokeWidth={1.6} aria-hidden="true" />
            {feature.menuName}
          </NavLink>
        ))}
      </nav>
      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-sm text-soft">โหมดสี</p>
        <ThemePicker />
      </div>
    </PopupBox>
  )
}
