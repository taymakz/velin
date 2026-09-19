"use client"

import * as React from "react"
import { useSyncExternalStore } from "react"

import {
  addBackupSchedule,
  defaultBackupState,
  getBackupStateSnapshot,
  getServerBackupStateSnapshot,
  removeBackupSchedule,
  saveBackupSchedule,
  subscribeBackupState,
  type BackupSchedule,
  type BackupState,
} from "@/lib/backup-settings"

export interface BackupActions {
  saveSchedule: (id: string, patch: Partial<Omit<BackupSchedule, "id">>) => void
  addSchedule: () => void
  removeSchedule: (id: string) => void
}

/** Live backup center state (server snapshot = defaults, so no hydration
    mismatch); actions persist and re-render every subscriber. */
export function useBackupSettings(): [BackupState, BackupActions] {
  const snapshot = useSyncExternalStore(
    subscribeBackupState,
    getBackupStateSnapshot,
    getServerBackupStateSnapshot
  )
  const state = React.useMemo(
    (): BackupState => ({
      ...defaultBackupState,
      ...(JSON.parse(snapshot) as Partial<BackupState>),
    }),
    [snapshot]
  )
  const actions = React.useMemo<BackupActions>(
    () => ({
      saveSchedule: saveBackupSchedule,
      addSchedule: addBackupSchedule,
      removeSchedule: removeBackupSchedule,
    }),
    []
  )
  return [state, actions]
}
