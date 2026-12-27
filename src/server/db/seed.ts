import { Database } from 'bun:sqlite'
import { mkdirSync, existsSync } from 'node:fs'

const DATABASE_PATH = process.env.DATABASE_PATH || './data/fleet.sqlite'

// Get directory path for mkdirSync
let dirPath: string
if (DATABASE_PATH.startsWith('/')) {
  const lastSlash = DATABASE_PATH.lastIndexOf('/')
  dirPath = lastSlash >= 0 ? DATABASE_PATH.slice(0, lastSlash) : '.'
} else {
  // For relative paths, remove filename
  const lastSlash = DATABASE_PATH.lastIndexOf('/')
  dirPath = lastSlash >= 0 ? DATABASE_PATH.slice(0, lastSlash) : '.'
}
if (!existsSync(dirPath)) {
  mkdirSync(dirPath, { recursive: true })
}

const sqlite = new Database(DATABASE_PATH, { create: true })

sqlite.exec(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  password_hash TEXT NOT NULL
)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plate TEXT NOT NULL UNIQUE,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  odometer_km INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  due_date TEXT,
  assignee TEXT,
  cost_cents INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  completed_at TEXT
)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  expires_at TEXT NOT NULL
)`)

export const db = sqlite

const today = new Date().toISOString().split('T')[0]

async function seed(): Promise<void> {
  const stmt = sqlite.prepare('SELECT count(*) as count FROM users')
  const result = stmt.get() as any
  if (result.count > 0) return

  const usersData = [
    { username: 'demouser', name: 'Demo User', role: 'member', passwordHash: await Bun.password.hash('demouser') },
    { username: 'demoadmin', name: 'Demo Admin', role: 'admin', passwordHash: await Bun.password.hash('demoadmin') },
    { username: 'member1', name: 'Alice Smith', role: 'member', passwordHash: await Bun.password.hash('member1') },
    { username: 'member2', name: 'Bob Jones', role: 'member', passwordHash: await Bun.password.hash('member2') },
    { username: 'member3', name: 'Carol White', role: 'member', passwordHash: await Bun.password.hash('member3') },
    { username: 'member4', name: 'David Brown', role: 'member', passwordHash: await Bun.password.hash('member4') }
  ]
  for (const u of usersData) {
    sqlite.exec(`INSERT INTO users (username, name, role, password_hash) VALUES ('${u.username}', '${u.name}', '${u.role}', '${u.passwordHash}')`)
  }

  const vehicleTypes = ['van', 'truck', 'car', 'bus']
  const statuses = ['active', 'workshop', 'retired']
  const makes = ['Toyota', 'Ford', 'Honda', 'BMW', 'Mercedes', 'Tesla', 'Volkswagen', 'Nissan']
  const models = ['Camry', 'F-150', 'Civic', 'X5', 'C-Class', 'Model 3', 'Golf', 'Altima']

  const vehiclesData: any[] = []
  for (let i = 0; i < 24; i++) {
    const type = vehicleTypes[i % 4]
    const status = statuses[i % 3]
    const make = makes[i % 8]
    const model = models[i % 8]
    const plate = `VC${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + ((i + 1) % 26))}${String(i).padStart(2, '0')}`
    vehiclesData.push({
      plate, make, model, year: 2018 + (i % 13), type, status, odometerKm: 10000 + i * 500, createdAt: today
    })
  }
  for (const v of vehiclesData) {
    sqlite.exec(`INSERT INTO vehicles (plate, make, model, year, type, status, odometer_km, created_at) VALUES ('${v.plate}', '${v.make}', '${v.model}', ${v.year}, '${v.type}', '${v.status}', ${v.odometerKm}, '${v.createdAt}')`)
  }

  const priorities = ['low', 'medium', 'high']
  const statusList = ['open', 'in_progress', 'done']
  const titles = [
    'Oil change', 'Brake repair', 'Battery replacement', 'Transmission service',
    'Tire rotation', 'Engine inspection', 'Air filter', 'Coolant flush',
    'Alternator replacement', 'Starter motor', 'Spark plugs', 'Suspension repair',
    'Cooling system', 'Exhaust repair', 'Clutch replacement', 'Timing belt',
    'Wheel alignment', 'AC repair', 'Headlight replacement', 'Wiper blades',
    'Wheel bearings', 'Differential service', 'Steering rack', 'Fuel pump',
    'Oxygen sensor', 'Catalytic converter', 'Alternator', 'Water pump'
  ]

  const vehicleIds: Record<string, number> = {}
  for (const v of vehiclesData) {
    const stmt = sqlite.prepare('SELECT id FROM vehicles WHERE plate = ?', [v.plate])
    const result = stmt.get() as any
    vehicleIds[v.plate] = result.id
  }

  const userNames = usersData.map(u => u.username)

  const jobsData: any[] = []
  for (let i = 0; i < 60; i++) {
    const vehicleId = vehicleIds[vehiclesData[i % 24].plate]
    const priority = priorities[i % 3]
    const status = i < 40 ? 'done' : statusList[i % 2]
    const dueOffset = Math.floor(Math.random() * 180) - 90
    const dueDate = new Date(today)
    dueDate.setDate(dueDate.getDate() + dueOffset)
    const isOverdue = dueOffset < 0 && status !== 'done'
    const dueDateStr = isOverdue ? null : dueDate.toISOString().split('T')[0]
    const assignee = i % 5 === 0 ? null : userNames[(i + 1) % userNames.length]
    const cost = isOverdue ? Math.floor(Math.random() * 500) + 100 : Math.floor(Math.random() * 300)
    jobsData.push({
      vehicleId,
      title: titles[i % titles.length],
      description: `Job description for vehicle ${vehiclesData[i % 24].plate}`,
      priority,
      status,
      dueDate: dueDateStr,
      assignee,
      costCents: cost,
      createdAt: today,
      completedAt: status === 'done' ? today : null
    })
  }
  for (const j of jobsData) {
    const assigneeVal = j.assignee === null ? 'NULL' : `'${j.assignee}'`
    const dueDateVal = j.dueDate === null ? 'NULL' : `'${j.dueDate}'`
    const completedVal = j.completedAt === null ? 'NULL' : `'${j.completedAt}'`
    sqlite.exec(`INSERT INTO jobs (vehicle_id, title, description, priority, status, due_date, assignee, cost_cents, created_at, completed_at) VALUES (${j.vehicleId}, '${j.title}', '${j.description || ""}', '${j.priority}', '${j.status}', ${dueDateVal}, ${assigneeVal}, ${j.costCents}, '${j.createdAt}', ${completedVal})`)
  }
}

export { seed }

if (import.meta.main) await seed()
