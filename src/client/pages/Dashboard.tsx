import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { getSummary } from '../api'
import { Card, Skeleton } from '../components'

export function Dashboard() {
  const summary = useQuery({ queryKey: ['summary'], queryFn: getSummary })

  if (summary.isPending) return <div className="space-y-4"><Skeleton /><Skeleton /></div>
  if (summary.isError) return <div className="text-red-600">Error loading dashboard</div>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card title="Active Vehicles" value={summary.data.vehicles.active} />
        <Card title="In Workshop" value={summary.data.vehicles.workshop} />
        <Card title="Open Jobs" value={summary.data.jobs.open} />
        <Card title="Overdue" value={summary.data.overdue} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Cost by Month">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={summary.data.costByMonth}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="costCents" fill="var(--color-brand)" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Top Vehicles">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={summary.data.topVehicles}>
              <XAxis dataKey="plate" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="costCents" fill="var(--color-brand)" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  )
}

function Card({ title, value }: { title: string; value: number }) {
  return (
    <div className="card p-6">
      <h3 className="text-sm text-gray-500 dark:text-gray-400 mb-2">{title}</h3>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  )
}
