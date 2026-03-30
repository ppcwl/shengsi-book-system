import express from 'express'
import { getDb } from '../db/client.js'
import { authRequired } from '../middleware/auth.js'
import { requireRoles } from '../middleware/permission.js'
import { writeAuditLog } from '../utils/audit.js'
import { ROLE_CODES } from '../utils/constants.js'
import { sanitizeSoulPayload, deriveMoralJudgement } from '../utils/domain.js'
import { parseCsv, toCsv } from '../utils/csv.js'

const router = express.Router()
router.use(authRequired)

router.get('/export', (req, res) => {
  const db = getDb()
  const souls = db.prepare('SELECT * FROM souls').all()
  const format = req.query.format || 'json'

  if (format === 'csv') {
    const csv = toCsv(
      souls.map(({ id: _id, is_locked, ...s }) => ({
        ...s,
        is_locked: is_locked ? '是' : '否',
      })),
    )
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename=souls.csv')
    return res.send('\uFEFF' + csv)
  }

  res.setHeader('Content-Disposition', 'attachment; filename=souls.json')
  return res.json(souls)
})

router.get('/', (req, res) => {
  const db = getDb()
  const { page = 1, limit = 20, name, soul_code, life_status, species, current_region, min_virtue, max_virtue, min_sin, max_sin } = req.query

  const conditions = []
  const params = []

  if (name) {
    conditions.push("name LIKE ?")
    params.push(`%${name}%`)
  }

  if (soul_code) {
    conditions.push("soul_code LIKE ?")
    params.push(`%${soul_code}%`)
  }

  if (life_status) {
    conditions.push("life_status = ?")
    params.push(life_status)
  }

  if (species) {
    conditions.push("species = ?")
    params.push(species)
  }

  if (current_region) {
    conditions.push("current_region LIKE ?")
    params.push(`%${current_region}%`)
  }

  if (min_virtue !== undefined) {
    conditions.push("virtue_points >= ?")
    params.push(Number(min_virtue))
  }

  if (max_virtue !== undefined) {
    conditions.push("virtue_points <= ?")
    params.push(Number(max_virtue))
  }

  if (min_sin !== undefined) {
    conditions.push("sin_points >= ?")
    params.push(Number(min_sin))
  }

  if (max_sin !== undefined) {
    conditions.push("sin_points <= ?")
    params.push(Number(max_sin))
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const total = db.prepare(`SELECT COUNT(*) AS count FROM souls ${whereClause}`).get(...params).count
  const pageNum = Math.max(1, Number(page))
  const limitNum = Math.min(100, Math.max(1, Number(limit)))
  const offset = (pageNum - 1) * limitNum

  const rows = db.prepare(`SELECT * FROM souls ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(
    ...params,
    limitNum,
    offset,
  )

  return res.json({ total, page: pageNum, limit: limitNum, rows })
})

router.post('/', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const data = sanitizeSoulPayload(req.body)

  if (!data.soul_code || !data.name) {
    return res.status(400).json({ message: '魂魄编号与姓名为必填项' })
  }

  try {
    const result = db.prepare(`
      INSERT INTO souls (
        soul_code, name, species, gender, age, birth_place, identity_title, current_region,
        life_status, initial_lifespan, remaining_lifespan, virtue_points, sin_points,
        moral_judgement, is_locked, lock_reason
      ) VALUES (
        @soul_code, @name, @species, @gender, @age, @birth_place, @identity_title, @current_region,
        @life_status, @initial_lifespan, @remaining_lifespan, @virtue_points, @sin_points,
        @moral_judgement, @is_locked, @lock_reason
      )
    `).run(data)

    const created = db.prepare('SELECT * FROM souls WHERE id = ?').get(result.lastInsertRowid)
    writeAuditLog(db, {
      module: 'souls',
      action: 'create',
      targetType: 'soul',
      targetId: created.id,
      detail: { soul_code: created.soul_code, name: created.name },
      operatorUserId: req.user.id,
    })

    return res.status(201).json(created)
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ message: `魂魄编号 ${data.soul_code} 已存在` })
    }

    throw err
  }
})

router.get('/:id', (req, res) => {
  const db = getDb()
  const soul = db.prepare('SELECT * FROM souls WHERE id = ?').get(req.params.id)
  if (!soul) return res.status(404).json({ message: '未找到对应生灵' })
  return res.json(soul)
})

router.put('/:id', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const existing = db.prepare('SELECT * FROM souls WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ message: '未找到对应生灵' })
  if (existing.is_locked) return res.status(423).json({ message: '该魂魄已被锁定，不可修改' })

  const data = sanitizeSoulPayload({ ...existing, ...req.body })
  data.moral_judgement = deriveMoralJudgement(data.virtue_points, data.sin_points)

  db.prepare(`
    UPDATE souls SET
      soul_code = @soul_code, name = @name, species = @species, gender = @gender,
      age = @age, birth_place = @birth_place, identity_title = @identity_title,
      current_region = @current_region, life_status = @life_status,
      initial_lifespan = @initial_lifespan, remaining_lifespan = @remaining_lifespan,
      virtue_points = @virtue_points, sin_points = @sin_points,
      moral_judgement = @moral_judgement, is_locked = @is_locked, lock_reason = @lock_reason,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `).run({ ...data, id: req.params.id })

  const updated = db.prepare('SELECT * FROM souls WHERE id = ?').get(req.params.id)
  writeAuditLog(db, {
    module: 'souls',
    action: 'update',
    targetType: 'soul',
    targetId: req.params.id,
    detail: { before: existing, after: updated },
    operatorUserId: req.user.id,
  })

  return res.json(updated)
})

router.post('/import', requireRoles(ROLE_CODES.JUDGE), (req, res) => {
  const db = getDb()
  const { data: rawData, format = 'json' } = req.body || {}

  let records = []

  if (format === 'csv' && typeof rawData === 'string') {
    records = parseCsv(rawData)
  } else if (Array.isArray(rawData)) {
    records = rawData
  } else {
    return res.status(400).json({ message: '数据格式不正确' })
  }

  const insert = db.prepare(`
    INSERT OR IGNORE INTO souls (
      soul_code, name, species, gender, age, birth_place, identity_title, current_region,
      life_status, initial_lifespan, remaining_lifespan, virtue_points, sin_points,
      moral_judgement, is_locked, lock_reason
    ) VALUES (
      @soul_code, @name, @species, @gender, @age, @birth_place, @identity_title, @current_region,
      @life_status, @initial_lifespan, @remaining_lifespan, @virtue_points, @sin_points,
      @moral_judgement, @is_locked, @lock_reason
    )
  `)

  let inserted = 0

  try {
    db.exec('BEGIN')
    for (const item of records) {
      const data = sanitizeSoulPayload(item)
      const result = insert.run(data)
      if (result.changes > 0) inserted++
    }
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
  writeAuditLog(db, {
    module: 'souls',
    action: 'import',
    targetType: 'system',
    targetId: 'batch',
    detail: { total: records.length, inserted },
    operatorUserId: req.user.id,
  })

  return res.json({ total: records.length, inserted })
})

export default router
