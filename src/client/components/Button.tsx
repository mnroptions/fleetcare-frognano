import { ReactNode } from 'react'
export function Button({ children, variant = 'primary', onClick, type = 'button', disabled = false, className = '' }: { children: ReactNode; variant?: 'primary' | 'secondary' | 'danger'; onClick?: () => void; type?: 'button' | 'submit' | 'reset'; disabled?: boolean; className?: string }) {
  const base = 'px-4 py-2 rounded-md font-medium transition-colors';
  const variants = { primary: 'bg-brand hover:bg-brand-hover', secondary: 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600', danger: 'bg-red-600 hover:bg-red-700' };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}>
      {children}
    </button>
  )
}
