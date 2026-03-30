import express from 'express'
import { getDb, getDbPath } from '../db/client.js'
import { authRequired } from '../middleware/auth.js'
import { requireRoles } from '../middleware/permission.js'
import { writeAuditLog } from '../utils/audit.js'
import { createBackup, restoreBackup } from '../utils/backup.js'
import { ROLE_CODES } from '../utils/constants.js'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const backupDir = path.resolve(__dirname, '..', 'backups')

const router = express.Router()
router.use(authRequired)

router.get('/health', (req, res) => {
  return res.json({ status: 'ok', time: new Date().toISOString() })
})

router.post('/backup', requireRoles(ROLE_CODES.YAMA), (req, res) => {
  const db = getDb()
  const { note = '' } = req.body || {}
  const dbPath = getDbPath()
  const { fileName } = createBackup({ dbPath, backupDir, operatorUserId: req.user.id, db, note })

  writeAuditLog(db, {
    module: 'system',
    action: 'backup',
    targetType: 'system',
    targetId: 'db',
    detail: { fileName, note },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '备份成功', fileName })
})

router.post('/restore', requireRoles(ROLE_CODES.YAMA), (req, res) => {
  const db = getDb()
  const { file_name } = req.body || {}
  if (!file_name) return res.status(400).json({ message: '请选择要恢复的备份文件' })

  const record = db.prepare('SELECT * FROM backup_records WHERE file_name = ?').get(file_name)
  if (!record) return res.status(404).json({ message: '未找到对应备份记录' })

  restoreBackup({ sourcePath: record.file_path, dbPath: getDbPath() })

  writeAuditLog(getDb(), {
    module: 'system',
    action: 'restore',
    targetType: 'system',
    targetId: 'db',
    detail: { fileName: file_name },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '数据库已从备份恢复', fileName: file_name })
})

router.get('/backup/list', requireRoles(ROLE_CODES.YAMA), (req, res) => {
  const db = getDb()
  const records = db.prepare(`
    SELECT br.*, u.display_name AS created_by_name
    FROM backup_records br
    LEFT JOIN users u ON br.created_by = u.id
    ORDER BY br.created_at DESC
  `).all()

  return res.json(records)
})

router.get('/logs', (req, res) => {
  const db = getDb()
  const { module, page = 1, limit = 50, operator_user_id } = req.query
  const conditions = []
  const params = []

  if (module) { conditions.push('module = ?'); params.push(module) }
  if (operator_user_id) { conditions.push('audit_logs.operator_user_id = ?'); params.push(operator_user_id) }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const total = db.prepare(`SELECT COUNT(*) AS count FROM audit_logs ${where}`).get(...params).count
  const pageNum = Math.max(1, Number(page))
  const limitNum = Math.min(100, Math.max(1, Number(limit)))
  const offset = (pageNum - 1) * limitNum

  const rows = db
    .prepare(`
      SELECT audit_logs.*, u.display_name AS operator_name
      FROM audit_logs
      LEFT JOIN users u ON audit_logs.operator_user_id = u.id
      ${where}
      ORDER BY audit_logs.created_at DESC
      LIMIT ? OFFSET ?
    `)
    .all(...params, limitNum, offset)

  return res.json({ total, page: pageNum, limit: limitNum, rows })
})

export default router
