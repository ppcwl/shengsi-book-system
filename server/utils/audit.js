export function writeAuditLog(db, { module, action, targetType, targetId, detail, operatorUserId }) {
  db.prepare(
    'INSERT INTO audit_logs (module, action, target_type, target_id, detail_json, operator_user_id) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(module, action, targetType, String(targetId), JSON.stringify(detail ?? {}), operatorUserId)
}
