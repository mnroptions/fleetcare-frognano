import { Hono } from 'hono'
import { vehicleRoutes } from './routes/vehicles'
import { jobRoutes } from './routes/jobs'
import { summaryRoutes } from './routes/summary'
import { authRoutes } from './routes/auth'

const app = new Hono()
app.get('/health', c => c.json({ status: 'ok' }))

const api = new Hono()
api.route('/auth', authRoutes)
api.route('/vehicles', vehicleRoutes)
api.route('/jobs', jobRoutes)
api.route('/summary', summaryRoutes)

app.route('/api', api)

export { app }
