import { Hono } from 'hono'
import { login, logout, getMe } from '../auth'

const authRoutes = new Hono()

authRoutes.post('/signin', async c => {
  const body = await c.req.json() as { username: string; password: string }
  try {
    const result = login(c, body.username, body.password)
    return c.json(result)
  } catch (e: any) {
    return c.json({ error: e.message }, e.status)
  }
})

authRoutes.post('/signout', async c => {
  try {
    await logout(c)
    return c.json({ ok: true })
  } catch (e: any) {
    return c.json({ error: e.message }, e.status)
  }
})

authRoutes.get('/me', async c => {
  try {
    return getMe(c)
  } catch (e: any) {
    return c.json({ error: e.message }, e.status)
  }
})

export { authRoutes }
