import express from 'express'
import { getDb } from '../db/client.js'
import { authRequired } from '../middleware/auth.js'
import { requireRoles } from '../middleware/permission.js'
import { writeAuditLog } from '../utils/audit.js'
import { ROLE_CODES } from '../utils/constants.js'
import bcrypt from 'bcryptjs'

const router = express.Router()
router.use(authRequired)

router.get('/', (req, res) => {
  const db = getDb()
  const rows = db
    .prepare(`
      SELECT u.id, u.username, u.display_name, u.status, u.role_id, u.created_at, u.last_login_at,
             r.code AS role_code, r.name AS role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ORDER BY u.id
    `)
    .all()

  return res.json(rows)
})

router.post('/', requireRoles(ROLE_CODES.YAMA), (req, res) => {
  const db = getDb()
  const { username, password, display_name, role_id } = req.body || {}

  if (!username || !password || !display_name || !role_id) {
    return res.status(400).json({ message: '用户名、密码、显示名称和角色均为必填项' })
  }

  const passwordHash = bcrypt.hashSync(password, 10)

  try {
    const result = db.prepare(
      'INSERT INTO users (username, password_hash, display_name, role_id, status) VALUES (?, ?, ?, ?, ?)',
    ).run(username, passwordHash, display_name, role_id, 'active')

    const newUser = db
      .prepare(`
        SELECT u.id, u.username, u.display_name, u.status, u.role_id, r.code AS role_code, r.name AS role_name
        FROM users u JOIN roles r ON u.role_id = r.id
        WHERE u.id = ?
      `)
      .get(result.lastInsertRowid)

    writeAuditLog(db, {
      module: 'users',
      action: 'create_user',
      targetType: 'user',
      targetId: newUser.id,
      detail: { username, display_name, role_id },
      operatorUserId: req.user.id,
    })

    return res.status(201).json(newUser)
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ message: '用户名已存在' })
    }

    throw err
  }
})

router.put('/:id', requireRoles(ROLE_CODES.YAMA), (req, res) => {
  const db = getDb()
  const { id } = req.params
  const { display_name, status, role_id, password } = req.body || {}

  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  if (!existing) return res.status(404).json({ message: '用户不存在' })

  const updates = []
  const params = []

  if (display_name) { updates.push('display_name = ?'); params.push(display_name) }
  if (status) { updates.push('status = ?'); params.push(status) }
  if (role_id) { updates.push('role_id = ?'); params.push(role_id) }
  if (password) { updates.push('password_hash = ?'); params.push(bcrypt.hashSync(password, 10)) }

  if (updates.length === 0) return res.status(400).json({ message: '没有可更新的字段' })

  params.push(id)
  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params)

  writeAuditLog(db, {
    module: 'users',
    action: 'update_user',
    targetType: 'user',
    targetId: id,
    detail: { display_name, status, role_id },
    operatorUserId: req.user.id,
  })

  const updated = db
    .prepare(`
      SELECT u.id, u.username, u.display_name, u.status, u.role_id, r.code AS role_code, r.name AS role_name
      FROM users u JOIN roles r ON u.role_id = r.id
      WHERE u.id = ?
    `)
    .get(id)

  return res.json(updated)
})

router.get('/roles', (req, res) => {
  const db = getDb()
  return res.json(db.prepare('SELECT * FROM roles').all())
})

export default router
