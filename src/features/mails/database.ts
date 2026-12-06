// =====================================================================
// database.ts (mails) : อ่าน / เพิ่ม / แก้ / ลบ ชุดเมล (ตาราง mail_sets)
// ใช้ชั้นออฟไลน์ (offlineData) → ใช้ได้ตอนไม่มีเน็ต แล้วซิงค์ทีหลัง
// =====================================================================
import { deleteRow, insertRow, listRows, updateRow } from '@/shared/offline/offlineData'
import type { Row } from '@/shared/offline/localStore'
import type { TrashItem } from '../AppFeature'
import { DEFAULT_FIELD_COUNT, type MailField, type MailSet } from './types'

export const MAILS_TABLE = 'mail_sets'

function rowToMailSet(row: Row): MailSet {
  return {
    id: row.id,
    title: (row.title as string) ?? '',
    fields: (row.fields as MailField[]) ?? [],
    orderNumber: (row.order_number as number) ?? 0,
    createdAt: row.created_at as string,
    // ยังไม่ได้รัน 017_mail_status.sql = ยังไม่ใช้ + ไม่มีวันหมดอายุ
    isUsed: Boolean(row.is_used),
    expiresOn: (row.expires_on as string | null | undefined) || null,
  }
}

/** เรียงตามลำดับ แล้วตามเวลาสร้าง */
function sortSets(first: MailSet, second: MailSet) {
  return first.orderNumber - second.orderNumber || first.createdAt.localeCompare(second.createdAt)
}

/** ดึงชุดเมลทั้งหมด (ที่ไม่อยู่ในถังขยะ) */
export async function getAllMailSets(): Promise<MailSet[]> {
  const rows = await listRows(MAILS_TABLE)
  return rows
    .filter((row) => !row.deleted_at)
    .map(rowToMailSet)
    .sort(sortSets)
}

/** เพิ่มชุดใหม่ คืน id ของชุดที่เพิ่ม (ไม่ส่ง fields มา = ช่องว่าง DEFAULT_FIELD_COUNT ช่อง) */
export async function addMailSet(orderNumber: number, fields?: MailField[]): Promise<string> {
  const newFields = fields ?? Array.from({ length: DEFAULT_FIELD_COUNT }, () => ({ label: '', value: '' }))
  return insertRow(MAILS_TABLE, { title: '', fields: newFields, order_number: orderNumber })
}

/**
 * แยกข้อความที่วางมา เป็นช่องข้อมูล ช่องละ 1 บรรทัด (ตัดช่องว่างหัวท้าย ข้ามบรรทัดว่าง)
 * เช่น "a@b.com\n1234\nอื่นๆ" → 3 ช่อง
 */
export function splitTextToValues(text: string): string[] {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** แก้ชื่อ / ช่องข้อมูลของชุด */
export async function saveMailSet(setId: string, changes: { title: string; fields: MailField[] }) {
  await updateRow(MAILS_TABLE, setId, { title: changes.title, fields: changes.fields })
}

/**
 * ตั้งวันหมดอายุ ('YYYY-MM-DD' / null = ไม่มี)
 * แยกจาก saveMailSet เพราะต้องรัน 017_mail_status.sql ก่อน — ถ้ายังไม่ได้รัน ชื่อ/ช่องข้อมูลจะยังบันทึกได้ตามปกติ
 */
export async function setMailSetExpire(setId: string, expiresOn: string | null) {
  await updateRow(MAILS_TABLE, setId, { expires_on: expiresOn })
}

/** ติ๊ก ใช้แล้ว / ยังไม่ใช้ */
export async function setMailSetUsed(setId: string, isUsed: boolean) {
  await updateRow(MAILS_TABLE, setId, { is_used: isUsed })
}

/** ย้ายไปถังขยะ */
export async function moveMailSetToTrash(setId: string) {
  await updateRow(MAILS_TABLE, setId, { deleted_at: new Date().toISOString() })
}

// ---------------------------------------------------------------------
// ถังขยะ + สำรองข้อมูล
// ---------------------------------------------------------------------

export async function getMailTrashItems(): Promise<TrashItem[]> {
  const rows = await listRows(MAILS_TABLE)
  return rows
    .filter((row) => row.deleted_at)
    .sort((first, second) => String(second.deleted_at).localeCompare(String(first.deleted_at)))
    .map((row) => {
      const set = rowToMailSet(row)
      return {
        id: set.id,
        title: set.title || 'ชุดเมลไม่มีชื่อ',
        // ไม่โชว์ค่าจริงในถังขยะ (มีรหัสผ่าน) บอกแค่จำนวนช่อง
        previewText: `${set.fields.length} ช่องข้อมูล`,
        deletedAt: row.deleted_at as string,
      }
    })
}

export async function bringMailSetBack(setId: string) {
  await updateRow(MAILS_TABLE, setId, { deleted_at: null })
}

export async function deleteMailSetForever(setId: string) {
  await deleteRow(MAILS_TABLE, setId)
}

/** ดึงทั้งหมด (สำหรับสำรองข้อมูล) */
export async function getAllMailSetsForBackup() {
  return listRows(MAILS_TABLE)
}
