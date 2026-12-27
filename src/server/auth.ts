import { Hono } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { HTTPException } from 'hono/http-exception'
import { Database } from 'bun:sqlite'
import { existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATABASE_PATH = process.env.DATABASE_PATH || './data/fleet.sqlite'

if (!existsSync(join(process.cwd(), 'data'))) {
  mkdirSync(join(process.cwd(), 'data'), { recursive: true })
}

const sqlite = new Database(DATABASE_PATH, { create: true })

export function requireSession(c: any) {
  const token = getCookie(c, 'fleet_session')
  if (!token) {
    return c.json({ error: 'Sign in first' }, 401)
  }
  const result = sqlite.query(`SELECT username FROM sessions WHERE token = '${token}' AND expires_at > '${new Date().toISOString()}'`)
  const row = result.get() as { username: string } | null
  if (!row) {
    return c.json({ error: 'Session expired' }, 401)
  }
  c.set('user', { username: row.username })
  return c.next()
}

export function requireAdmin(c: any) {
  const user = c.get('user')
  if (!user || user.role !== 'admin') {
    return c.json({ error: 'Admin required' }, 403)
  }
  return c.next()
}

export function login(c: any, username: string, password: string): { username: string; name: string; role: string } {
  const result = sqlite.query(`SELECT username, name, role, password_hash FROM users WHERE username = '${username}'`)
  const row = result.get() as { username: string; name: string; role: string; passwordHash: string } | null
  if (!row) {
    throw new HTTPException(401, { message: 'Invalid credentials' })
  }
  const valid = Bun.password.verify(password, row.passwordHash)
  if (!valid) {
    throw new HTTPException(401, { message: 'Invalid credentials' })
  }
  const token = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  sqlite.exec(`INSERT INTO sessions (token, username, expires_at) VALUES ('${token}', '${row.username}', '${expiresAt}')`)
  setCookie(c, 'fleet_session', token, { httpOnly: true, sameSite: 'Lax', path: '/', maxAge: 604800 })
  return { username: row.username, name: row.name, role: row.role }
}

export function logout(c: any) {
  const token = getCookie(c, 'fleet_session')
  if (token) {
    sqlite.exec(`DELETE FROM sessions WHERE token = '${token}'`)
    deleteCookie(c, 'fleet_session')
  }
  return c.json({ ok: true })
}

export function getMe(c: any) {
  const user = c.get('user')
  if (!user) {
    return c.json({ error: 'Sign in first' }, 401)
  }
  const result = sqlite.query(`SELECT username, name, role FROM users WHERE username = '${user.username}'`)
  const row = result.get() as { username: string; name: string; role: string } | null
  if (!row) {
    return c.json({ error: 'User not found' }, 404)
  }
  return { username: row.username, name: row.name, role: row.role }
}
