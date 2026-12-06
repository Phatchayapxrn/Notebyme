// =====================================================================
// NotesPage : หน้าไอเดีย (/notes)
//
// 1) หน้าหมวด (ไม่มี ?group) : การ์ดหมวดมีภาพปก กดเข้าไปดูไอเดียของหมวดนั้น
//      + ไอเดียที่ปักหมุดไว้ (เห็นได้ทันที) / ช่องค้นหาตรงนี้ = ค้นทุกหมวด
// 2) ในหมวด (?group=all | none | <id>) : ปุ่ม "‹ หมวดทั้งหมด" ย้อนกลับ
//      ค้นหาในหมวด / เรียง ล่าสุด-เก่าสุด-ชื่อ / สลับดูแบบ การ์ด-แถว / ปักหมุดอยู่บนสุด
// =====================================================================
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, LayoutGrid, Rows3, Pencil, Settings2 } from 'lucide-react'
import { useLiveList } from '@/shared/data/useLiveList'
import { useGroups } from '@/shared/groups/useGroups'
import { GroupEditBox } from '@/shared/groups/GroupEditBox'
import { ALL_GROUPS, BackToGroupsButton, GroupGrid, NO_GROUP } from '@/shared/groups/GroupGrid'
import type { Group } from '@/shared/groups/groupTypes'
import { GroupManager } from '@/features/settings/GroupManager'
import { PageTitle } from '@/shared/parts/PageTitle'
import { PopupBox } from '@/shared/parts/PopupBox'
import { RoundButton, IconButton } from '@/shared/parts/RoundButton'
import { WindowBox } from '@/shared/parts/WindowBox'
import { EmptyMessage } from '@/shared/parts/EmptyMessage'
import { LoadingDots } from '@/shared/parts/LoadingDots'
import { useShowMessage } from '@/shared/parts/PopupMessage'
import { addNewNote, getAllNotes } from '../database'
import { NoteCard } from '../parts/NoteCard'
import type { NoteSummary } from '../types'

type ViewLook = 'list' | 'grid'
type SortBy = 'newest' | 'oldest' | 'name'
const VIEW_LOOK_KEY = 'notes-view-look'
const SORT_KEY = 'notes-sort-by'

const SORT_CHOICES: { id: SortBy; name: string }[] = [
  { id: 'newest', name: 'แก้ล่าสุด' },
  { id: 'oldest', name: 'เก่าสุด' },
  { id: 'name', name: 'ชื่อ ก–ฮ' },
]

/** อ่านค่าที่เลือกไว้ครั้งก่อน */
function readSaved<T extends string>(key: string, choices: readonly T[], fallback: T): T {
  try {
    const saved = localStorage.getItem(key) as T | null
    return saved && choices.includes(saved) ? saved : fallback
  } catch {
    return fallback
  }
}

function saveChoice(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ข้าม
  }
}

const noteName = (note: NoteSummary) => note.title.trim() || note.plainText.trim()

export function NotesPage() {
  const navigate = useNavigate()
  const showMessage = useShowMessage()
  const [searchParams, setSearchParams] = useSearchParams()
  const { items: notes, isLoading } = useLiveList({ tableName: 'notes', getList: getAllNotes })
  const { groups, findGroup } = useGroups()
  const [searchText, setSearchText] = useState('')
  const [viewLook, setViewLook] = useState<ViewLook>(() => readSaved(VIEW_LOOK_KEY, ['list', 'grid'], 'grid'))
  const [sortBy, setSortBy] = useState<SortBy>(() => readSaved(SORT_KEY, ['newest', 'oldest', 'name'], 'newest'))
  const [isNewGroupOpen, setIsNewGroupOpen] = useState(false)
  const [groupToEdit, setGroupToEdit] = useState<Group | undefined>()
  const [isManagerOpen, setIsManagerOpen] = useState(false)
  const [isAdding, setIsAdding] = useState(false)

  // หมวดที่เปิดอยู่: null = หน้าหมวด / 'all' / 'none' / id (id ที่หายไปแล้ว = ทั้งหมด)
  const groupParam = searchParams.get('group')
  const openedGroup = findGroup(groupParam)
  const openedKey: string | null = groupParam === null ? null : groupParam === NO_GROUP ? NO_GROUP : (openedGroup?.id ?? ALL_GROUPS)

  function openGroup(key: string | null) {
    setSearchText('')
    setSearchParams(key ? { group: key } : {}, { replace: key === null })
  }

  /** นับจำนวนไอเดียในแต่ละหมวด (หมวดที่ถูกลบแล้ว = ไม่มีหมวด) */
  const countByGroup = useMemo(() => {
    const counts = new Map<string, number>()
    notes.forEach((note) => {
      const key = findGroup(note.groupId) ? note.groupId! : NO_GROUP
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
    return counts
  }, [notes, findGroup])

  /** ไอเดียที่ผ่านการกรอง + ค้นหา + เรียงแล้ว (หน้าหมวด = ค้นทุกหมวด) */
  const shownNotes = useMemo(() => {
    const searchWord = searchText.trim().toLowerCase()
    const filtered = notes.filter((note) => {
      if (openedKey === NO_GROUP && findGroup(note.groupId)) return false
      if (openedGroup && note.groupId !== openedGroup.id) return false
      if (!searchWord) return true
      return `${note.title} ${note.plainText}`.toLowerCase().includes(searchWord)
    })
    if (sortBy === 'oldest') return [...filtered].sort((first, second) => first.updatedAt.localeCompare(second.updatedAt))
    if (sortBy === 'name') return [...filtered].sort((first, second) => noteName(first).localeCompare(noteName(second), 'th'))
    return filtered // ดึงมาเรียงล่าสุดก่อนอยู่แล้ว
  }, [notes, openedKey, openedGroup, searchText, sortBy, findGroup])

  const pinnedNotes = shownNotes.filter((note) => note.isPinned)
  const otherNotes = shownNotes.filter((note) => !note.isPinned)

  /** สร้างไอเดียใหม่ (ใส่หมวดที่เปิดอยู่ให้เลย) แล้วเปิดหน้าแก้ไข */
  async function startNewNote() {
    setIsAdding(true)
    try {
      const noteId = await addNewNote(openedGroup?.id ?? null)
      navigate(`/notes/${noteId}`, { state: { isNewNote: true } })
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'สร้างไอเดียไม่สำเร็จ', 'error')
      setIsAdding(false)
    }
  }

  const searchBox = (placeholder: string) => (
    <label className="relative mb-5 block">
      <span className="sr-only">{placeholder}</span>
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-soft" />
      <input type="search" className="text-input pl-11" placeholder={placeholder} value={searchText} onChange={(event) => setSearchText(event.target.value)} />
    </label>
  )

  const newNoteButton = (
    <RoundButton look="main" icon={<Plus size={18} />} onClick={startNewNote} disabled={isAdding} className="hidden sm:inline-flex">
      ไอเดียใหม่
    </RoundButton>
  )

  /** ปุ่มลอย + (มือถือ) */
  const floatingButton = (
    <button
      type="button"
      onClick={startNewNote}
      disabled={isAdding}
      aria-label="ไอเดียใหม่"
      className="fixed bottom-28 right-5 z-20 grid h-14 w-14 place-items-center rounded-full bg-wine text-paper shadow-pop-dark transition active:scale-95 sm:hidden"
    >
      <Plus size={26} />
    </button>
  )

  const groupBoxes = (
    <>
      <GroupEditBox isOpen={isNewGroupOpen} onClose={() => setIsNewGroupOpen(false)} onSaved={(group) => group && openGroup(group.id)} />
      <GroupEditBox isOpen={Boolean(groupToEdit)} group={groupToEdit} onClose={() => setGroupToEdit(undefined)} />
      <PopupBox isOpen={isManagerOpen} title="จัดการหมวด" onClose={() => setIsManagerOpen(false)}>
        <GroupManager />
      </PopupBox>
    </>
  )

  // ---------------------------------------------------------------
  // 1) หน้าหมวด
  // ---------------------------------------------------------------
  if (openedKey === null) {
    const isSearching = Boolean(searchText.trim())
    return (
      <>
        <PageTitle smallLabel="IDEAS" title="ไอเดีย." underText="จดไว้ก่อน เดี๋ยวค่อยคิดต่อ" rightSide={newNoteButton} />
        {searchBox('ค้นหาไอเดียทุกหมวด...')}

        {isLoading ? (
          <LoadingDots />
        ) : isSearching ? (
          shownNotes.length === 0 ? (
            <EmptyMessage emoji="🔍" title="ไม่เจอไอเดียที่ค้นหา" text="ลองใช้คำอื่นดูนะ" />
          ) : (
            <NoteSection title={`เจอ ${shownNotes.length} ไอเดีย`} notes={shownNotes} viewLook={viewLook} findGroup={findGroup} />
          )
        ) : (
          <div className="flex flex-col gap-8">
            <section>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="small-label">หมวด</h2>
                <IconButton label="จัดการหมวดทั้งหมด (เรียงลำดับ / ลบ)" onClick={() => setIsManagerOpen(true)} className="h-9 w-9">
                  <Settings2 size={17} />
                </IconButton>
              </div>
              <GroupGrid
                groups={groups}
                countByGroup={countByGroup}
                totalCount={notes.length}
                countWord="ไอเดีย"
                onSelect={openGroup}
                onNewGroup={() => setIsNewGroupOpen(true)}
              />
            </section>
            {pinnedNotes.length > 0 && <NoteSection title="📌 ปักหมุด" notes={pinnedNotes} viewLook={viewLook} findGroup={findGroup} />}
          </div>
        )}
        {floatingButton}
        {groupBoxes}
      </>
    )
  }

  // ---------------------------------------------------------------
  // 2) ในหมวด
  // ---------------------------------------------------------------
  const groupTitle = openedGroup ? `${openedGroup.emoji} ${openedGroup.name}` : openedKey === NO_GROUP ? 'ไม่มีหมวด' : 'ไอเดียทั้งหมด'
  return (
    <>
      <BackToGroupsButton onClick={() => openGroup(null)} />
      <PageTitle
        title={groupTitle}
        underText={`${shownNotes.length} ไอเดีย`}
        rightSide={
          <>
            {openedGroup && (
              <IconButton label="แก้ไขหมวดนี้" onClick={() => setGroupToEdit(openedGroup)}>
                <Pencil size={17} />
              </IconButton>
            )}
            {newNoteButton}
          </>
        }
      />
      {searchBox(openedGroup ? `ค้นหาใน ${openedGroup.name}...` : 'ค้นหาไอเดีย...')}

      {/* เรียง + สลับแบบการแสดง */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm text-soft">
          เรียง
          <select
            className="rounded-full border-2 border-line bg-paper px-3 py-1.5 text-sm text-ink focus:border-rose focus:outline-none"
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value as SortBy)
              saveChoice(SORT_KEY, event.target.value)
            }}
          >
            {SORT_CHOICES.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {choice.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-none rounded-full border-2 border-line bg-paper p-0.5">
          {(['grid', 'list'] as const).map((look) => (
            <IconButton
              key={look}
              label={look === 'grid' ? 'ดูแบบการ์ด' : 'ดูแบบแถว'}
              onClick={() => {
                setViewLook(look)
                saveChoice(VIEW_LOOK_KEY, look)
              }}
              className={`h-8 w-8 ${viewLook === look ? 'bg-wine text-paper hover:bg-wine hover:text-paper' : ''}`}
            >
              {look === 'grid' ? <LayoutGrid size={16} /> : <Rows3 size={16} />}
            </IconButton>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingDots />
      ) : shownNotes.length === 0 ? (
        <EmptyMessage
          emoji={searchText ? '🔍' : '🌸'}
          title={searchText ? 'ไม่เจอไอเดียที่ค้นหา' : 'ยังไม่มีไอเดียในหมวดนี้'}
          text={searchText ? 'ลองใช้คำอื่นดูนะ' : 'กดปุ่ม "ไอเดียใหม่" เพื่อเริ่มจดได้เลย'}
        >
          {!searchText && (
            <RoundButton look="main" icon={<Plus size={18} />} onClick={startNewNote} disabled={isAdding}>
              ไอเดียใหม่
            </RoundButton>
          )}
        </EmptyMessage>
      ) : (
        <div className="flex flex-col gap-6">
          {pinnedNotes.length > 0 && <NoteSection title="ปักหมุด" notes={pinnedNotes} viewLook={viewLook} findGroup={findGroup} />}
          {otherNotes.length > 0 && (
            <NoteSection title={pinnedNotes.length > 0 ? 'ไอเดียอื่นๆ' : undefined} notes={otherNotes} viewLook={viewLook} findGroup={findGroup} />
          )}
        </div>
      )}
      {floatingButton}
      {groupBoxes}
    </>
  )
}

/** กลุ่มไอเดีย (เช่น "ปักหมุด") แสดงเป็นแถว หรือ การ์ด */
function NoteSection({
  title,
  notes,
  viewLook,
  findGroup,
}: {
  title?: string
  notes: NoteSummary[]
  viewLook: ViewLook
  findGroup: ReturnType<typeof useGroups>['findGroup']
}) {
  return (
    <section>
      {title && <h2 className="small-label mb-3">{title}</h2>}
      {viewLook === 'grid' ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} group={findGroup(note.groupId)} look="grid" />
          ))}
        </div>
      ) : (
        <WindowBox title={`${notes.length} ideas`} insideClassName="divide-y divide-line">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} group={findGroup(note.groupId)} look="list" />
          ))}
        </WindowBox>
      )}
    </section>
  )
}
