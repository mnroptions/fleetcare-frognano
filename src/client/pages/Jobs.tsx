import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Plus, Search, Filter, MoreVertical } from 'lucide-react'
import { getJobs, createJob, updateJob, deleteJob, getVehicle, getUsers } from '../api'
import { Button, Field, Card, Dialog, Badge, EmptyState, ErrorState } from '../components'

const columns = ['open', 'in_progress', 'done'] as const
type Column = typeof columns[number]

export function Jobs() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingJob, setEditingJob] = useState<Job | null>(null)
  const [editForm, setEditForm] = useState({ title: '', description: null, priority: 'medium', status: 'open', dueDate: null, assignee: '', costCents: 0, vehicleId: '' })
  const [moveTarget, setMoveTarget] = useState<{ id: string; status: Column } | null>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const vehicles = useQuery({ queryKey: ['vehicles'], queryFn: () => getVehicles() })
  const users = useQuery({ queryKey: ['users'], queryFn: () => getUsers() })
  const jobs = useQuery({ queryKey: ['jobs', statusFilter], queryFn: () => getJobs(statusFilter || undefined) })
  const add = useMutation({ mutationFn: createJob, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jobs'] }) })
  const update = useMutation({ mutationFn: updateJob, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jobs'] }) })
  const deleteMut = useMutation({ mutationFn: deleteJob, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jobs'] }) })

  const filtered = jobs.data?.data.filter(j => {
    const q = search.toLowerCase()
    return j.title.toLowerCase().includes(q) || j.plate.toLowerCase().includes(q)
  }) || []

  function openAdd() { setEditForm({ title: '', description: null, priority: 'medium', status: 'open', dueDate: null, assignee: '', costCents: 0, vehicleId: '' }); setIsAddOpen(true) }
  function openEdit(j: Job) { const v = vehicles.data?.data.find(vi => vi.id === j.vehicleId) || {}
    setEditForm({ title: j.title, description: j.description, priority: j.priority, status: j.status, dueDate: j.dueDate, assignee: j.assignee || '', costCents: j.costCents, vehicleId: j.vehicleId })
    setEditingJob(j)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editingJob) {
      await update(editingJob.id, editForm)
      setEditingJob(null)
    } else {
      await add({ vehicleId: editForm.vehicleId, title: editForm.title, description: editForm.description, priority: editForm.priority, dueDate: editForm.dueDate, assignee: editForm.assignee || null, costCents: editForm.costCents })
    }
    setIsAddOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4">
        <Field label="Search">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search jobs..." />
        </Field>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-gray-50 dark:bg-gray-800"><option value="">All status</option><option value="open">Open</option><option value="in_progress">In Progress</option><option value="done">Done</option></select>
        <Button onClick={openAdd}>New job</Button>
      </div>
      {jobs.isPending && <EmptyState title="Loading" />}
      {jobs.isError && <ErrorState message={jobs.error.message} onRetry={() => jobs.refetch()} />}
      {!jobs.isPending && !jobs.isError && filtered.length === 0 && <EmptyState title="No jobs" description="Create your first job." action={<Button onClick={openAdd}>New job</Button>} />}
      {!jobs.isPending && !jobs.isError && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {columns.map(col => (
            <div key={col} className="card p-4">
              <h3 className="font-bold mb-3 flex justify-between"><span>{col.replace('_', ' ').toUpperCase()}</span><span className="text-sm text-gray-500">{filtered.filter(j => j.status === col).length}</span></h3>
              <div className="space-y-2">
                {filtered.filter(j => j.status === col).map(j => {
                  const v = vehicles.data?.data.find(vi => vi.id === j.vehicleId) || {}
                  return (
                    <div key={j.id} className="card p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700" onClick={() => navigate(`/jobs?status=${j.status}`)}>
                      <p className="font-medium text-sm line-clamp-2">{j.title}</p>
                      <div className="flex justify-between mt-2 text-xs">
                        <Badge variant={j.priority as any}>{j.priority}</Badge>
                        <span className="text-gray-500">{j.plate}</span>
                      </div>
                      {j.dueDate && <p className="text-xs text-gray-500 mt-1">{j.dueDate}</p>}
                      {j.assignee && <p className="text-xs text-gray-500">{j.assignee}</p>}
                      {new Date(j.dueDate!).getTime() < Date.now() && j.status !== 'done' && <span className="text-red-600 text-xs ml-1">Overdue</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      <Dialog onClose={() => setIsAddOpen(false)}>
        <form onSubmit={handleSubmit}>
          <h2 className="text-lg font-bold mb-4">{editingJob ? 'Edit job' : 'New job'}</h2>
          <Field label="Vehicle">
            <select value={editForm.vehicleId} onChange={e => setEditForm({ ...editForm, vehicleId: e.target.value })} required>
              <option value="">Select vehicle</option>
              {vehicles.data?.data.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </select>
          </Field>
          <Field label="Title">
            <input value={editForm.title} onChange={e => setEditForm({ ...editForm, title: e.target.value })} required />
          </Field>
          <Field label="Description">
            <textarea value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
          </Field>
          <Field label="Priority">
            <select value={editForm.priority} onChange={e => setEditForm({ ...editForm, priority: e.target.value as any })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </Field>
          <Field label="Due date">
            <input type="date" value={editForm.dueDate || ''} onChange={e => setEditForm({ ...editForm, dueDate: e.target.value || null })} />
          </Field>
          <Field label="Assignee">
            <select value={editForm.assignee || ''} onChange={e => setEditForm({ ...editForm, assignee: e.target.value || null })}>
              <option value="">Unassigned</option>
              {users.data?.map(u => <option key={u.username} value={u.username}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Cost ($)">
            <input type="number" value={editForm.costCents / 100} onChange={e => setEditForm({ ...editForm, costCents: Number(e.target.value) * 100 })} step="0.01" min="0" />
          </Field>
          <div className="flex justify-end gap-2 mt-4">
            <Button type="button" variant="secondary" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
