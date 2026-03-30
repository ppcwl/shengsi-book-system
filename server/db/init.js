import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { getDb } from './client.js'
import { seedDatabase } from './seed.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const schemaPath = path.resolve(__dirname, 'schema.sql')

export function initializeDatabase() {
  const db = getDb()
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8')
  db.exec(schemaSql)

  const roleCount = db.prepare('SELECT COUNT(*) AS count FROM roles').get().count
  if (roleCount === 0) {
    seedDatabase(db)
  }

  return db
}

// When run directly: node server/db/init.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  initializeDatabase()
  console.log('数据库初始化完成。')
}
