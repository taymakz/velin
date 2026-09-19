/* Backup center: manual/auto snapshots of the local platform + delivery
   settings plus multiple auto-backup schedules. No backend yet, so this
   mirrors lib/platform-settings.ts - localStorage-backed with a tiny
   pub-sub so the page reads through useSyncExternalStore and re-renders
   when any card saves. Payloads are stored alongside their records;
   retention pruning keeps only the newest N auto backups per schedule. */

import type { DeliverySettings } from "./delivery-settings"
import { createLocalStore } from "./local-store"
import type { PlatformSettings } from "./platform-settings"

export const BACKUP_FREQUENCIES = ["daily", "weekly", "monthly"] as const
export type BackupFrequency = (typeof BACKUP_FREQUENCIES)[number]

export const BACKUP_FREQUENCY_LABELS: Record<BackupFrequency, string> = {
  daily: "روزانه",
  weekly: "هفتگی",
  monthly: "ماهانه",
}

/** Everything a snapshot can bundle. Settings are always included. */
export const BACKUP_SCOPES = ["settings", "audit", "app-logs"] as const
export type BackupScope = (typeof BACKUP_SCOPES)[number]

export const BACKUP_SCOPE_LABELS: Record<BackupScope, string> = {
  settings: "تنظیمات پلتفرم و حمل‌ونقل",
  audit: "لاگ حسابرسی",
  "app-logs": "لاگ برنامه",
}

/** Tabular dataset embedded in a snapshot (first 200 rows). Shape matches
    the exporter tables so snapshots can be re-exported later. */
export interface BackupDatasetTable {
  title: string
  subtitle: string
  columns: { key: string; label: string }[]
  rows: Record<string, string>[]
}

export type BackupKind = "manual" | "auto"

export interface BackupSchedule {
  id: string
  enabled: boolean
  frequency: BackupFrequency
  /** HH:MM, 24h - checked client-side once a minute. */
  time: string
  /** How many auto backups of this schedule to keep. */
  retention: number
  scopes: BackupScope[]
  /** ISO timestamp of the last auto run, or null. */
  lastAutoRunAt: string | null
}

export interface BackupSnapshot {
  version: 1
  app: "velin-admin"
  createdAt: string
  platform: PlatformSettings
  delivery: DeliverySettings
  datasets?: Partial<Record<"audit" | "app-logs", BackupDatasetTable>>
}

export interface BackupRecord {
  id: string
  name: string
  createdAt: string
  sizeBytes: number
  kind: BackupKind
  scopes: BackupScope[]
  /** Auto records remember their schedule for per-schedule retention. */
  scheduleId?: string
}

export interface BackupState {
  schedules: BackupSchedule[]
  records: BackupRecord[]
  payloads: Record<string, BackupSnapshot>
}

export const defaultBackupSchedule: Omit<
  BackupSchedule,
  "id" | "lastAutoRunAt"
> = {
  enabled: false,
  frequency: "daily",
  time: "03:00",
  retention: 7,
  scopes: ["settings"],
}

export const defaultBackupState: BackupState = {
  schedules: [],
  records: [],
  payloads: {},
}

const STORAGE_KEY = "velin-backups"

const backupStore = createLocalStore<BackupState>({
  storageKey: STORAGE_KEY,
  fallback: defaultBackupState,
  parse: (raw) => {
    if (typeof raw !== "object" || raw === null) return null
    const parsed = raw as Partial<BackupState> & {
      schedule?: unknown
      lastAutoRunAt?: unknown
    }
    let schedules: BackupSchedule[] = []
    if (Array.isArray(parsed.schedules)) {
      schedules = parsed.schedules
        .map(asScheduleItem)
        .filter((s): s is BackupSchedule => s !== null)
    } else {
      // Migrate the legacy single schedule (pre multi-schedule).
      const legacy = asLegacySchedule(
        parsed.schedule,
        typeof parsed.lastAutoRunAt === "string" ? parsed.lastAutoRunAt : null
      )
      if (legacy) schedules = [legacy]
    }
    const records = Array.isArray(parsed.records)
      ? parsed.records
          .map(asRecord)
          .filter((r): r is BackupRecord => r !== null)
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      : []
    const payloads =
      typeof parsed.payloads === "object" && parsed.payloads !== null
        ? (parsed.payloads as Record<string, BackupSnapshot>)
        : {}
    return { schedules, records, payloads }
  },
})

export const subscribeBackupState = backupStore.subscribe

export function getBackupStateSnapshot(): string {
  return backupStore.getSnapshot()
}

export const getServerBackupStateSnapshot = backupStore.getServerSnapshot

function asScopes(value: unknown): BackupScope[] {
  if (!Array.isArray(value)) return ["settings"]
  const out = value.filter(
    (s): s is BackupScope =>
      s === "settings" || s === "audit" || s === "app-logs"
  )
  return out.length > 0 ? out : ["settings"]
}

function asScheduleItem(value: unknown): BackupSchedule | null {
  if (typeof value !== "object" || value === null) return null
  const v = value as Partial<BackupSchedule>
  if (typeof v.id !== "string" || !v.id) return null
  const frequency =
    v.frequency === "daily" ||
    v.frequency === "weekly" ||
    v.frequency === "monthly"
      ? v.frequency
      : ("daily" as BackupFrequency)
  const time =
    typeof v.time === "string" && /^\d{2}:\d{2}$/.test(v.time)
      ? v.time
      : "03:00"
  const retention =
    typeof v.retention === "number" && v.retention >= 1 && v.retention <= 90
      ? Math.floor(v.retention)
      : 7
  return {
    id: v.id,
    enabled: v.enabled === true,
    frequency,
    time,
    retention,
    scopes: asScopes(v.scopes),
    lastAutoRunAt: typeof v.lastAutoRunAt === "string" ? v.lastAutoRunAt : null,
  }
}

/** Legacy single-schedule shape → one schedule item (reads never throw). */
function asLegacySchedule(
  value: unknown,
  lastAutoRunAt: string | null
): BackupSchedule | null {
  if (typeof value !== "object" || value === null) return null
  const v = value as {
    enabled?: unknown
    frequency?: unknown
    time?: unknown
    retention?: unknown
  }
  const frequency =
    v.frequency === "daily" ||
    v.frequency === "weekly" ||
    v.frequency === "monthly"
      ? v.frequency
      : ("daily" as BackupFrequency)
  const time =
    typeof v.time === "string" && /^\d{2}:\d{2}$/.test(v.time)
      ? v.time
      : "03:00"
  const retention =
    typeof v.retention === "number" && v.retention >= 1 && v.retention <= 90
      ? Math.floor(v.retention)
      : 7
  return {
    id: "default",
    enabled: v.enabled === true,
    frequency,
    time,
    retention,
    scopes: ["settings"],
    lastAutoRunAt,
  }
}

function asRecord(value: unknown): BackupRecord | null {
  if (typeof value !== "object" || value === null) return null
  const v = value as Partial<BackupRecord>
  if (typeof v.id !== "string" || typeof v.createdAt !== "string") return null
  if (!Array.isArray(v.scopes)) return null
  return {
    id: v.id,
    name: typeof v.name === "string" ? v.name : "نسخه پشتیبان",
    createdAt: v.createdAt,
    sizeBytes: typeof v.sizeBytes === "number" ? v.sizeBytes : 0,
    kind: v.kind === "auto" ? "auto" : "manual",
    scopes: asScopes(v.scopes),
    ...(typeof v.scheduleId === "string" ? { scheduleId: v.scheduleId } : {}),
  }
}

export function readBackupState(): BackupState {
  return backupStore.read()
}

function persist(state: BackupState) {
  backupStore.write(state)
}

function randomId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`
}

export function addBackupSchedule(): BackupSchedule {
  const current = readBackupState()
  const item: BackupSchedule = {
    ...defaultBackupSchedule,
    id: randomId("sch"),
    lastAutoRunAt: null,
  }
  persist({ ...current, schedules: [...current.schedules, item] })
  return item
}

export function saveBackupSchedule(
  id: string,
  patch: Partial<Omit<BackupSchedule, "id">>
) {
  const current = readBackupState()
  persist({
    ...current,
    schedules: current.schedules.map((s) =>
      s.id === id ? { ...s, ...patch, id: s.id } : s
    ),
  })
}

export function removeBackupSchedule(id: string) {
  const current = readBackupState()
  persist({
    ...current,
    schedules: current.schedules.filter((s) => s.id !== id),
  })
}

/** Next scheduled run at or after `from` (local wall clock - display only). */
export function nextScheduledRun(
  schedule: Pick<BackupSchedule, "frequency" | "time">,
  from: Date = new Date()
): Date {
  const [h, m] = schedule.time.split(":").map(Number)
  const next = new Date(from)
  next.setHours(h ?? 3, m ?? 0, 0, 0)
  if (next <= from) {
    if (schedule.frequency === "daily") next.setDate(next.getDate() + 1)
    else if (schedule.frequency === "weekly") next.setDate(next.getDate() + 7)
    else next.setMonth(next.getMonth() + 1)
  }
  return next
}

/** Due when enabled and the scheduled time for today has passed without an
    auto run of this schedule today yet. */
export function isScheduleDue(
  schedule: BackupSchedule,
  now: Date = new Date()
): boolean {
  if (!schedule.enabled) return false
  const [h, m] = schedule.time.split(":").map(Number)
  const today = new Date(now)
  today.setHours(h ?? 3, m ?? 0, 0, 0)
  if (now < today) return false
  if (!schedule.lastAutoRunAt) return true
  const last = new Date(schedule.lastAutoRunAt)
  return (
    last.getFullYear() !== now.getFullYear() ||
    last.getMonth() !== now.getMonth() ||
    last.getDate() !== now.getDate()
  )
}

export function createBackupRecord(
  snapshot: BackupSnapshot,
  opts: {
    kind: BackupKind
    scopes: BackupScope[]
    name?: string
    scheduleId?: string
  }
): BackupRecord {
  const current = readBackupState()
  const sizeBytes = new Blob([JSON.stringify(snapshot)]).size
  const record: BackupRecord = {
    id: randomId("bkp"),
    name:
      opts.name ?? (opts.kind === "auto" ? "پشتیبان خودکار" : "پشتیبان دستی"),
    createdAt: snapshot.createdAt,
    sizeBytes,
    kind: opts.kind,
    scopes: opts.scopes,
    ...(opts.scheduleId ? { scheduleId: opts.scheduleId } : {}),
  }
  let records = [record, ...current.records]
  const payloads = { ...current.payloads, [record.id]: snapshot }
  let schedules = current.schedules
  if (opts.kind === "auto" && opts.scheduleId) {
    // Per-schedule retention - manual records are kept forever, and legacy
    // autos without a scheduleId are left alone.
    const schedule = schedules.find((s) => s.id === opts.scheduleId)
    const retention = schedule?.retention ?? 7
    const autos = records.filter(
      (r) => r.kind === "auto" && r.scheduleId === opts.scheduleId
    )
    const doomed = new Set(autos.slice(retention).map((r) => r.id))
    if (doomed.size > 0) {
      records = records.filter((r) => !doomed.has(r.id))
      for (const id of doomed) delete payloads[id]
    }
    schedules = schedules.map((s) =>
      s.id === opts.scheduleId ? { ...s, lastAutoRunAt: snapshot.createdAt } : s
    )
  }
  persist({ records, payloads, schedules })
  return record
}

export function deleteBackupRecord(id: string) {
  const current = readBackupState()
  const payloads = { ...current.payloads }
  delete payloads[id]
  persist({
    ...current,
    records: current.records.filter((r) => r.id !== id),
    payloads,
  })
}

export function getBackupPayload(id: string): BackupSnapshot | null {
  return readBackupState().payloads[id] ?? null
}

/** Validates an imported file before restore - wrong app or version is
    rejected with a Persian reason. */
export function validateSnapshot(
  value: unknown
): { ok: true; snapshot: BackupSnapshot } | { ok: false; reason: string } {
  if (typeof value !== "object" || value === null) {
    return { ok: false, reason: "ساختار فایل معتبر نیست" }
  }
  const v = value as Partial<BackupSnapshot>
  if (v.app !== "velin-admin" || v.version !== 1) {
    return { ok: false, reason: "این فایل متعلق به ولین نیست" }
  }
  if (typeof v.platform !== "object" || v.platform === null) {
    return { ok: false, reason: "بخش تنظیمات در فایل یافت نشد" }
  }
  if (
    typeof v.delivery !== "object" ||
    v.delivery === null ||
    !Array.isArray((v.delivery as { methods?: unknown }).methods)
  ) {
    return { ok: false, reason: "بخش حمل‌ونقل در فایل یافت نشد" }
  }
  return { ok: true, snapshot: v as BackupSnapshot }
}

const faDateTime = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  dateStyle: "medium",
  timeStyle: "short",
})

export function formatBackupDate(iso: string): string {
  try {
    return faDateTime.format(new Date(iso))
  } catch {
    return iso
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بایت`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} کیلوبایت`
  return `${(kb / 1024).toFixed(2)} مگابایت`
}
