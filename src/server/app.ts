import { Hono } from 'hono'
import { Database } from 'bun:sqlite'
import { existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATABASE_PATH = process.env.DATABASE_PATH || './data/fleet.sqlite'

if (!existsSync(join(process.cwd(), 'data'))) {
  mkdirSync(join(process.cwd(), 'data'), { recursive: true })
}

const sqlite = new Database(DATABASE_PATH, { create: true })
sqlite.exec(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS vehicles (id INTEGER PRIMARY KEY AUTOINCREMENT, plate TEXT NOT NULL UNIQUE, make TEXT NOT NULL, model TEXT NOT NULL, year INTEGER NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', odometer_km INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicle_id INTEGER NOT NULL, title TEXT NOT NULL, description TEXT, priority TEXT NOT NULL, status TEXT NOT NULL, due_date TEXT, assignee TEXT, cost_cents INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, completed_at TEXT)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, username TEXT NOT NULL, expires_at TEXT NOT NULL)`)

import { seed } from './db/seed'

async function init() {
  await seed()
}

init()

const app = new Hono()

import { requireSession, requireAdmin, login, logout, getMe } from './auth'

app.use('*', async (c, next) => {
  await next()
})

app.get('/health', c => c.json({ status: 'ok' }))

app.post('/api/login', async c => {
  let body: any = undefined
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }
  if (!body || !body.username || !body.password) {
    return c.json({ error: 'Missing username or password' }, 400)
  }
  try {
    const result = login(c, body.username, body.password)
    return c.json(result)
  } catch (e: any) {
    return c.json({ error: e.message }, e.status || 500)
  }
})

app.post('/api/logout', requireSession, async c => {
  await logout(c)
  return c.json({ ok: true })
})

app.get('/api/me', requireSession, getMe)

app.get('/api/users', requireSession, async c => {
  const stmt: any = sqlite.query('SELECT username, name, role FROM users')
  return c.json((stmt.all() as any[]))
})

app.get('/api/vehicles', requireSession, async c => {
  const q = c.req.query('q') || ''
  const status = c.req.query('status') || ''
  const type = c.req.query('type') || ''
  let sql = 'SELECT id, plate, make, model, year, type, status, odometer_km, created_at FROM vehicles'
  const params: any[] = []
  if (q) {
    sql += ' WHERE plate LIKE ? OR make LIKE ? OR model LIKE ?'
    params.push(`%${q}%`, `%${q}%`, `%${q}%`)
  }
  if (status) {
    sql += ' AND status = ?'
    params.push(status)
  }
  if (type) {
    sql += ' AND type = ?'
    params.push(type)
  }
  sql += ' ORDER BY plate'
  const stmt: any = sqlite.query(sql)
  const vehicles = stmt.all(...params) as any[]
  return c.json({ vehicles, total: vehicles.length })
})

app.get('/api/vehicles/:id', requireSession, async c => {
  const id = c.req.param('id')
  const stmt: any = sqlite.query(`SELECT id, plate, make, model, year, type, status, odometer_km, created_at FROM vehicles WHERE id = ?`).get()
  const vehicle = stmt as any
  if (!vehicle) {
    return c.json({ error: 'Not found' }, 404)
  }
  const stmt2: any = sqlite.query(`SELECT id, vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at FROM jobs WHERE vehicle_id = ? ORDER BY id DESC`).all([id])
  const jobs = (stmt2.all() as any[]) as any[] as any[]
  return c.json({ ...vehicle, jobs })
})

app.post('/api/vehicles', requireSession, requireAdmin, async c => {
  let body: any = undefined
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }
  if (!body || !body.plate || !body.make || !body.model || !body.year || !body.type) {
    return c.json({ error: 'Missing required fields' }, 400)
  }
  const plate = body.plate.trim().toUpperCase()
  if (plate.length < 2 || plate.length > 12) {
    return c.json({ error: 'Plate must be 2-12 characters' }, 400)
  }
  const make = body.make.trim()
  if (make.length < 1 || make.length > 40) {
    return c.json({ error: 'Make must be 1-40 characters' }, 400)
  }
  const model = body.model.trim()
  if (model.length < 1 || model.length > 40) {
    return c.json({ error: 'Model must be 1-40 characters' }, 400)
  }
  const year = body.year
  if (!Number.isInteger(year) || year < 1980 || year > 2030) {
    return c.json({ error: 'Year must be 1980-2030' }, 400)
  }
  const odometerKm = body.odometerKm ?? 0
  if (!Number.isInteger(odometerKm) || odometerKm < 0) {
    return c.json({ error: 'Odometer must be non-negative integer' }, 400)
  }
  const status = body.status ?? 'active'
  if (!['active', 'workshop', 'retired'].includes(status)) {
    return c.json({ error: 'Invalid status' }, 400)
  }
  const stmt: any = sqlite.query(`SELECT id FROM vehicles WHERE plate = ?`).get()
  if (stmt.get()) {
    return c.json({ error: 'Plate already exists' }, 409)
  }
  const now = new Date().toISOString().split('T')[0]
  sqlite.exec(`INSERT INTO vehicles (plate, make, model, year, type, status, odometer_km, created_at) VALUES ('${plate}', '${make}', '${model}', ${year}, '${body.type}', '${status}', ${odometerKm}, '${now}')`)
  const stmt2: any = sqlite.query(`SELECT id, plate, make, model, year, type, status, odometer_km, created_at FROM vehicles WHERE id = last_insert_rowid()`)
  const vehicle = stmt2.get() as any
  return c.json({ id: vehicle.id, ...vehicle }, 201)
})

app.patch('/api/vehicles/:id', requireSession, requireAdmin, async c => {
  const id = c.req.param('id')
  let body: any = undefined
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }
  const update: any = {}
  if (body.plate !== undefined) {
    const plate = body.plate.trim().toUpperCase()
    if (plate.length < 2 || plate.length > 12) {
      return c.json({ error: 'Plate must be 2-12 characters' }, 400)
    }
    update.plate = plate
  }
  if (body.make !== undefined) {
    const make = body.make.trim()
    if (make.length < 1 || make.length > 40) {
      return c.json({ error: 'Make must be 1-40 characters' }, 400)
    }
    update.make = make
  }
  if (body.model !== undefined) {
    const model = body.model.trim()
    if (model.length < 1 || model.length > 40) {
      return c.json({ error: 'Model must be 1-40 characters' }, 400)
    }
    update.model = model
  }
  if (body.year !== undefined) {
    const year = body.year
    if (!Number.isInteger(year) || year < 1980 || year > 2030) {
      return c.json({ error: 'Year must be 1980-2030' }, 400)
    }
    update.year = year
  }
  if (body.type !== undefined) {
    if (!['van', 'truck', 'car', 'bus'].includes(body.type)) {
      return c.json({ error: 'Invalid type' }, 400)
    }
    update.type = body.type
  }
  if (body.status !== undefined) {
    if (!['active', 'workshop', 'retired'].includes(body.status)) {
      return c.json({ error: 'Invalid status' }, 400)
    }
    update.status = body.status
  }
  if (body.odometerKm !== undefined) {
    const odometerKm = body.odometerKm
    if (!Number.isInteger(odometerKm) || odometerKm < 0) {
      return c.json({ error: 'Odometer must be non-negative integer' }, 400)
    }
    update.odometer_km = odometerKm
  }
  sqlite.exec(`UPDATE vehicles SET ? WHERE id = ?`, JSON.stringify(update), [id])
  const stmt: any = sqlite.query(`SELECT id, plate, make, model, year, type, status, odometer_km, created_at FROM vehicles WHERE id = ?`, [id])
  const vehicle = stmt.get() as any
  return c.json({ id: vehicle.id, ...vehicle })
})

app.delete('/api/vehicles/:id', requireSession, requireAdmin, async c => {
  const id = c.req.param('id')
  sqlite.exec(`DELETE FROM jobs WHERE vehicle_id = ?`, [id])
sqlite.exec(`DELETE FROM vehicles WHERE id = ?`, [id])
  return c.json({})
})

app.get('/api/jobs', requireSession, async c => {
  const status = c.req.query('status') || ''
  const vehicleId = c.req.query('vehicleId') || ''
  const assignee = c.req.query('assignee') || ''
  let sql = 'SELECT id, vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at FROM jobs'
  const params: any[] = []
  if (status) {
    sql += ' WHERE status = ?'
    params.push(status)
  }
  if (vehicleId) {
    sql += ' AND vehicle_id = ?'
    params.push(vehicleId)
  }
  if (assignee) {
    sql += ' AND assignee = ?'
    params.push(assignee)
  }
  sql += ' ORDER BY id'
  const stmt: any = sqlite.query(sql)
  const jobs = stmt.all(...params) as any[]
  return c.json({ jobs, total: jobs.length })
})

app.post('/api/jobs', requireSession, async c => {
  let body: any = undefined
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }
  if (!body || !body.vehicleId || !body.title) {
    return c.json({ error: 'Missing required fields' }, 400)
  }
  const vehicleId = body.vehicleId
  const title = body.title.trim()
  if (title.length < 1 || title.length > 120) {
    return c.json({ error: 'Title must be 1-120 characters' }, 400)
  }
  const priority = body.priority ?? 'medium'
  if (!['low', 'medium', 'high'].includes(priority)) {
    return c.json({ error: 'Invalid priority' }, 400)
  }
  const dueDate = body.dueDate ?? null
  const assignee = body.assignee !== undefined ? body.assignee : null
  const costCents = body.costCents ?? 0
  if (!Number.isInteger(costCents) || costCents < 0) {
    return c.json({ error: 'Cost must be non-negative integer' }, 400)
  }
  const stmt: any = sqlite.query(`SELECT id FROM vehicles WHERE id = ?`).get() as any
  if (!stmt.get()) {
    return c.json({ error: 'Vehicle not found' }, 400)
  }
  const assigneeCheck = assignee !== null ? sqlite.query(`SELECT id FROM users WHERE username = ?`).get() as any : null
  if (assignee !== null && assigneeCheck && !assigneeCheck.get()) {
    return c.json({ error: 'Assignee not found' }, 400)
  }
  const now = new Date().toISOString().split('T')[0]
  sqlite.exec(`INSERT INTO jobs (vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at) VALUES (${vehicleId}, '${title}', '${body.description ?? ""}', '${priority}', 'open', ${dueDate === null ? 'NULL' : `'${dueDate}'`}, ${assignee === null ? 'NULL' : `'${assignee}'`}, ${costCents}, '${now}', NULL)`)
  const stmt2: any = sqlite.query(`SELECT id, vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at FROM jobs WHERE id = last_insert_rowid()`)
  const job = stmt2.get() as any
  return c.json({ id: job.id, ...job }, 201)
})

app.patch('/api/jobs/:id', requireSession, async c => {
  const id = c.req.param('id')
  let body: any = undefined
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }
  const update: any = {}
  if (body.title !== undefined) {
    const title = body.title.trim()
    if (title.length < 1 || title.length > 120) {
      return c.json({ error: 'Title must be 1-120 characters' }, 400)
    }
    update.title = title
  }
  if (body.description !== undefined) {
    update.description = body.description === null ? null : body.description
  }
  if (body.priority !== undefined) {
    if (!['low', 'medium', 'high'].includes(body.priority)) {
      return c.json({ error: 'Invalid priority' }, 400)
    }
    update.priority = body.priority
  }
  if (body.status !== undefined) {
    if (!['open', 'in_progress', 'done'].includes(body.status)) {
      return c.json({ error: 'Invalid status' }, 400)
    }
    if (body.status === 'done') {
      update.completedAt = new Date().toISOString().split('T')[0]
    } else {
      update.completedAt = null
    }
    update.status = body.status
  }
  if (body.dueDate !== undefined) {
    update.dueDate = body.dueDate === null ? null : body.dueDate
  }
  if (body.assignee !== undefined) {
    update.assignee = body.assignee === null ? null : body.assignee
  }
  if (body.costCents !== undefined) {
    const costCents = body.costCents
    if (!Number.isInteger(costCents) || costCents < 0) {
      return c.json({ error: 'Cost must be non-negative integer' }, 400)
    }
    update.costCents = costCents
  }
  sqlite.exec(`UPDATE jobs SET ? WHERE id = ?`, JSON.stringify(update), [id])
  const stmt: any = sqlite.query(`SELECT id, vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at FROM jobs WHERE id = ?`).get() as any
  const job = stmt.get() as any
  return c.json({ id: job.id, ...job })
})

app.delete('/api/jobs/:id', requireSession, requireAdmin, async c => {
  const id = c.req.param('id')
  sqlite.exec(`DELETE FROM jobs WHERE id = ?`, [id])
  return c.json({})
})

app.get('/api/summary', requireSession, async c => {
  const now = new Date()
  const today = now.toISOString().split('T')[0]
  const stmt: any = sqlite.query(`SELECT status, count(*) as cnt FROM vehicles GROUP BY status`)
  const vehicles = { active: 0, workshop: 0, retired: 0 }
  (stmt.all() as any[]).forEach(row => {
    vehicles[row.status as keyof typeof vehicles] = (row.cnt as number)
  })
  const stmt2: any = sqlite.query(`SELECT status, count(*) as cnt FROM jobs WHERE status != 'done' GROUP BY status UNION ALL SELECT 'done', count(*) as cnt FROM jobs WHERE status = 'done'`)
  const jobs = { open: 0, in_progress: 0, done: 0 }
  (stmt2.all() as any[]).forEach(row => {
    jobs[row.status as keyof typeof jobs] = (row.cnt as number)
  })
  const stmt3: any = sqlite.query(`SELECT completed_at, cost_cents FROM jobs WHERE status = 'done'`)
  let overdue = 0
  (stmt3.all() as any[]).forEach(row => {
    const dueDate = row.due_date
    if (dueDate && dueDate < today) {
      overdue++
    }
  })
  const stmt4: any = sqlite.query(`SELECT completed_at, cost_cents FROM jobs WHERE status = 'done'`)
  const costByMonth: { month: string; costCents: number }[] = []
  for (let i = 0; i < 6; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const month = date.toISOString().slice(0, 7)
    const sum = stmt4.query(`SELECT SUM(cost_cents) FROM jobs WHERE completed_at LIKE ?`, [`${month}%`])((stmt4.query(`SELECT SUM(cost_cents) FROM jobs WHERE completed_at LIKE ?`, [`${month}%`]).all() as any[]).reduce((sum: number, row: any) => sum + (row.cost_cents as number), 0)
    costByMonth.push({ month, costCents: sum })
  }
  const stmt5: any = sqlite.query(`SELECT v.id, v.plate, COALESCE(SUM(j.cost_cents), 0) as cost_cents FROM vehicles v LEFT JOIN jobs j ON v.id = j.vehicle_id AND j.status = 'done' GROUP BY v.id ORDER BY cost_cents DESC LIMIT 5`)
  const topVehicles = (stmt5.all() as any[]).map(row => ({ id: row.id, plate: row.plate, costCents: row.cost_cents as number }))
  return c.json({ vehicles, jobs, overdue, costByMonth, topVehicles })
})

app.get('/api/vehicles.csv', requireSession, async c => {
  const stmt: any = sqlite.query(`SELECT plate, make, model, year, type, status, odometer_km FROM vehicles`)
  const rows = (stmt.all() as any[]) as any[]
  let csv = 'plate,make,model,year,type,status,odometer_km\n'
  rows.forEach(row => {
    csv += `"${row.plate}","${row.make}","${row.model}",${row.year},"${row.type}","${row.status}",${row.odometer_km}\n`
  })
  return c.text(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=vehicles.csv' } })
})

app.onError((err, c) => {
  return c.json({ error: err.message }, (err as any).status || 500)
})

app.get('*', async c => {
  const path = c.req.path
  if (path.startsWith('/api') || path === '/health' || path === '/login' || path === '/logout' || path === '/me' || path === '/users' || path === '/vehicles' || path === '/vehicles/:id' || path === '/jobs' || path === '/jobs/:id' || path === '/summary' || path === '/vehicles.csv') {
    return c.json({ error: 'Not found' }, 404)
  }
  try {
    const html = await Bun.file('dist/index.html').text()
    return c.html(html)
  } catch {
    return c.text('Not found', 404)
  }
})

export { app }
