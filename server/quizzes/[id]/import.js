import { audit } from '../../_lib/audit.js';
import { getDb } from '../../_lib/db.js';
import { methodNotAllowed, sendError, sendJson, withErrors } from '../../_lib/http.js';
import { loadOwnedQuiz } from '../../_lib/quizOwner.js';
import { parseQuizCsv } from '../../_lib/csv.js';
import { str } from '../../_lib/validate.js';
/**
 * POST /api/quizzes/:id/import — CSV upload.
 *
 * Body: `{ csv: string, dryRun?: boolean }`. The file text is parsed and
 * validated server-side (never trusted from the client preview); with
 * `dryRun: true` nothing is written and only the parsed rows + issues come
 * back, so the parent can preview before committing.
 */
const handler = async (req, res) => {
    const access = await loadOwnedQuiz(req, res);
    if (!access)
        return;
    const { auth, quiz } = access;
    if (req.method !== 'POST')
        return methodNotAllowed(res, ['POST']);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const csv = str(body.csv);
    if (!csv)
        return sendError(res, 400, 'empty_csv', 'Paste or upload CSV content first.');
    const dryRun = Boolean(body.dryRun);
    const parsed = parseQuizCsv(csv);
    if (parsed.issues.some((i) => i.line === 1 && i.message.includes('Missing'))) {
        // Header-level failure: nothing importable at all.
        return sendError(res, 400, 'invalid_csv', parsed.issues[0].message);
    }
    if (parsed.rows.length === 0) {
        return sendError(res, 400, 'no_valid_rows', 'No valid question rows found in the CSV.');
    }
    if (dryRun) {
        return sendJson(res, 200, { dryRun: true, importable: parsed.rows.length, total: parsed.total, issues: parsed.issues });
    }
    const db = await getDb();
    const count = await db.get('SELECT COUNT(*) AS n FROM quiz_questions WHERE quiz_id = ?', [quiz.id]);
    const remaining = Math.max(0, 500 - (count?.n ?? 0));
    const rows = parsed.rows.slice(0, remaining);
    if (rows.length === 0) {
        return sendError(res, 400, 'quiz_full', 'This quiz already has the maximum of 500 questions.');
    }
    const max = await db.get('SELECT MAX(position) AS p FROM quiz_questions WHERE quiz_id = ?', [quiz.id]);
    let pos = max?.p ?? 0;
    for (const row of rows) {
        pos += 1;
        await db.run('INSERT INTO quiz_questions (quiz_id, position, question, choices, answer_index, points, time_sec) VALUES (?, ?, ?, ?, ?, ?, ?)', [quiz.id, pos, row.question, JSON.stringify(row.choices), row.answerIndex, row.points, row.timeSec]);
    }
    await db.run('UPDATE quizzes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [quiz.id]);
    await audit(auth.user.id, 'quiz.imported', 'quiz', quiz.id, `${quiz.title}: +${rows.length} questions`);
    const skipped = parsed.rows.length - rows.length;
    const issues = skipped > 0 ? [...parsed.issues, { line: 0, message: `${skipped} row(s) skipped — quiz question cap reached.` }] : parsed.issues;
    sendJson(res, 200, { imported: rows.length, total: parsed.total, issues });
};
export default withErrors(handler);
