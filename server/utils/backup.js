import fs from 'fs'
import path from 'path'
import { closeDb, reopenDb } from '../db/client.js'

export function createBackup({ dbPath, backupDir, operatorUserId, db, note = '' }) {
  fs.mkdirSync(backupDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const fileName = `shengsibu-backup-${stamp}.db`
  const targetPath = path.join(backupDir, fileName)

  db.exec('PRAGMA wal_checkpoint(TRUNCATE);')
  fs.copyFileSync(dbPath, targetPath)

  db.prepare('INSERT INTO backup_records (file_name, file_path, created_by, note) VALUES (?, ?, ?, ?)').run(
    fileName,
    targetPath,
    operatorUserId,
    note,
  )

  return { fileName, targetPath }
}

export function restoreBackup({ sourcePath, dbPath }) {
  if (!fs.existsSync(sourcePath)) {
    throw new Error('备份文件不存在')
  }

  closeDb()
  fs.copyFileSync(sourcePath, dbPath)
  reopenDb()
}
