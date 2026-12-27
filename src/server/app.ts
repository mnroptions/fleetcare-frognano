import { Hono } from 'hono'
import { vehicleRoutes } from './routes/vehicles'
import { jobRoutes } from './routes/jobs'
import { summaryRoutes } from './routes/summary'

const app = new Hono()
app.get('/health', c => c.json({ status: 'ok' }))
app.route('/api', vehicleRoutes)
app.route('/api', jobRoutes)
app.route('/api', summaryRoutes)

export { app }
