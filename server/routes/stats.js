import express from 'express'
import { getDb } from '../db/client.js'
import { authRequired } from '../middleware/auth.js'

const router = express.Router()
router.use(authRequired)

router.get('/overview', (req, res) => {
  const db = getDb()

  const totalSouls = db.prepare("SELECT COUNT(*) AS count FROM souls").get().count
  const aliveSouls = db.prepare("SELECT COUNT(*) AS count FROM souls WHERE life_status = '在世'").get().count
  const expiredRecent = db.prepare(`
    SELECT COUNT(*) AS count FROM souls
    WHERE life_status = '阳寿已尽' AND updated_at >= datetime('now', '-7 days')
  `).get().count
  const queueCount = db.prepare("SELECT COUNT(*) AS count FROM reincarnation_queue WHERE queue_status != 'completed'").get().count
  const lockedCount = db.prepare("SELECT COUNT(*) AS count FROM souls WHERE is_locked = 1").get().count

  return res.json({ totalSouls, aliveSouls, expiredRecent, queueCount, lockedCount })
})

router.get('/charts', (req, res) => {
  const db = getDb()

  const statusDist = db.prepare(`
    SELECT life_status AS label, COUNT(*) AS value FROM souls GROUP BY life_status
  `).all()

  const realmDist = db.prepare(`
    SELECT target_realm AS label, COUNT(*) AS value
    FROM reincarnation_queue
    WHERE queue_status != 'completed' AND target_realm IS NOT NULL
    GROUP BY target_realm
  `).all()

  const moralDist = db.prepare(`
    SELECT moral_judgement AS label, COUNT(*) AS value FROM souls GROUP BY moral_judgement
  `).all()

  const virtueRanges = [
    { label: '大恶 (<-30)', min: -999, max: -30 },
    { label: '恶 (-30~-10)', min: -29, max: -10 },
    { label: '中平 (-10~10)', min: -9, max: 10 },
    { label: '善 (10~30)', min: 11, max: 30 },
    { label: '大善 (>30)', min: 31, max: 999 },
  ]
  const netScoreDist = virtueRanges.map((range) => {
    const count = db
      .prepare('SELECT COUNT(*) AS count FROM souls WHERE (virtue_points - sin_points) BETWEEN ? AND ?')
      .get(range.min, range.max).count
    return { label: range.label, value: count }
  })

  return res.json({ statusDist, realmDist, moralDist, netScoreDist })
})

export default router
