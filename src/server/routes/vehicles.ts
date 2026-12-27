import { Hono } from 'hono'
import { sqlite } from '../db/index'
import { requireSession, requireAdmin } from '../auth'

const vehicleRoutes = new Hono()

vehicleRoutes.get('/api/vehicles', requireSession, async c => {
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

vehicleRoutes.get('/api/vehicles/:id', requireSession, async c => {
  const id = c.req.param('id')
  const stmt: any = sqlite.query(`SELECT id, plate, make, model, year, type, status, odometer_km, created_at FROM vehicles WHERE id = ?`).get()
  const vehicle = stmt as any
  if (!vehicle) {
    return c.json({ error: 'Not found' }, 404)
  }
  const stmt2: any = sqlite.query(`SELECT id, vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at FROM jobs WHERE vehicle_id = ? ORDER BY id DESC`).all(id)
  const jobs = (stmt2.all() as any[]) as any[]
  return c.json({ ...vehicle, jobs })
})

vehicleRoutes.post('/api/vehicles', requireSession, requireAdmin, async c => {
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
  const stmt2: any = sqlite.query('SELECT id, plate, make, model, year, type, status, odometer_km, created_at FROM vehicles WHERE id = ?')
  const vehicle = stmt2.get() as any
  return c.json({ id: vehicle.id, ...vehicle }, 201)
})

vehicleRoutes.patch('/api/vehicles/:id', requireSession, requireAdmin, async c => {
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
  sqlite.exec('UPDATE vehicles SET plate=?, make=?, model=?, year=?, type=?, status=?, odometer_km=?, created_at=? WHERE id = ?', [update.plate, update.make, update.model, update.year, update.type, update.status, update.odometer_km, update.created_at, id])
  const stmt: any = sqlite.query('SELECT id, plate, make, model, year, type, status, odometer_km, created_at FROM vehicles WHERE id = ?')
  const vehicle = stmt.get(id) as any
  return c.json({ id: vehicle.id, ...vehicle })
})

vehicleRoutes.delete('/api/vehicles/:id', requireSession, requireAdmin, async c => {
  const id = c.req.param('id')
  sqlite.exec(`DELETE FROM jobs WHERE vehicle_id = ?`, [id])
  sqlite.exec(`DELETE FROM vehicles WHERE id = ?`, [id])
  return c.status(204)
})

vehicleRoutes.get('/api/vehicles.csv', requireSession, async c => {
  const stmt: any = sqlite.query(`SELECT plate, make, model, year, type, status, odometer_km FROM vehicles`)
  const rows = (stmt.all() as any[]) as any[]
  let csv = 'plate,make,model,year,type,status,odometer_km\n'
  rows.forEach(row => {
    csv += `"${row.plate}","${row.make}","${row.model}",${row.year},"${row.type}","${row.status}",${row.odometer_km}\n`
  })
  return c.text(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=vehicles.csv' } })
})

export { vehicleRoutes }
