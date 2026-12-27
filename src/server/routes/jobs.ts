import { Hono } from 'hono'
import { sqlite } from '../db/index'
import { requireSession, requireAdmin } from '../auth'

const jobRoutes = new Hono()

jobRoutes.get('/api/jobs', requireSession, async c => {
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
  const vehicleMap: any = {}
  for (const v of sqlite.query('SELECT id, plate FROM vehicles').all() as any) {
    vehicleMap[v.id] = v.plate
  }
  const mappedJobs = jobs.map(j => ({ ...j, plate: vehicleMap[j.vehicle_id] || null }))
  return c.json({ jobs: mappedJobs, total: jobs.length })
})

jobRoutes.post('/api/jobs', requireSession, async c => {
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
  const stmt: any = sqlite.query(`SELECT id, status FROM vehicles WHERE id = ?`)
  const vehicleResult = stmt.get([vehicleId])
  if (!vehicleResult) {
    return c.json({ error: 'Vehicle not found' }, 400)
  }
  if (vehicleResult.status === 'retired') {
    return c.json({ error: 'Vehicle is retired' }, 409)
  }
  let assigneeCheckResult: any = null
  if (assignee !== null) {
    const assigneeStmt: any = sqlite.query(`SELECT id FROM users WHERE username = ?`)
    assigneeCheckResult = assigneeStmt.get([assignee])
  }
  if (assigneeCheckResult && !assigneeCheckResult) {
    return c.json({ error: 'Assignee not found' }, 400)
  }
  const nowDate = new Date().toISOString().split('T')[0]
  sqlite.exec(`INSERT INTO jobs (vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at) VALUES (?, ?, ?, ?, 'open', ?, ?, ?, ?, NULL)`, [vehicleId, title, body.description ?? '', priority, dueDate === null ? 'NULL' : `'${dueDate}'`, assignee === null ? 'NULL' : `'${assignee}'`, costCents, nowDate])
  const stmt2: any = sqlite.query(`SELECT id, vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at FROM jobs WHERE id = last_insert_rowid()`)
  const job = stmt2.get() as any
  return c.json({ id: job.id, ...job }, 201)
})

jobRoutes.patch('/api/jobs/:id', requireSession, async c => {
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
  sqlite.exec('UPDATE jobs SET title=?, description=?, priority=?, status=?, completed_at=?, due_date=?, assignee=?, cost_cents=? WHERE id = ?', [update.title, update.description, update.priority, update.status, update.completedAt, update.dueDate, update.assignee, update.costCents, id])
  const stmt: any = sqlite.query(`SELECT id, vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at FROM jobs WHERE id = ?`)
  const job = stmt.get() as any
  return c.json({ id: job.id, ...job })
})

jobRoutes.delete('/api/jobs/:id', requireSession, requireAdmin, async c => {
  const id = c.req.param('id')
  sqlite.exec(`DELETE FROM jobs WHERE id = ?`, [id])
  return c.status(204)
})

export { jobRoutes }
