import { Hono } from 'hono'
import { sqlite } from '../db/index'
import { requireSession } from '../auth'

const summaryRoutes = new Hono()

summaryRoutes.get('/api/summary', requireSession, async c => {
  const now = new Date()
  const today = now.toISOString().split('T')[0]
  const stmt: any = sqlite.query('SELECT status, count(*) as cnt FROM vehicles GROUP BY status')
  const vehicles = { active: 0, workshop: 0, retired: 0 }
  const vehicleRows = stmt.all() as any[]
  vehicleRows.forEach((row: any) => {
    vehicles[row.status as keyof typeof vehicles] = Number(row.cnt)
  })
  const stmt2: any = sqlite.query('SELECT status, count(*) as cnt FROM jobs WHERE status != \'done\' GROUP BY status UNION ALL SELECT \'done\', count(*) as cnt FROM jobs WHERE status = \'done\'')
  const jobs = { open: 0, in_progress: 0, done: 0 }
  const jobRows = stmt2.all() as any[]
  jobRows.forEach((row: any) => {
    jobs[row.status as keyof typeof jobs] = Number(row.cnt)
  })
  const stmt3: any = sqlite.query('SELECT completed_at, cost_cents FROM jobs WHERE status = \'done\'')
  let overdue = 0
  const doneJobs = stmt3.all() as any[]
  doneJobs.forEach((row: any) => {
    const dueDate = row.due_date
    if (dueDate && dueDate < today) {
      overdue++
    }
  })
  const stmt4: any = sqlite.query('SELECT completed_at, cost_cents FROM jobs WHERE status = \'done\'')
  const costByMonth: any = []
  for (let i = 0; i < 6; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const month = date.toISOString().slice(0, 7)
    const sumResult = stmt4.query('SELECT SUM(cost_cents) FROM jobs WHERE completed_at LIKE ?', [month + '%'])
    const sumRow = sumResult.all() as any[]
    const sum = sumRow.length > 0 ? Number(sumRow[0].cost_cents || 0) : 0
    costByMonth.push({ month, costCents: sum })
  }
  const stmt5: any = sqlite.query('SELECT v.id, v.plate, COALESCE(SUM(j.cost_cents), 0) as cost_cents FROM vehicles v LEFT JOIN jobs j ON v.id = j.vehicle_id AND j.status = \'done\' GROUP BY v.id ORDER BY cost_cents DESC LIMIT 5')
  const topVehicles = stmt5.all() as any[]
  const topVehiclesMapped = topVehicles.map(row => ({ id: row.id, plate: row.plate, costCents: row.cost_cents as number }))
  return c.json({ vehicles, jobs, overdue, costByMonth, topVehicles: topVehiclesMapped })
})

export { summaryRoutes }
