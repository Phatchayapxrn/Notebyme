// =====================================================================
// MessageSetsTab : แท็บ "ชุดข้อความ" ในหน้าร้าน
//   - หมวดข้อความ (แบบแคปชั่น) : การ์ดหมวดมีภาพปก กดแล้วดูเฉพาะหมวดนั้น (?group=<id> / none)
//     ข้อความที่วางใหม่ จะเข้าหมวดที่เลือกอยู่ทันที
//   - ค้นหา (ชื่อชุด + ข้อความ) + จำนวน + ปุ่ม "คัดลอกทุกชุด" (เฉพาะที่โชว์อยู่)
//   - รายการชุดข้อความ (แต่ละชุดมีปุ่มคัดลอก + ย้ายหมวด)
//   - ด้านล่าง : ช่อง "วางข้อความ" → วาง 1 ครั้ง = ได้ชุดข้อความใหม่ 1 ชุด
// ข้อความที่วาง จะถูกจัดบรรทัดให้ก่อน (บรรทัดว่างซ้อนกันหลายบรรทัด → เหลือ 1)
// =====================================================================
import { useMemo, useState, type ClipboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardPaste, Pencil, Plus, Search, Settings2 } from 'lucide-react'
import { useLiveList } from '@/shared/data/useLiveList'
import { GroupEditBox } from '@/shared/groups/GroupEditBox'
import { ALL_GROUPS, GroupGrid, NO_GROUP } from '@/shared/groups/GroupGrid'
import type { Group } from '@/shared/groups/groupTypes'
import { useGroups } from '@/shared/groups/useGroups'
import { CopyButton } from '@/shared/parts/CopyButton'
import { IconButton, RoundButton } from '@/shared/parts/RoundButton'
import { EmptyMessage } from '@/shared/parts/EmptyMessage'
import { LoadingDots } from '@/shared/parts/LoadingDots'
import { PopupBox } from '@/shared/parts/PopupBox'
import { useShowMessage } from '@/shared/parts/PopupMessage'
import { cleanText } from '@/shared/text/copyText'
import { GroupManager } from '@/features/settings/GroupManager'
import { MESSAGES_TABLE, addShopMessage, getAllShopMessages, swapShopMessages } from '../../database'
import { MessageSetBox } from './MessageSetBox'

export function MessageSetsTab() {
  const showMessage = useShowMessage()
  const [searchParams, setSearchParams] = useSearchParams()
  const { items: allMessages, isLoading } = useLiveList({ tableName: MESSAGES_TABLE, getList: getAllShopMessages })
  const { groups, findGroup } = useGroups('message')
  const [pasteText, setPasteText] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [isNewGroupOpen, setIsNewGroupOpen] = useState(false)
  const [groupToEdit, setGroupToEdit] = useState<Group | undefined>()
  const [isManagerOpen, setIsManagerOpen] = useState(false)

  // หมวดที่กรองอยู่ (?group=...) : null = ทั้งหมด, 'none' = ไม่มีหมวด, หรือ id หมวด (id ที่หายไปแล้ว = ทั้งหมด)
  const groupParam = searchParams.get('group')
  const selectedGroup = groupParam === NO_GROUP ? NO_GROUP : (findGroup(groupParam)?.id ?? null)
  const selectedGroupInfo = findGroup(selectedGroup)

  /** เลือกหมวดกรอง (กดหมวดเดิมซ้ำ หรือ "ทั้งหมด" = เลิกกรอง) เก็บแท็บไว้ในลิงก์ด้วย */
  function selectGroup(groupFilter: string | null) {
    const next = new URLSearchParams(searchParams)
    if (groupFilter && groupFilter !== ALL_GROUPS && groupFilter !== selectedGroup) next.set('group', groupFilter)
    else next.delete('group')
    setSearchParams(next, { replace: true })
  }

  /** จำนวนชุดในแต่ละหมวด (หมวดที่ถูกลบแล้ว = ไม่มีหมวด) */
  const countByGroup = useMemo(() => {
    const counts = new Map<string, number>()
    allMessages.forEach((message) => {
      const key = findGroup(message.groupId) ? message.groupId! : NO_GROUP
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
    return counts
  }, [allMessages, findGroup])

  // ชุดที่ผ่านการกรองหมวด + ค้นหา
  const keyword = searchText.trim().toLowerCase()
  const messages = useMemo(
    () =>
      allMessages.filter((message) => {
        if (selectedGroup === NO_GROUP && findGroup(message.groupId)) return false
        if (selectedGroup && selectedGroup !== NO_GROUP && message.groupId !== selectedGroup) return false
        return !keyword || `${message.title} ${message.text}`.toLowerCase().includes(keyword)
      }),
    [allMessages, selectedGroup, keyword, findGroup],
  )

  /** เลขลำดับถัดไป (ต่อท้ายสุด) */
  const nextOrderNumber = allMessages.reduce((biggest, message) => Math.max(biggest, message.orderNumber), 0) + 1

  /** เพิ่มชุดข้อความใหม่ (เข้าหมวดที่เลือกอยู่) */
  async function addNewSet(text: string) {
    setIsAdding(true)
    try {
      await addShopMessage({ text: cleanText(text), orderNumber: nextOrderNumber, groupId: selectedGroupInfo?.id ?? null })
      showMessage(selectedGroupInfo ? `เพิ่มเข้าหมวด ${selectedGroupInfo.name} แล้ว` : 'เพิ่มชุดข้อความแล้ว')
      setPasteText('')
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'เพิ่มไม่สำเร็จ', 'error')
    } finally {
      setIsAdding(false)
    }
  }

  /** วางข้อความในช่องว่าง → กลายเป็นชุดใหม่ทันที */
  function whenPasted(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (pasteText.trim()) return // มีข้อความพิมพ์ค้างอยู่ → วางต่อท้ายตามปกติ
    const pastedText = event.clipboardData.getData('text/plain')
    if (!pastedText.trim()) return
    event.preventDefault()
    addNewSet(pastedText)
  }

  /** สลับลำดับกับชุดข้างๆ ที่โชว์อยู่ */
  async function swap(firstIndex: number, secondIndex: number) {
    try {
      await swapShopMessages(messages[firstIndex], messages[secondIndex])
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'เลื่อนไม่สำเร็จ', 'error')
    }
  }

  /** ข้อความทุกชุดที่โชว์อยู่ต่อกัน (คั่นแต่ละชุดด้วยบรรทัดว่าง 1 บรรทัด) */
  function getAllText() {
    return messages
      .map((message) => cleanText(message.text))
      .filter(Boolean)
      .join('\n\n')
  }

  if (isLoading) return <LoadingDots />

  return (
    <div className="flex flex-col gap-5">
      {/* หมวดข้อความ (แบบแคปชั่น): กดการ์ดเพื่อดูเฉพาะหมวดนั้น */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="small-label">หมวดข้อความ</h2>
          <div className="flex items-center gap-1">
            {selectedGroupInfo && (
              <IconButton label="แก้ไขหมวดนี้" onClick={() => setGroupToEdit(selectedGroupInfo)} className="h-9 w-9">
                <Pencil size={16} />
              </IconButton>
            )}
            <IconButton label="จัดการหมวดทั้งหมด (เรียงลำดับ / ลบ)" onClick={() => setIsManagerOpen(true)} className="h-9 w-9">
              <Settings2 size={17} />
            </IconButton>
          </div>
        </div>
        <GroupGrid
          groups={groups}
          countByGroup={countByGroup}
          totalCount={allMessages.length}
          countWord="ชุด"
          selectedKey={selectedGroup ?? ALL_GROUPS}
          onSelect={selectGroup}
          onNewGroup={() => setIsNewGroupOpen(true)}
        />
      </section>

      {/* ค้นหา */}
      {allMessages.length > 0 && (
        <label className="relative block">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-soft" aria-hidden="true" />
          <input
            type="search"
            className="text-input pl-11"
            placeholder={selectedGroupInfo ? `ค้นหาในหมวด ${selectedGroupInfo.name}` : 'ค้นหาชื่อชุด / ข้อความ'}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            aria-label="ค้นหาชุดข้อความ"
          />
        </label>
      )}

      {/* แถวบน */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-cute text-lg text-ink">
          {selectedGroupInfo ? `${selectedGroupInfo.emoji} ${selectedGroupInfo.name}` : selectedGroup === NO_GROUP ? 'ไม่มีหมวด' : 'ทุกหมวด'}
          <span className="ml-2 font-typewriter text-sm text-soft">{messages.length} ชุด</span>
        </p>
        {messages.length > 1 && <CopyButton getText={getAllText} buttonText="คัดลอกทุกชุด" doneMessage="คัดลอกทุกชุดแล้ว" />}
      </div>

      {/* รายการชุดข้อความ */}
      {allMessages.length === 0 && (
        <EmptyMessage emoji="💬" title="ยังไม่มีชุดข้อความ" text="สร้างหมวดไว้ก่อนก็ได้ แล้ววางข้อความในช่องด้านล่าง กดคัดลอกไปใช้ได้ทุกเมื่อ" />
      )}
      {allMessages.length > 0 && messages.length === 0 && (
        <EmptyMessage emoji={keyword ? '🔍' : '📂'} title={keyword ? 'ไม่เจอชุดข้อความที่ค้นหา' : 'หมวดนี้ยังว่างอยู่'} text={keyword ? 'ลองใช้คำอื่นดูนะ' : 'วางข้อความในช่องด้านล่างได้เลย'} />
      )}
      {messages.map((message, index) => (
        <MessageSetBox
          key={message.id}
          message={message}
          setNumber={index + 1}
          groups={groups}
          onMoveUp={index > 0 ? () => swap(index, index - 1) : undefined}
          onMoveDown={index < messages.length - 1 ? () => swap(index, index + 1) : undefined}
        />
      ))}

      {/* ช่องวางข้อความ = เพิ่มชุดใหม่ */}
      <div className="rounded-3xl border-2 border-dashed border-line bg-paper/60 p-3 transition focus-within:border-rose">
        <div className="mb-1 flex items-center gap-2 px-1 text-sm text-soft">
          <ClipboardPaste size={16} aria-hidden="true" />
          วางข้อความตรงนี้ = เพิ่มเป็นชุดข้อความใหม่ทันที
        </div>
        <textarea
          className="block min-h-[80px] w-full resize-y bg-transparent px-1 py-1 text-[16px] leading-relaxed text-ink placeholder:text-soft/60 focus:outline-none"
          placeholder="กด Ctrl+V (มือถือ: กดค้าง > วาง) หรือพิมพ์เองก็ได้"
          value={pasteText}
          onChange={(event) => setPasteText(event.target.value)}
          onPaste={whenPasted}
          aria-label="วางข้อความเพื่อเพิ่มชุดใหม่"
        />
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <RoundButton look="ghost" size="small" icon={<Plus size={15} />} onClick={() => addNewSet('')} disabled={isAdding}>
            ชุดว่าง
          </RoundButton>
          <RoundButton look="main" size="small" icon={<Plus size={15} />} onClick={() => addNewSet(pasteText)} disabled={isAdding || !pasteText.trim()}>
            เพิ่มเป็นชุดใหม่
          </RoundButton>
        </div>
        {selectedGroupInfo && (
          <p className="mt-1 px-1 text-xs text-soft">
            จะเข้าหมวด {selectedGroupInfo.emoji} {selectedGroupInfo.name}
          </p>
        )}
      </div>

      {/* หมวด: สร้างใหม่ / แก้ไข / จัดการทั้งหมด */}
      <GroupEditBox
        isOpen={isNewGroupOpen}
        onClose={() => setIsNewGroupOpen(false)}
        kind="message"
        namePlaceholder="เช่น ทักลูกค้า, แจ้งเลขพัสดุ"
        onSaved={(group) => group && selectGroup(group.id)}
      />
      <GroupEditBox isOpen={Boolean(groupToEdit)} group={groupToEdit} onClose={() => setGroupToEdit(undefined)} kind="message" />
      <PopupBox isOpen={isManagerOpen} title="จัดการหมวดข้อความ" onClose={() => setIsManagerOpen(false)}>
        <GroupManager kind="message" itemsName="ชุดข้อความ" />
      </PopupBox>
    </div>
  )
}
