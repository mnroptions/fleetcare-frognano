import { ReactNode } from 'react'
export function Badge({ children, variant = 'default' }: { children: ReactNode; variant?: 'low' | 'medium' | 'high' | 'active' | 'workshop' | 'retired' | 'open' | 'in_progress' | 'done' | 'default' }) {
  const variants = { low: 'bg-green-100 text-green-800', medium: 'bg-yellow-100 text-yellow-800', high: 'bg-red-100 text-red-800', active: 'bg-green-100 text-green-800', workshop: 'bg-yellow-100 text-yellow-800', retired: 'bg-gray-100 text-gray-800', open: 'bg-blue-100 text-blue-800', in_progress: 'bg-blue-100 text-blue-800', done: 'bg-green-100 text-green-800', default: 'bg-gray-100 text-gray-800' }
  return <span className={`badge ${variants[variant] || variants.default}`}>{children}</span>
}
