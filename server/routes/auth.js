import express from 'express'
import bcrypt from 'bcryptjs'
import { getDb } from '../db/client.js'
import { createTokenForUser, revokeToken, authRequired } from '../middleware/auth.js'
import { writeAuditLog } from '../utils/audit.js'

const router = express.Router()

router.post('/login', (req, res) => {
  const { username, password } = req.body || {}

  if (!username || !password) {
    return res.status(400).json({ message: '用户名或密码不能为空' })
  }

  const db = getDb()
  const user = db
    .prepare(`
      SELECT u.id, u.username, u.password_hash, u.display_name, u.status, u.role_id,
             r.code AS role_code, r.name AS role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.username = ?
    `)
    .get(username)

  if (!user) {
    return res.status(401).json({ message: '用户名或密码错误' })
  }

  if (user.status !== 'active') {
    return res.status(403).json({ message: '账号已被禁用' })
  }

  const passwordMatch = bcrypt.compareSync(password, user.password_hash)

  if (!passwordMatch) {
    return res.status(401).json({ message: '用户名或密码错误' })
  }

  db.prepare('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?').run(user.id)
  const token = createTokenForUser(user)
  writeAuditLog(db, {
    module: 'auth',
    action: 'login',
    targetType: 'user',
    targetId: user.id,
    detail: { username: user.username },
    operatorUserId: user.id,
  })

  const { password_hash: _, ...safeUser } = user
  return res.json({ token, user: safeUser })
})

router.post('/logout', authRequired, (req, res) => {
  revokeToken(req.token)
  const db = getDb()
  writeAuditLog(db, {
    module: 'auth',
    action: 'logout',
    targetType: 'user',
    targetId: req.user.id,
    detail: { username: req.user.username },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '已退出登录' })
})

router.get('/me', authRequired, (req, res) => {
  const { password_hash: _, ...safeUser } = req.user
  return res.json(safeUser)
})

export default router
