import { requireSuperadmin } from '../_lib/auth.js';
import { getDb } from '../_lib/db.js';
import { methodNotAllowed, sendJson, withErrors } from '../_lib/http.js';
/** GET /api/admin/children — every learner with its parent (mapping view). */
const handler = async (req, res) => {
    if (req.method !== 'GET')
        return methodNotAllowed(res, ['GET']);
    const auth = await requireSuperadmin(req, res);
    if (!auth)
        return;
    const db = await getDb();
    const children = await db.all(`SELECT c.*, u.name AS parent_name, u.email AS parent_email
       FROM children c
       JOIN users u ON u.id = c.parent_id
      ORDER BY c.created_at DESC, c.id DESC`);
    sendJson(res, 200, { children });
};
export default withErrors(handler);
