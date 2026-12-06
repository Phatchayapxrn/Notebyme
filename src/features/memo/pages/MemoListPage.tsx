// =====================================================================
// MemoListPage : หน้าโน๊ต (/memo) หน้าตาแบบโน๊ตไอโฟน
//   1) หน้าโฟลเดอร์ (ไม่มี ?folder) : รายการโฟลเดอร์ + จำนวนโน๊ต กดเข้าไปดูข้างใน
//        ช่องค้นหาตรงนี้ = ค้นโน๊ตทุกโฟลเดอร์
//   2) ในโฟลเดอร์ (?folder=all | none | <id>) : ปุ่ม "‹ โฟลเดอร์" ย้อนกลับ
//        "ปักหมุดอยู่" (พับได้) แล้วตามด้วยกลุ่มตามเวลา: วันนี้ / 7 วัน / 30 วัน / รายเดือน
// =====================================================================
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronLeft, ChevronRight, FolderPlus, Pencil, Pin, Plus, Search } from 'lucide-react'
import { useLiveList } from '@/shared/data/useLiveList'
import { EmptyMessage } from '@/shared/parts/EmptyMessage'
import { LoadingDots } from '@/shared/parts/LoadingDots'
import { PageTitle } from '@/shared/parts/PageTitle'
import { useShowMessage } from '@/shared/parts/PopupMessage'
import { RoundButton, IconButton } from '@/shared/parts/RoundButton'
import { FOLDERS_TABLE, MEMOS_TABLE, addMemo, getAllFolders, getAllMemos } from '../database'
import { groupByTime } from '../groupByTime'
import { FolderEditBox } from '../parts/FolderEditBox'
import { MemoRow } from '../parts/MemoRow'
import type { Memo, MemoFolder } from '../types'

/** ค่าพิเศษของ ?folder= */
const ALL = 'all'
const NO_FOLDER = 'none'

export function MemoListPage() {
  const navigate = useNavigate()
  const showMessage = useShowMessage()
  const [searchParams, setSearchParams] = useSearchParams()
  const { items: memos, isLoading, errorText } = useLiveList({ tableName: MEMOS_TABLE, getList: getAllMemos })
  const { items: folders } = useLiveList({ tableName: FOLDERS_TABLE, getList: getAllFolders })
  const [searchText, setSearchText] = useState('')
  const [isPinnedOpen, setIsPinnedOpen] = useState(true)
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false)
  const [isEditFolderOpen, setIsEditFolderOpen] = useState(false)

  // โฟลเดอร์ที่เปิดอยู่: null = หน้าโฟลเดอร์ / 'all' / 'none' / id (id ที่หายไปแล้ว = ดูทั้งหมด)
  const folderParam = searchParams.get('folder')
  const openedFolder = folders.find((folder) => folder.id === folderParam)
  const openedKey: string | null =
    folderParam === null ? null : folderParam === NO_FOLDER ? NO_FOLDER : openedFolder ? openedFolder.id : ALL

  function openFolder(key: string | null) {
    setSearchText('')
    setSearchParams(key ? { folder: key } : {}, { replace: key === null })
  }

  async function addNewMemo() {
    try {
      const memoId = await addMemo(openedFolder?.id ?? null)
      navigate(`/memo/${memoId}`)
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'เพิ่มไม่สำเร็จ', 'error')
    }
  }

  /** จำนวนโน๊ตในแต่ละโฟลเดอร์ ('none' = ไม่จัดหมวด) */
  const countByFolder = useMemo(() => {
    const counts = new Map<string, number>()
    memos.forEach((memo) => {
      const key = memo.folderId && folders.some((folder) => folder.id === memo.folderId) ? memo.folderId : NO_FOLDER
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
    return counts
  }, [memos, folders])

  // โน๊ตที่ต้องโชว์ (ตามโฟลเดอร์ + คำค้นหา) — หน้าโฟลเดอร์ = ค้นทุกโฟลเดอร์
  const keyword = searchText.trim().toLowerCase()
  const shownMemos = useMemo(
    () =>
      memos.filter((memo) => {
        if (openedKey === NO_FOLDER && memo.folderId && folders.some((folder) => folder.id === memo.folderId)) return false
        if (openedFolder && memo.folderId !== openedFolder.id) return false
        return !keyword || memo.plainText.toLowerCase().includes(keyword)
      }),
    [memos, folders, openedKey, openedFolder, keyword],
  )
  const pinnedMemos = shownMemos.filter((memo) => memo.isPinned)
  const timeGroups = useMemo(() => groupByTime(shownMemos.filter((memo) => !memo.isPinned)), [shownMemos])

  /** แถวโน๊ต (ถ้าไม่ได้อยู่ในโฟลเดอร์ใดโฟลเดอร์หนึ่ง จะโชว์ชื่อโฟลเดอร์ใต้ข้อความด้วย) */
  function renderRow(memo: Memo) {
    const folder = openedFolder ? undefined : folders.find((item) => item.id === memo.folderId)
    return <MemoRow key={memo.id} memo={memo} folder={folder} />
  }

  /** รายการโน๊ต: ปักหมุด + กลุ่มตามเวลา */
  const memoList = (
    <div className="flex flex-col gap-6">
      {pinnedMemos.length > 0 && (
        <Section title="ปักหมุดอยู่" icon={<Pin size={14} aria-hidden="true" />} isOpen={isPinnedOpen} onToggle={() => setIsPinnedOpen((isOpen) => !isOpen)}>
          {pinnedMemos.map(renderRow)}
        </Section>
      )}
      {timeGroups.map((group) => (
        <Section key={group.title} title={group.title}>
          {group.memos.map(renderRow)}
        </Section>
      ))}
    </div>
  )

  const searchBox = (placeholder: string) => (
    <label className="relative mb-5 block">
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-soft" aria-hidden="true" />
      <input
        type="search"
        className="text-input pl-11"
        placeholder={placeholder}
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
        aria-label={placeholder}
      />
    </label>
  )

  const folderBoxes = (
    <>
      <FolderEditBox isOpen={isNewFolderOpen} onClose={() => setIsNewFolderOpen(false)} onDone={(newId) => newId && openFolder(newId)} />
      <FolderEditBox
        isOpen={isEditFolderOpen}
        onClose={() => setIsEditFolderOpen(false)}
        folder={openedFolder}
        onDone={(id) => !id && openFolder(null)}
      />
    </>
  )

  // ---------------------------------------------------------------
  // 1) หน้าโฟลเดอร์
  // ---------------------------------------------------------------
  if (openedKey === null) {
    const noFolderCount = countByFolder.get(NO_FOLDER) ?? 0
    return (
      <>
        <PageTitle
          smallLabel="NOTES"
          title="โฟลเดอร์."
          underText={`${folders.length} โฟลเดอร์ · ${memos.length} โน๊ต`}
          rightSide={
            <RoundButton look="main" icon={<Plus size={17} />} onClick={addNewMemo}>
              โน๊ตใหม่
            </RoundButton>
          }
        />
        {searchBox('ค้นหาโน๊ตทุกโฟลเดอร์')}

        {isLoading && <LoadingDots />}
        {errorText && <p className="mb-3 text-sm text-danger">{errorText}</p>}

        {keyword ? (
          shownMemos.length === 0 ? (
            <EmptyMessage emoji="🔍" title="ไม่เจอโน๊ตที่ค้นหา" />
          ) : (
            memoList
          )
        ) : (
          !isLoading && (
            <section>
              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
                <FolderRow emoji="🗂️" name="โน๊ตทั้งหมด" count={memos.length} onClick={() => openFolder(ALL)} />
                {folders.map((folder) => (
                  <FolderRow
                    key={folder.id}
                    emoji={folder.emoji}
                    name={folder.name}
                    count={countByFolder.get(folder.id) ?? 0}
                    onClick={() => openFolder(folder.id)}
                  />
                ))}
                {noFolderCount > 0 && folders.length > 0 && (
                  <FolderRow emoji="📄" name="ไม่จัดหมวด" count={noFolderCount} onClick={() => openFolder(NO_FOLDER)} />
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsNewFolderOpen(true)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line py-3 text-sm text-soft transition hover:border-rose hover:text-ink"
              >
                <FolderPlus size={18} aria-hidden="true" />
                โฟลเดอร์ใหม่
              </button>
            </section>
          )
        )}
        {folderBoxes}
      </>
    )
  }

  // ---------------------------------------------------------------
  // 2) ในโฟลเดอร์
  // ---------------------------------------------------------------
  const folderTitle = openedFolder ? `${openedFolder.emoji} ${openedFolder.name}` : openedKey === NO_FOLDER ? 'ไม่จัดหมวด' : 'โน๊ตทั้งหมด'
  return (
    <>
      <button
        type="button"
        onClick={() => openFolder(null)}
        className="-ml-2 mb-2 inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[15px] text-wine transition hover:bg-blush"
      >
        <ChevronLeft size={20} aria-hidden="true" />
        โฟลเดอร์
      </button>
      <PageTitle
        title={folderTitle}
        underText={`${shownMemos.length} โน๊ต`}
        rightSide={
          <>
            {openedFolder && (
              <IconButton label="แก้ไขโฟลเดอร์" onClick={() => setIsEditFolderOpen(true)}>
                <Pencil size={17} />
              </IconButton>
            )}
            <RoundButton look="main" icon={<Plus size={17} />} onClick={addNewMemo}>
              โน๊ตใหม่
            </RoundButton>
          </>
        }
      />
      {searchBox(openedFolder ? `ค้นหาใน ${openedFolder.name}` : 'ค้นหาในโน๊ต')}

      {isLoading && <LoadingDots />}
      {errorText && <p className="mb-3 text-sm text-danger">{errorText}</p>}
      {!isLoading && shownMemos.length === 0 && (
        <EmptyMessage
          emoji={keyword ? '🔍' : '📂'}
          title={keyword ? 'ไม่เจอโน๊ตที่ค้นหา' : 'โฟลเดอร์นี้ยังว่างอยู่'}
          text={keyword ? undefined : 'กด “โน๊ตใหม่” แล้วพิมพ์ได้เลย'}
        />
      )}
      {memoList}
      {folderBoxes}
    </>
  )
}

/** แถวโฟลเดอร์ 1 อัน (แบบไอโฟน: อีโมจิ ชื่อ ... จำนวน >) */
function FolderRow({ emoji, name, count, onClick }: Pick<MemoFolder, 'emoji' | 'name'> & { count: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-blush/50">
      <span className="text-xl" aria-hidden="true">
        {emoji}
      </span>
      <span className="min-w-0 flex-1 truncate text-[16px] text-ink">{name}</span>
      <span className="font-typewriter text-sm text-soft">{count}</span>
      <ChevronRight size={18} className="text-soft" aria-hidden="true" />
    </button>
  )
}

/** กลุ่มโน๊ต 1 กลุ่ม: หัวข้อ + กล่องมุมมนที่ข้างในเป็นแถวคั่นด้วยเส้น */
function Section({
  title,
  icon,
  isOpen = true,
  onToggle,
  children,
}: {
  title: string
  icon?: ReactNode
  isOpen?: boolean
  /** ใส่มา = หัวข้อกดพับ/กางได้ */
  onToggle?: () => void
  children: ReactNode
}) {
  const heading = (
    <span className="flex items-center gap-1.5 text-lg font-semibold text-ink">
      {icon}
      {title}
    </span>
  )
  return (
    <section>
      {onToggle ? (
        <button type="button" onClick={onToggle} aria-expanded={isOpen} className="mb-2 flex w-full items-center justify-between text-left">
          {heading}
          {isOpen ? <ChevronDown size={18} className="text-soft" /> : <ChevronRight size={18} className="text-soft" />}
        </button>
      ) : (
        <div className="mb-2">{heading}</div>
      )}
      {isOpen && <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">{children}</div>}
    </section>
  )
}
