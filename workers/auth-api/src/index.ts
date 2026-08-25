import { verifySession } from './routes/verify-session'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/verify-session' && request.method === 'POST') {
      return verifySession(request, env)
    }

    return new Response('Not found', { status: 404 })
  },
}
