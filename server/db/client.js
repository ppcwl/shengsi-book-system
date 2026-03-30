import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { DatabaseSync } from 'node:sqlite'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..', '..')
const dbPath = process.env.DB_PATH
  ? path.resolve(rootDir, process.env.DB_PATH)
  : path.resolve(rootDir, 'server/data/shengsibu.db')

let db

function ensureDbDir() {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
}

export function getDbPath() {
  ensureDbDir()
  return dbPath
}

export function getDb() {
  if (!db) {
    ensureDbDir()
    db = new DatabaseSync(dbPath)
    db.exec('PRAGMA foreign_keys = ON;')
    db.exec('PRAGMA journal_mode = WAL;')
  }

  return db
}

export function closeDb() {
  if (db) {
    db.close()
    db = undefined
  }
}

export function reopenDb() {
  closeDb()
  return getDb()
}
