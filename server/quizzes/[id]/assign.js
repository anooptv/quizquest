import { audit } from '../../_lib/audit.js';
import { getDb } from '../../_lib/db.js';
import { methodNotAllowed, sendError, sendJson, withErrors } from '../../_lib/http.js';
import { loadOwnedQuiz } from '../../_lib/quizOwner.js';
/**
 * POST /api/quizzes/:id/assign — set exactly which learners this quiz is
 * active for. Body: `{ childIds: number[] }`. Replaces prior assignments;
 * rows are upserted with `active` flags so attempt history is preserved.
 *
 * Only the owner parent's own children are accepted.
 */
const handler = async (req, res) => {
    const access = await loadOwnedQuiz(req, res);
    if (!access)
        return;
    const { auth, quiz } = access;
    if (req.method !== 'POST')
        return methodNotAllowed(res, ['POST']);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const raw = Array.isArray(body.childIds) ? body.childIds : null;
    if (!raw)
        return sendError(res, 400, 'invalid_child_ids', 'Expected a "childIds" array.');
    const ids = new Set();
    for (const item of raw) {
        const id = Number(item);
        if (!Number.isInteger(id) || id <= 0)
            return sendError(res, 400, 'invalid_child_ids', 'Invalid learner id.');
        ids.add(id);
    }
    if (ids.size > 100)
        return sendError(res, 400, 'too_many', 'Assign to at most 100 learners at once.');
    const db = await getDb();
    // Ownership check: every child must belong to this parent.
    for (const id of ids) {
        const child = await db.get('SELECT id FROM children WHERE id = ? AND parent_id = ?', [id, auth.user.id]);
        if (!child)
            return sendError(res, 400, 'invalid_child_ids', 'One or more learners do not belong to you.');
    }
    const existing = await db.all('SELECT child_id FROM quiz_assignments WHERE quiz_id = ?', [quiz.id]);
    const existingSet = new Set(existing.map((r) => r.child_id));
    for (const id of ids) {
        if (existingSet.has(id)) {
            await db.run('UPDATE quiz_assignments SET active = 1 WHERE quiz_id = ? AND child_id = ?', [quiz.id, id]);
        }
        else {
            await db.run('INSERT INTO quiz_assignments (quiz_id, child_id, assigned_by, active) VALUES (?, ?, ?, 1)', [quiz.id, id, auth.user.id]);
        }
    }
    for (const id of existingSet) {
        if (!ids.has(id))
            await db.run('UPDATE quiz_assignments SET active = 0 WHERE quiz_id = ? AND child_id = ?', [quiz.id, id]);
    }
    await db.run('UPDATE quizzes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [quiz.id]);
    await audit(auth.user.id, 'quiz.assigned', 'quiz', quiz.id, `${quiz.title}: ${ids.size} learner(s)`);
    sendJson(res, 200, { assigned: [...ids] });
};
export default withErrors(handler);
