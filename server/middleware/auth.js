const tokenStore = new Map()
const revokedTokens = new Set()

export function createTokenForUser(user) {
  const token = `${user.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`
  tokenStore.set(token, user)
  return token
}

export function revokeToken(token) {
  revokedTokens.add(token)
  tokenStore.delete(token)
}

export function authRequired(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''

  if (!token || revokedTokens.has(token) || !tokenStore.has(token)) {
    return res.status(401).json({ message: '未登录或登录已失效' })
  }

  req.token = token
  req.user = tokenStore.get(token)
  next()
}
