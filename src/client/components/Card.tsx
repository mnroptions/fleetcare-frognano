import { ReactNode } from 'react'
export function Card({ title, value, children, className = '' }: { title?: string; value?: number; children?: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{title && <h3 className="text-sm text-gray-500 dark:text-gray-400 mb-2">{title}</h3>} {value !== undefined && <p className="text-3xl font-bold">{value}</p>} {children}</div>
}
