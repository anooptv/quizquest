import { requireUser } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { sendJson, withErrors } from './_lib/http.js';
function parseChoices(json) {
    try {
        const parsed = JSON.parse(json);
        return Array.isArray(parsed) ? parsed.map((c) => String(c)) : [];
    }
    catch {
        return [];
    }
}
/**
 * GET /api/themes — the six built-in quiz themes with their full template
 * question sets, so the parent's "New quiz" wizard can prefill an editor.
 */
const handler = async (req, res) => {
    if (req.method !== 'GET')
        return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Allowed: GET' } });
    const auth = await requireUser(req, res);
    if (!auth)
        return;
    if (auth.user.role !== 'parent' && auth.claims.role !== 'superadmin') {
        return sendJson(res, 403, { error: { code: 'forbidden', message: 'Parent access required.' } });
    }
    const db = await getDb();
    const themes = await db.all('SELECT * FROM quiz_themes ORDER BY sort ASC, id ASC');
    const templates = await db.all('SELECT theme_id, question, choices, answer_index, points FROM template_questions ORDER BY theme_id ASC, position ASC, id ASC');
    const byTheme = new Map();
    for (const t of templates) {
        const list = byTheme.get(t.theme_id) ?? [];
        list.push({
            question: t.question,
            choices: parseChoices(t.choices),
            answerIndex: t.answer_index,
            points: t.points,
        });
        byTheme.set(t.theme_id, list);
    }
    sendJson(res, 200, {
        themes: themes.map((t) => ({
            id: t.id,
            key: t.key,
            name: t.name,
            tagline: t.tagline,
            icon: t.icon,
            tone: t.tone,
            sort: t.sort,
            questions: byTheme.get(t.id) ?? [],
        })),
    });
};
export default withErrors(handler);
