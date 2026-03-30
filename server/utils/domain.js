export function deriveMoralJudgement(virtuePoints = 0, sinPoints = 0) {
  const score = Number(virtuePoints) - Number(sinPoints)

  if (score >= 30) return '大善'
  if (score >= 10) return '善'
  if (score <= -30) return '大恶'
  if (score <= -10) return '恶'
  return '中平'
}

export function sanitizeSoulPayload(payload = {}) {
  const virtuePoints = Number(payload.virtue_points ?? 0)
  const sinPoints = Number(payload.sin_points ?? 0)

  return {
    soul_code: String(payload.soul_code ?? '').trim(),
    name: String(payload.name ?? '').trim(),
    species: String(payload.species ?? '').trim(),
    gender: String(payload.gender ?? '').trim(),
    age: Number(payload.age ?? 0),
    birth_place: String(payload.birth_place ?? '').trim(),
    identity_title: String(payload.identity_title ?? '').trim(),
    current_region: String(payload.current_region ?? '').trim(),
    life_status: String(payload.life_status ?? '在世').trim(),
    initial_lifespan: Number(payload.initial_lifespan ?? 0),
    remaining_lifespan: Number(payload.remaining_lifespan ?? payload.initial_lifespan ?? 0),
    virtue_points: virtuePoints,
    sin_points: sinPoints,
    moral_judgement: String(payload.moral_judgement || deriveMoralJudgement(virtuePoints, sinPoints)).trim(),
    is_locked: payload.is_locked ? 1 : 0,
    lock_reason: String(payload.lock_reason ?? '').trim(),
  }
}
