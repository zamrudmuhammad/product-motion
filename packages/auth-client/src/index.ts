export interface AuthApiBinding {
  fetch: typeof fetch
}

export interface VerifySessionResult {
  valid: boolean
  userId?: string
}

export async function verifySession(
  authApi: AuthApiBinding,
  sessionId: string
): Promise<VerifySessionResult> {
  const response = await authApi.fetch('https://auth-api/verify-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  })

  if (!response.ok) {
    return { valid: false }
  }

  try {
    const data = (await response.json()) as VerifySessionResult
    return data
  } catch {
    return { valid: false }
  }
}
