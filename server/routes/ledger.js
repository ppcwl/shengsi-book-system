import express from 'express'
import { getDb } from '../db/client.js'
import { authRequired } from '../middleware/auth.js'
import { requireRoles } from '../middleware/permission.js'
import { writeAuditLog } from '../utils/audit.js'
import { deriveMoralJudgement } from '../utils/domain.js'
import { ROLE_CODES } from '../utils/constants.js'

const router = express.Router()
router.use(authRequired)

// 获取生灵完整历史记录
router.get('/:id/history', (req, res) => {
  const db = getDb()
  const { id } = req.params
  const soul = db.prepare('SELECT id, soul_code, name FROM souls WHERE id = ?').get(id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })

  const lifespanChanges = db
    .prepare(`
      SELECT lc.*, u.display_name AS operator_name
      FROM lifespan_changes lc
      LEFT JOIN users u ON lc.operator_user_id = u.id
      WHERE lc.soul_id = ?
      ORDER BY lc.created_at DESC
    `)
    .all(id)

  const deathEvents = db
    .prepare(`
      SELECT de.*, u.display_name AS operator_name
      FROM death_events de
      LEFT JOIN users u ON de.operator_user_id = u.id
      WHERE de.soul_id = ?
      ORDER BY de.created_at DESC
    `)
    .all(id)

  return res.json({ soul, lifespanChanges, deathEvents })
})

// 阳寿增减
router.post('/:id/lifespan-adjust', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { id } = req.params
  const { change_type, amount, reason } = req.body || {}

  if (!['increase', 'decrease', 'set'].includes(change_type)) {
    return res.status(400).json({ message: 'change_type 需为 increase / decrease / set' })
  }

  const soul = db.prepare('SELECT * FROM souls WHERE id = ?').get(id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })
  if (soul.is_locked) return res.status(423).json({ message: '该魂魄已被锁定' })

  const parsedAmount = Number(amount)
  if (isNaN(parsedAmount) || parsedAmount < 0) {
    return res.status(400).json({ message: '阳寿调整量必须为非负数' })
  }

  let newValue
  if (change_type === 'set') {
    newValue = parsedAmount
  } else if (change_type === 'increase') {
    newValue = soul.remaining_lifespan + parsedAmount
  } else {
    newValue = Math.max(0, soul.remaining_lifespan - parsedAmount)
  }

  db.prepare('UPDATE souls SET remaining_lifespan = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newValue, id)
  db.prepare(
    'INSERT INTO lifespan_changes (soul_id, change_type, amount, before_value, after_value, reason, operator_user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, change_type, parsedAmount, soul.remaining_lifespan, newValue, reason || '无', req.user.id)

  writeAuditLog(db, {
    module: 'ledger',
    action: 'lifespan_adjust',
    targetType: 'soul',
    targetId: id,
    detail: { change_type, amount: parsedAmount, before: soul.remaining_lifespan, after: newValue, reason },
    operatorUserId: req.user.id,
  })

  return res.json({ before: soul.remaining_lifespan, after: newValue })
})

// 锁魂
router.post('/:id/lock', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { id } = req.params
  const { reason = '' } = req.body || {}

  const soul = db.prepare('SELECT * FROM souls WHERE id = ?').get(id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })

  db.prepare('UPDATE souls SET is_locked = 1, lock_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(reason, id)
  writeAuditLog(db, {
    module: 'ledger',
    action: 'lock_soul',
    targetType: 'soul',
    targetId: id,
    detail: { name: soul.name, reason },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '魂魄已锁定', soul_code: soul.soul_code })
})

// 解锁魂魄
router.post('/:id/unlock', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { id } = req.params

  const soul = db.prepare('SELECT * FROM souls WHERE id = ?').get(id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })

  db.prepare('UPDATE souls SET is_locked = 0, lock_reason = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id)
  writeAuditLog(db, {
    module: 'ledger',
    action: 'unlock_soul',
    targetType: 'soul',
    targetId: id,
    detail: { name: soul.name },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '魂魄已解锁', soul_code: soul.soul_code })
})

// 标记阳寿已尽
router.post('/:id/mark-expired', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { id } = req.params
  const { reason = '阳寿耗尽' } = req.body || {}

  const soul = db.prepare('SELECT * FROM souls WHERE id = ?').get(id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })
  if (soul.is_locked) return res.status(423).json({ message: '该魂魄已被锁定' })

  const fromStatus = soul.life_status
  const toStatus = '阳寿已尽'

  db.prepare("UPDATE souls SET life_status = '阳寿已尽', remaining_lifespan = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id)
  db.prepare(
    'INSERT INTO death_events (soul_id, event_type, from_status, to_status, reason, operator_user_id) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, 'expire', fromStatus, toStatus, reason, req.user.id)

  writeAuditLog(db, {
    module: 'ledger',
    action: 'mark_expired',
    targetType: 'soul',
    targetId: id,
    detail: { name: soul.name, reason, from_status: fromStatus },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '已标记阳寿已尽', soul_code: soul.soul_code })
})

// 勾魂
router.post('/:id/summon', requireRoles(ROLE_CODES.JUDGE, ROLE_CODES.REAPER), (req, res) => {
  const db = getDb()
  const { id } = req.params
  const { reason = '阴差勾魂' } = req.body || {}

  const soul = db.prepare('SELECT * FROM souls WHERE id = ?').get(id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })
  if (soul.is_locked) return res.status(423).json({ message: '该魂魄已被锁定' })

  const fromStatus = soul.life_status
  const toStatus = '阳寿已尽'

  db.prepare("UPDATE souls SET life_status = '阳寿已尽', remaining_lifespan = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id)
  db.prepare(
    'INSERT INTO death_events (soul_id, event_type, from_status, to_status, reason, operator_user_id) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, 'summon', fromStatus, toStatus, reason, req.user.id)

  writeAuditLog(db, {
    module: 'ledger',
    action: 'summon_soul',
    targetType: 'soul',
    targetId: id,
    detail: { name: soul.name, reason },
    operatorUserId: req.user.id,
  })

  // 自动加入轮回队列
  db.prepare(`
    INSERT OR IGNORE INTO reincarnation_queue (soul_id, queue_status, notes)
    VALUES (?, 'queued', ?)
  `).run(id, '由阴差勾魂后自动入队')

  return res.json({ message: '勾魂操作完成，已加入轮回队列', soul_code: soul.soul_code })
})

// 善恶修改（判官及以上）
router.post('/:id/moral-update', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { id } = req.params
  const { virtue_points, sin_points } = req.body || {}

  const soul = db.prepare('SELECT * FROM souls WHERE id = ?').get(id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })
  if (soul.is_locked) return res.status(423).json({ message: '该魂魄已被锁定' })

  const newVirtue = virtue_points !== undefined ? Number(virtue_points) : soul.virtue_points
  const newSin = sin_points !== undefined ? Number(sin_points) : soul.sin_points
  const newJudgement = deriveMoralJudgement(newVirtue, newSin)

  db.prepare(
    'UPDATE souls SET virtue_points = ?, sin_points = ?, moral_judgement = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
  ).run(newVirtue, newSin, newJudgement, id)

  writeAuditLog(db, {
    module: 'ledger',
    action: 'moral_update',
    targetType: 'soul',
    targetId: id,
    detail: {
      before: { virtue: soul.virtue_points, sin: soul.sin_points },
      after: { virtue: newVirtue, sin: newSin, judgement: newJudgement },
    },
    operatorUserId: req.user.id,
  })

  return res.json({ virtue_points: newVirtue, sin_points: newSin, moral_judgement: newJudgement })
})

export default router
