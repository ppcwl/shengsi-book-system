import express from 'express'
import { getDb } from '../db/client.js'
import { authRequired } from '../middleware/auth.js'
import { requireRoles } from '../middleware/permission.js'
import { writeAuditLog } from '../utils/audit.js'
import { ROLE_CODES, REALMS } from '../utils/constants.js'

const router = express.Router()
router.use(authRequired)

router.get('/queue', (req, res) => {
  const db = getDb()
  const { status } = req.query
  const where = status ? 'WHERE rq.queue_status = ?' : ''
  const params = status ? [status] : []

  const rows = db
    .prepare(`
      SELECT rq.*, s.name AS soul_name, s.soul_code, s.species, s.life_status,
             u.display_name AS processed_by_name
      FROM reincarnation_queue rq
      JOIN souls s ON rq.soul_id = s.id
      LEFT JOIN users u ON rq.processed_by = u.id
      ${where}
      ORDER BY rq.created_at ASC
    `)
    .all(...params)

  return res.json(rows)
})

router.post('/queue/:id/assign', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { id } = req.params
  const { target_realm, next_identity, next_birth_place, next_initial_lifespan, notes } = req.body || {}

  if (!target_realm || !next_identity || !next_birth_place || !next_initial_lifespan) {
    return res.status(400).json({ message: '轮回道、下任身份、出生地、初始阳寿均为必填项' })
  }

  if (!REALMS.includes(target_realm)) {
    return res.status(400).json({ message: `轮回道须为以下之一：${REALMS.join('、')}` })
  }

  const queueItem = db.prepare("SELECT * FROM reincarnation_queue WHERE id = ? AND queue_status = 'queued'").get(id)
  if (!queueItem) return res.status(404).json({ message: '未找到待处理轮回记录' })

  db.prepare(`
    UPDATE reincarnation_queue
    SET queue_status = 'assigned', target_realm = ?, next_identity = ?, next_birth_place = ?,
        next_initial_lifespan = ?, notes = ?, processed_by = ?, processed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(target_realm, next_identity, next_birth_place, Number(next_initial_lifespan), notes || '', req.user.id, id)

  writeAuditLog(db, {
    module: 'reincarnation',
    action: 'assign',
    targetType: 'reincarnation_queue',
    targetId: id,
    detail: { target_realm, next_identity, next_birth_place, next_initial_lifespan },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '轮回方案已分配' })
})

router.post('/queue/:id/complete', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { id } = req.params

  const queueItem = db.prepare("SELECT * FROM reincarnation_queue WHERE id = ? AND queue_status = 'assigned'").get(id)
  if (!queueItem) return res.status(404).json({ message: '未找到已分配的轮回记录' })

  db.prepare(
    "UPDATE reincarnation_queue SET queue_status = 'completed', processed_at = CURRENT_TIMESTAMP, processed_by = ? WHERE id = ?",
  ).run(req.user.id, id)

  db.prepare(
    'INSERT INTO reincarnation_records (soul_id, realm, new_identity, new_birth_place, new_initial_lifespan, operator_user_id) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(queueItem.soul_id, queueItem.target_realm, queueItem.next_identity, queueItem.next_birth_place, queueItem.next_initial_lifespan, req.user.id)

  db.prepare("UPDATE souls SET life_status = '已入轮回', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(queueItem.soul_id)

  writeAuditLog(db, {
    module: 'reincarnation',
    action: 'complete',
    targetType: 'reincarnation_queue',
    targetId: id,
    detail: { soul_id: queueItem.soul_id, realm: queueItem.target_realm },
    operatorUserId: req.user.id,
  })

  return res.json({ message: '轮回完成，已归档' })
})

router.get('/records', (req, res) => {
  const db = getDb()
  const { soul_id } = req.query
  const where = soul_id ? 'WHERE rr.soul_id = ?' : ''
  const params = soul_id ? [soul_id] : []

  const rows = db
    .prepare(`
      SELECT rr.*, s.name AS soul_name, s.soul_code, u.display_name AS operator_name
      FROM reincarnation_records rr
      JOIN souls s ON rr.soul_id = s.id
      JOIN users u ON rr.operator_user_id = u.id
      ${where}
      ORDER BY rr.created_at DESC
    `)
    .all(...params)

  return res.json(rows)
})

export default router
