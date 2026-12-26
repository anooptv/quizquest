import { DbUnavailableError, getDb } from './_lib/db.js';
import { env } from './_lib/env.js';
import { methodNotAllowed, sendJson, withErrors } from './_lib/http.js';
/** Deployment diagnostics: which region and database this instance runs on. */
const handler = async (req, res) => {
    if (req.method !== 'GET')
        return methodNotAllowed(res, ['GET']);
    let database = 'unconfigured';
    try {
        const db = await getDb();
        database = db.mode;
    }
    catch (err) {
        if (!(err instanceof DbUnavailableError))
            throw err;
    }
    sendJson(res, 200, {
        ok: true,
        service: 'quizquest-api',
        environment: env.environment,
        region: env.region,
        database,
        time: new Date().toISOString(),
    });
};
export default withErrors(handler);
