import bcrypt from 'bcryptjs'
import { ROLE_CODES, ROLE_NAMES } from '../utils/constants.js'
import { deriveMoralJudgement } from '../utils/domain.js'

const roleSeed = [
  { code: ROLE_CODES.YAMA, name: ROLE_NAMES[ROLE_CODES.YAMA], description: '拥有全部权限的冥府主理人' },
  { code: ROLE_CODES.JUDGE, name: ROLE_NAMES[ROLE_CODES.JUDGE], description: '负责判定生死、善恶与轮回' },
  { code: ROLE_CODES.REAPER, name: ROLE_NAMES[ROLE_CODES.REAPER], description: '负责勾魂、上报魂魄状态' },
  { code: ROLE_CODES.VIEWER, name: ROLE_NAMES[ROLE_CODES.VIEWER], description: '仅可查看系统数据' },
]

const userSeed = [
  { username: 'yama', display_name: '酆都阎君', role: ROLE_CODES.YAMA },
  { username: 'judge', display_name: '崔判官', role: ROLE_CODES.JUDGE },
  { username: 'reaper', display_name: '黑无常', role: ROLE_CODES.REAPER },
  { username: 'viewer', display_name: '生死簿录事', role: ROLE_CODES.VIEWER },
]

const soulSeed = [
  ['SOUL-1001', '李长生', '人族', '男', 43, '东土长安', '镖师', '大唐', '在世', 82, 37, 42, 8],
  ['SOUL-1002', '白灵', '狐族', '女', 120, '青丘', '药师', '青丘', '在世', 180, 116, 55, 6],
  ['SOUL-1003', '玄石', '石灵', '无', 300, '昆仑山', '守山灵', '昆仑', '滞留人间', 420, 12, 20, 17],
  ['SOUL-1004', '赤牙', '狼妖', '男', 67, '北荒', '山匪', '北荒', '阳寿已尽', 95, 0, 4, 51],
  ['SOUL-1005', '云娘', '人族', '女', 26, '江南', '绣娘', '江南', '在世', 76, 52, 36, 12],
  ['SOUL-1006', '墨尘', '鬼修', '男', 88, '幽都', '游魂', '幽都', '滞留人间', 60, 4, 7, 33],
  ['SOUL-1007', '小禾', '人族', '女', 15, '河洛', '村童', '河洛', '在世', 70, 65, 28, 1],
  ['SOUL-1008', '铁背', '龟族', '男', 210, '东海', '舟师', '东海', '已入轮回', 260, 0, 48, 15],
  ['SOUL-1009', '沈轻舟', '人族', '男', 58, '姑苏', '商贾', '姑苏', '阳寿已尽', 90, 0, 18, 19],
  ['SOUL-1010', '霜月', '兔妖', '女', 39, '月华林', '舞姬', '月华林', '在世', 110, 77, 31, 14],
  ['SOUL-1011', '岳沉', '人族', '男', 72, '蜀地', '医官', '蜀地', '魂魄消散', 88, 0, 63, 4],
  ['SOUL-1012', '阿骨', '骷髅精', '男', 140, '白骨岭', '守墓人', '白骨岭', '阳寿已尽', 155, 0, 9, 41],
]

export function seedDatabase(db) {
  const insertRole = db.prepare('INSERT INTO roles (code, name, description) VALUES (?, ?, ?)')
  roleSeed.forEach((role) => insertRole.run(role.code, role.name, role.description))

  const roleRows = db.prepare('SELECT id, code FROM roles').all()
  const roleMap = Object.fromEntries(roleRows.map((item) => [item.code, item.id]))
  const passwordHash = bcrypt.hashSync('123456', 10)
  const insertUser = db.prepare(
    'INSERT INTO users (username, password_hash, display_name, role_id, status) VALUES (?, ?, ?, ?, ?)',
  )

  userSeed.forEach((user) => {
    insertUser.run(user.username, passwordHash, user.display_name, roleMap[user.role], 'active')
  })

  const insertSoul = db.prepare(`
    INSERT INTO souls (
      soul_code, name, species, gender, age, birth_place, identity_title, current_region,
      life_status, initial_lifespan, remaining_lifespan, virtue_points, sin_points,
      moral_judgement, is_locked, lock_reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  soulSeed.forEach((item, index) => {
    const [soulCode, name, species, gender, age, birthPlace, identityTitle, currentRegion, lifeStatus, initialLifespan, remainingLifespan, virtuePoints, sinPoints] = item
    insertSoul.run(
      soulCode,
      name,
      species,
      gender,
      age,
      birthPlace,
      identityTitle,
      currentRegion,
      lifeStatus,
      initialLifespan,
      remainingLifespan,
      virtuePoints,
      sinPoints,
      deriveMoralJudgement(virtuePoints, sinPoints),
      index === 2 ? 1 : 0,
      index === 2 ? '昆仑山结界观察中' : '',
    )
  })

  const users = db.prepare('SELECT id, username FROM users').all()
  const userMap = Object.fromEntries(users.map((user) => [user.username, user.id]))
  const souls = db.prepare('SELECT id, soul_code, remaining_lifespan, life_status FROM souls').all()
  const soulMap = Object.fromEntries(souls.map((soul) => [soul.soul_code, soul]))

  const insertLifespan = db.prepare(
    'INSERT INTO lifespan_changes (soul_id, change_type, amount, before_value, after_value, reason, operator_user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
  insertLifespan.run(soulMap['SOUL-1001'].id, 'decrease', 5, 42, 37, '凡间擅改命数，扣减五年阳寿', userMap.judge)
  insertLifespan.run(soulMap['SOUL-1002'].id, 'increase', 12, 104, 116, '行医济世，嘉奖十二年阳寿', userMap.judge)

  const insertDeathEvent = db.prepare(
    'INSERT INTO death_events (soul_id, event_type, from_status, to_status, reason, operator_user_id) VALUES (?, ?, ?, ?, ?, ?)',
  )
  insertDeathEvent.run(soulMap['SOUL-1004'].id, 'expire', '在世', '阳寿已尽', '北荒旧案终结，阳寿自然耗尽', userMap.judge)
  insertDeathEvent.run(soulMap['SOUL-1009'].id, 'summon', '阳寿已尽', '滞留人间', '阴差已锁定魂魄踪迹，待押回地府', userMap.reaper)

  const insertQueue = db.prepare(
    'INSERT INTO reincarnation_queue (soul_id, queue_status, target_realm, next_identity, next_birth_place, next_initial_lifespan, scheduled_at, notes) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)',
  )
  insertQueue.run(soulMap['SOUL-1004'].id, 'assigned', '畜生道', '北山赤狼', '北荒雪原', 35, '恶业深重，暂判入畜生道')
  insertQueue.run(soulMap['SOUL-1009'].id, 'queued', null, null, null, null, '待判官复核后分配轮回')

  const insertRecord = db.prepare(
    'INSERT INTO reincarnation_records (soul_id, realm, new_identity, new_birth_place, new_initial_lifespan, operator_user_id) VALUES (?, ?, ?, ?, ?, ?)',
  )
  insertRecord.run(soulMap['SOUL-1008'].id, '天道', '东海巡潮灵官', '东海龙宫', 180, userMap.judge)

  const insertAudit = db.prepare(
    'INSERT INTO audit_logs (module, action, target_type, target_id, detail_json, operator_user_id) VALUES (?, ?, ?, ?, ?, ?)',
  )
  insertAudit.run('auth', 'seed_users', 'system', 'init', JSON.stringify({ accounts: userSeed.map((user) => user.username) }), userMap.yama)
  insertAudit.run('souls', 'seed_souls', 'system', 'init', JSON.stringify({ count: soulSeed.length }), userMap.yama)
}
