import { DbUnavailableError, getDb } from './_lib/db'
import { env } from './_lib/env'
import { methodNotAllowed, sendJson, type Handler, withErrors } from './_lib/http'

/** Deployment diagnostics: which region and database this instance runs on. */
const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])

  let database = 'unconfigured'
  try {
    const db = await getDb()
    database = db.mode
  } catch (err) {
    if (!(err instanceof DbUnavailableError)) throw err
  }

  sendJson(res, 200, {
    ok: true,
    service: 'quizquest-api',
    environment: env.environment,
    region: env.region,
    database,
    time: new Date().toISOString(),
  })
}

export default withErrors(handler)
