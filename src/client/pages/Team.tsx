import { useQuery } from '@tanstack/react-query'
import { getUsers } from '../api'
import { Card, Badge, EmptyState, ErrorState } from '../components'

export function Team() {
  const users = useQuery({ queryKey: ['users'], queryFn: getUsers })

  if (users.isPending) return <EmptyState title="Loading" />
  if (users.isError) return <ErrorState message={users.error.message} onRetry={() => users.refetch()} />

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {users.data?.map(u => (
        <Card key={u.username} className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center text-white font-bold text-lg">
              {u.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h3 className="font-bold">{u.name}</h3>
              <p className="text-sm text-gray-500">{u.role}</p>
            </div>
            <Badge variant="open">{users.data?.filter(j => j.assignee === u.username && j.status !== 'done').length || 0} open</Badge>
          </div>
        </Card>
      ))}
    </div>
  )
}
