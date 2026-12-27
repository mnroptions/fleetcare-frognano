import { expect, test } from 'bun:test'
import { app } from '../src/server/app'

test('login valid credentials', async () => {
  const res = await app.request('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'demouser', password: 'demouser' })
  })
  expect(res.status).toBe(200)
  const json = await res.json()
  expect(json.username).toBe('demouser')
  expect(json.role).toBe('member')
})

test('login invalid credentials', async () => {
  const res = await app.request('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'demouser', password: 'wrong' })
  })
  expect(res.status).toBe(401)
})

test('login missing fields', async () => {
  const res = await app.request('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'demouser' })
  })
  expect(res.status).toBe(400)
})

test('login no body', async () => {
  const res = await app.request('/api/login', { method: 'POST' })
  expect(res.status).toBe(400)
})

test('logout clears session', async () => {
  const res1 = await app.request('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'demouser', password: 'demouser' })
  })
  const cookie1 = res1.headers.get('set-cookie')
  expect(res1.status).toBe(200)

  const res2 = await app.request('/api/logout', {
    method: 'POST',
    headers: { Cookie: cookie1! }
  })
  expect(res2.status).toBe(200)

  const res3 = await app.request('/api/me', {
    method: 'GET',
    headers: { Cookie: cookie1! }
  })
  expect(res3.status).toBe(401)
})

test('api/me without session', async () => {
  const res = await app.request('/api/me')
  expect(res.status).toBe(401)
})

test('api/users without session', async () => {
  const res = await app.request('/api/users')
  expect(res.status).toBe(401)
})

test('api/me with valid session', async () => {
  const res1 = await app.request('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'demouser', password: 'demouser' })
  })
  const cookie1 = res1.headers.get('set-cookie')
  const res2 = await app.request('/api/me', {
    method: 'GET',
    headers: { Cookie: cookie1! }
  })
  expect(res2.status).toBe(200)
  const json = await res2.json()
  expect(json.username).toBe('demouser')
})

test('admin login', async () => {
  const res = await app.request('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'demoadmin', password: 'demoadmin' })
  })
  expect(res.status).toBe(200)
  const json = await res.json()
  expect(json.role).toBe('admin')
})
