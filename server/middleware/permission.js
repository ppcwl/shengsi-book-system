import { ROLE_CODES } from '../utils/constants.js'

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: '未登录' })
    }

    if (allowedRoles.length === 0 || allowedRoles.includes(req.user.role_code) || req.user.role_code === ROLE_CODES.YAMA) {
      return next()
    }

    return res.status(403).json({ message: '当前角色无权执行该操作' })
  }
}
