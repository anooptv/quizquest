import { audit } from '../_lib/audit.js';
import { getDb } from '../_lib/db.js';
import { methodNotAllowed, sendError, sendJson, withErrors } from '../_lib/http.js';
import { loadOwnedQuiz } from '../_lib/quizOwner.js';
import { validateSettings } from '../_lib/quizValidate.js';
export function parseChoices(json) {
    try {
        const parsed = JSON.parse(json);
        return Array.isArray(parsed) ? parsed.map((c) => String(c)) : [];
    }
    catch {
        return [];
    }
}
function publicQuiz(q) {
    return {
        id: q.id,
        title: q.title,
        description: q.description,
        status: q.status,
        timeLimitSec: q.time_limit_sec,
        shuffleQuestions: q.shuffle_questions === 1,
        shuffleChoices: q.shuffle_choices === 1,
        passPercent: q.pass_percent,
        allowRetake: q.allow_retake === 1,
        themeId: q.theme_id,
        createdAt: q.created_at,
        updatedAt: q.updated_at,
    };
}
/**
 * GET/PATCH/DELETE /api/quizzes/:id — the editor payload (settings, ordered
 * questions, active assignments) and settings updates.
 */
const handler = async (req, res) => {
    const access = await loadOwnedQuiz(req, res);
    if (!access)
        return;
    const { auth, quiz } = access;
    const db = await getDb();
    if (req.method === 'GET') {
        const questions = await db.all('SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY position ASC, id ASC', [quiz.id]);
        const assignments = await db.all('SELECT child_id, active FROM quiz_assignments WHERE quiz_id = ?', [quiz.id]);
        return sendJson(res, 200, {
            quiz: publicQuiz(quiz),
            questions: questions.map((q) => ({
                id: q.id,
                position: q.position,
                question: q.question,
                choices: parseChoices(q.choices),
                answerIndex: q.answer_index,
                points: q.points,
                timeSec: q.time_sec,
            })),
            assignments: assignments.filter((a) => a.active === 1).map((a) => a.child_id),
        });
    }
    if (req.method === 'PATCH') {
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const parsed = validateSettings(body, true);
        if (parsed.error || !parsed.value) {
            return sendError(res, 400, 'invalid_quiz', parsed.error ?? 'Invalid quiz settings.');
        }
        const v = parsed.value;
        const sets = [];
        const params = [];
        if (v.title !== undefined) {
            sets.push('title = ?');
            params.push(v.title);
        }
        if (v.description !== undefined) {
            sets.push('description = ?');
            params.push(v.description);
        }
        if (v.timeLimitSec !== undefined) {
            sets.push('time_limit_sec = ?');
            params.push(v.timeLimitSec);
        }
        if (v.shuffleQuestions !== undefined) {
            sets.push('shuffle_questions = ?');
            params.push(v.shuffleQuestions ? 1 : 0);
        }
        if (v.shuffleChoices !== undefined) {
            sets.push('shuffle_choices = ?');
            params.push(v.shuffleChoices ? 1 : 0);
        }
        if (v.passPercent !== undefined) {
            sets.push('pass_percent = ?');
            params.push(v.passPercent);
        }
        if (v.allowRetake !== undefined) {
            sets.push('allow_retake = ?');
            params.push(v.allowRetake ? 1 : 0);
        }
        if (v.status !== undefined) {
            sets.push('status = ?');
            params.push(v.status);
        }
        if (sets.length === 0)
            return sendError(res, 400, 'nothing_to_update', 'Nothing to update.');
        sets.push('updated_at = CURRENT_TIMESTAMP');
        params.push(quiz.id);
        await db.run(`UPDATE quizzes SET ${sets.join(', ')} WHERE id = ?`, params);
        await audit(auth.user.id, 'quiz.updated', 'quiz', quiz.id, quiz.title);
        const fresh = await db.get('SELECT * FROM quizzes WHERE id = ?', [quiz.id]);
        return sendJson(res, 200, { quiz: fresh ? publicQuiz(fresh) : null });
    }
    if (req.method === 'DELETE') {
        await db.run('DELETE FROM quizzes WHERE id = ?', [quiz.id]);
        await audit(auth.user.id, 'quiz.deleted', 'quiz', quiz.id, quiz.title);
        return sendJson(res, 200, { ok: true });
    }
    methodNotAllowed(res, ['GET', 'PATCH', 'DELETE']);
};
export default withErrors(handler);
