export async function verifySession(request: Request, env: Env): Promise<Response> {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json({ valid: false, error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || !('sessionId' in body)) {
    return Response.json({ valid: false, error: 'sessionId is required' }, { status: 400 })
  }

  const { sessionId } = body as { sessionId?: unknown }

  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    return Response.json({ valid: false, error: 'sessionId must be a non-empty string' }, { status: 400 })
  }

  const session = await env.DB.prepare(
    'SELECT user_id, expires_at FROM sessions WHERE id = ?'
  )
    .bind(sessionId)
    .first<{ user_id: string; expires_at: number }>()

  if (!session || session.expires_at < Date.now()) {
    return Response.json({ valid: false })
  }

  return Response.json({ valid: true, userId: session.user_id })
}
