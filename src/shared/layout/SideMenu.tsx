// =====================================================================
// SideMenu : เมนูด้านซ้าย (แสดงเฉพาะจอคอม / แท็บเล็ต)
//   ค้นหา + ปุ่มหลัก (isMainMenu) + ปุ่ม "เพิ่มเติม" ที่เปิดแผ่นรวมทุกระบบ (MenuSheet)
//   อยู่หน้าที่ไม่ใช่ปุ่มหลัก → โชว์ปุ่มหน้านั้นต่อท้ายปุ่มหลักให้ (รู้ว่าอยู่หน้าไหน)
// =====================================================================
import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutGrid, Search } from 'lucide-react'
import type { AppFeature } from '@/features/AppFeature'
import { ThemeButton } from '@/shared/theme/ThemeButton'
import { MenuSheet, getMainMenuFeatures, isFeatureActive } from './MenuSheet'

const buttonClass = 'flex w-[72px] flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] transition'

export function SideMenu({ menuFeatures, onSearch }: { menuFeatures: AppFeature[]; onSearch: () => void }) {
  const { pathname } = useLocation()
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const mainFeatures = getMainMenuFeatures(menuFeatures)
  const otherActive = menuFeatures.find((feature) => !mainFeatures.includes(feature) && isFeatureActive(feature, pathname))
  const shownFeatures = otherActive ? [...mainFeatures, otherActive] : mainFeatures

  return (
    <nav
      aria-label="เมนูหลัก"
      className="hide-scrollbar fixed inset-y-0 left-0 z-20 hidden w-24 flex-col items-center gap-1.5 overflow-y-auto border-r border-line bg-paper py-6 md:flex"
    >
      {/* โลโก้ */}
      <NavLink to="/" className="mb-3 font-title text-2xl font-semibold italic text-wine" aria-label="หน้าแรก">
        Idea.
      </NavLink>
      {/* ปุ่มค้นหา (ลัด: Ctrl+K หรือ /) */}
      <button
        type="button"
        onClick={onSearch}
        title="ค้นหา (Ctrl+K หรือ /)"
        className={`${buttonClass} mb-3 border border-line text-soft hover:bg-blush hover:text-ink`}
      >
        <Search size={22} strokeWidth={1.6} aria-hidden="true" />
        ค้นหา
      </button>
      {shownFeatures.map((feature) => (
        <NavLink
          key={feature.id}
          to={feature.mainPath}
          end={feature.mainPath === '/'}
          className={({ isActive }) =>
            `${buttonClass} ${isActive ? 'bg-wine text-paper shadow-pop-dark' : 'text-soft hover:bg-blush hover:text-ink'}`
          }
        >
          <feature.menuIcon size={22} strokeWidth={1.6} aria-hidden="true" />
          {feature.menuName}
        </NavLink>
      ))}
      {/* ระบบที่เหลือ ซ่อนไว้ในปุ่มนี้ */}
      <button
        type="button"
        onClick={() => setIsSheetOpen(true)}
        aria-haspopup="dialog"
        className={`${buttonClass} text-soft hover:bg-blush hover:text-ink`}
      >
        <LayoutGrid size={22} strokeWidth={1.6} aria-hidden="true" />
        เพิ่มเติม
      </button>
      {/* ปุ่มสลับโหมดมืด อยู่ล่างสุด */}
      <div className="mt-auto pt-4">
        <ThemeButton />
      </div>
      <MenuSheet isOpen={isSheetOpen} onClose={() => setIsSheetOpen(false)} menuFeatures={menuFeatures} onSearch={onSearch} />
    </nav>
  )
}
