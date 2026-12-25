import { getDb } from './db.js'

/** Best-effort audit trail for support/debugging — never breaks the main flow. */
export async function audit(
  actorId: number | null,
  action: string,
  targetType?: string,
  targetId?: number | string,
  detail?: string,
): Promise<void> {
  try {
    const db = await getDb()
    await db.run(
      'INSERT INTO audit_log (actor_id, action, target_type, target_id, detail) VALUES (?, ?, ?, ?, ?)',
      [actorId, action, targetType ?? null, targetId != null ? String(targetId) : null, detail ?? null],
    )
  } catch (err) {
    console.error('[audit] failed:', err)
  }
}
