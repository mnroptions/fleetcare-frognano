import { useRef, useEffect } from 'react'
import type { ReactNode } from 'react'
export function Dialog({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') dialog.current?.close() }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [])
  return (
    <dialog ref={dialog} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }} className="modal">
      <form method="dialog" onSubmit={() => dialog.current?.close()}></form>
      {children}
    </dialog>
  )
}
