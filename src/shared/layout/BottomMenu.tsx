// =====================================================================
// BottomMenu : เมนูด้านล่างจอ (แสดงเฉพาะมือถือ)
//   ปุ่มหลัก (isMainMenu ไม่เกิน 4 ปุ่ม) + ปุ่ม "เมนู" ที่เปิดแผ่นรวมทุกระบบ (MenuSheet)
//   อยู่หน้าที่ไม่ใช่ปุ่มหลัก → ปุ่ม "เมนู" จะเป็นปุ่มที่เลือกอยู่ (บอกชื่อหน้าที่อยู่ด้วย)
// ปุ่มที่เลือกอยู่เป็นกล่องสีหลัก (เข้มในโหมดสว่าง / อ่อนในโหมดมืด)
// =====================================================================
import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutGrid } from 'lucide-react'
import type { AppFeature } from '@/features/AppFeature'
import { MenuSheet, getMainMenuFeatures, isFeatureActive } from './MenuSheet'

const buttonClass = 'flex min-w-0 flex-1 flex-col items-center gap-0.5 whitespace-nowrap rounded-2xl px-1 py-2 text-[11px] transition'

export function BottomMenu({ menuFeatures, onSearch }: { menuFeatures: AppFeature[]; onSearch: () => void }) {
  const { pathname } = useLocation()
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const mainFeatures = getMainMenuFeatures(menuFeatures)
  const otherActive = menuFeatures.find((feature) => !mainFeatures.includes(feature) && isFeatureActive(feature, pathname))

  return (
    <nav
      aria-label="เมนูหลัก"
      className="space-for-bottom-bar fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/90 backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center gap-1 px-2 pb-1 pt-2">
        {mainFeatures.map((feature) => (
          <NavLink
            key={feature.id}
            to={feature.mainPath}
            end={feature.mainPath === '/'}
            className={({ isActive }) => `${buttonClass} ${isActive ? 'bg-wine text-paper' : 'text-soft'}`}
          >
            <feature.menuIcon size={21} strokeWidth={1.6} aria-hidden="true" />
            {feature.menuName}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setIsSheetOpen(true)}
          aria-haspopup="dialog"
          className={`${buttonClass} ${otherActive ? 'bg-wine text-paper' : 'text-soft'}`}
        >
          {otherActive ? (
            <otherActive.menuIcon size={21} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <LayoutGrid size={21} strokeWidth={1.6} aria-hidden="true" />
          )}
          <span className="max-w-full truncate">{otherActive ? otherActive.menuName : 'เมนู'}</span>
        </button>
      </div>
      <MenuSheet isOpen={isSheetOpen} onClose={() => setIsSheetOpen(false)} menuFeatures={menuFeatures} onSearch={onSearch} />
    </nav>
  )
}
