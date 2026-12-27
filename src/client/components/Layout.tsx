import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { Menu, X, Moon, Sun, LogOut, Truck, Clipboard, Users } from 'lucide-react'
import { Button } from './Button'
import { Skeleton } from './Skeleton'
import { me, logout } from '../api'

export function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    me().then(setUser).catch(() => setUser(null))
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) setDarkMode(true)
  }, [])

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }, [darkMode])

  async function handleLogout() {
    await logout()
    setDarkMode(false)
    setUser(null)
    navigate('/login')
  }

  if (!user) return <div className="min-h-screen flex items-center justify-center"><Skeleton /></div>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform z-40`}>
        <div className="p-4">
          <h1 className="text-xl font-bold text-brand">FleetCare</h1>
        </div>
        <nav className="p-2">
          <Link to="/" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
            <Truck size={18} /> Dashboard
          </Link>
          <Link to="/vehicles" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
            <Truck size={18} /> Vehicles
          </Link>
          <Link to="/jobs" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
            <Clipboard size={18} /> Jobs
          </Link>
          <Link to="/team" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
            <Users size={18} /> Team
          </Link>
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center justify-between">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden">
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <h2 className="text-xl font-bold">{user.name}</h2>
            <div className="flex items-center gap-2">
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <Button onClick={handleLogout} variant="danger">Sign out</Button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

type User = { username: string; name: string; role: 'admin' | 'member' }
