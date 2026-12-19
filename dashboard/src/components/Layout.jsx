import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

const Layout = ({ children }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, isSuperAdmin } = useAuth()
  const [showDropdown, setShowDropdown] = useState(false)
  const [showMobileSidebar, setShowMobileSidebar] = useState(false)
  const dropdownRef = useRef(null)

  const isActive = (path) => {
    return location.pathname === path ? 'bg-gradient-to-r from-midnight-purple to-midnight-pink' : 'hover:bg-midnight-light'
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close mobile sidebar when route changes
  useEffect(() => {
    setShowMobileSidebar(false)
  }, [location.pathname])

  const navigationItems = [
    { path: '/', icon: '🏠', label: 'Ana Sayfa' },
    { path: '/economy/global', icon: '💰', label: 'Global Ekonomi' },
    { path: '/banks', icon: '🏦', label: 'Bankalar' },
    { path: '/guard', icon: '🛡️', label: 'Guard' },
    { path: '/autoroom', icon: '🚪', label: 'Otomatik Oda' },
    { path: '/bot/settings', icon: '🤖', label: 'Bot Ayarları' },
    { path: '/admin', icon: '⚙️', label: 'Admin Panel' },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <nav className="bg-midnight-dark border-b border-midnight-light h-16 flex items-center justify-between px-4 md:px-6 sticky top-0 z-40">
        {/* Mobile Menu Button */}
        <button
          onClick={() => setShowMobileSidebar(!showMobileSidebar)}
          className="lg:hidden p-2 rounded-lg hover:bg-midnight-light transition-colors"
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {showMobileSidebar ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        <div className="text-lg md:text-xl font-bold gradient-text">Midnight Dashboard</div>
        
        {/* User Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-2 md:gap-3 px-2 md:px-4 py-2 rounded-lg hover:bg-midnight-light transition-colors"
          >
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium text-white">{user?.username}</div>
              <div className="text-xs text-gray-400 capitalize">{user?.role}</div>
            </div>
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-r from-midnight-purple to-midnight-pink flex items-center justify-center text-white font-bold text-sm md:text-base">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform hidden sm:block ${showDropdown ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-64 bg-gray-800 rounded-lg shadow-xl border border-gray-700 py-2 z-50">
              <div className="px-4 py-3 border-b border-gray-700">
                <div className="text-sm font-medium text-white">{user?.username}</div>
                <div className="text-xs text-gray-400 mt-1">
                  <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    user?.role === 'superadmin' 
                      ? 'bg-purple-500/20 text-purple-400' 
                      : 'bg-blue-500/20 text-blue-400'
                  }`}>
                    {user?.role === 'superadmin' ? '👑 Super Admin' : '🛡️ Admin'}
                  </span>
                </div>
              </div>

              <div className="py-2">
                {isSuperAdmin() && (
                  <>
                    <Link
                      to="/admin-management"
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors"
                    >
                      <span className="text-lg">👥</span>
                      <span>Admin Yönetimi</span>
                    </Link>
                    <Link
                      to="/panel-access"
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors"
                    >
                      <span className="text-lg">🔐</span>
                      <span>Panel Erişim Yönetimi</span>
                    </Link>
                    <div className="border-t border-gray-700 my-2"></div>
                  </>
                )}
                
                <Link
                  to="/audit-logs"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-3 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors"
                >
                  <span className="text-lg">📋</span>
                  <span>Aktivite Logları</span>
                </Link>

                <div className="border-t border-gray-700 my-2"></div>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-2 text-sm text-red-400 hover:bg-gray-700 transition-colors w-full text-left"
                >
                  <span className="text-lg">🚪</span>
                  <span>Çıkış Yap</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <div className="flex flex-1 relative">
        {/* Sidebar - Desktop */}
        <aside className="hidden lg:block w-64 bg-midnight-dark border-r border-midnight-light">
          <div className="p-6">
            <h1 className="text-3xl font-bold gradient-text mb-8">Midnight</h1>
            
            <nav className="space-y-2">
              {navigationItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`block px-4 py-3 rounded-lg transition-colors ${isActive(item.path)}`}
                >
                  <span className="flex items-center gap-3">
                    <span className="text-xl">{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                </Link>
              ))}
            </nav>
          </div>
        </aside>

        {/* Mobile Sidebar */}
        {showMobileSidebar && (
          <>
            {/* Overlay */}
            <div 
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setShowMobileSidebar(false)}
            />
            
            {/* Sidebar */}
            <aside className="fixed left-0 top-16 bottom-0 w-64 bg-midnight-dark border-r border-midnight-light z-50 lg:hidden overflow-y-auto">
              <div className="p-6">
                <h1 className="text-3xl font-bold gradient-text mb-8">Midnight</h1>
                
                <nav className="space-y-2">
                  {navigationItems.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`block px-4 py-3 rounded-lg transition-colors ${isActive(item.path)}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="text-xl">{item.icon}</span>
                        <span>{item.label}</span>
                      </span>
                    </Link>
                  ))}
                </nav>
              </div>
            </aside>
          </>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

export default Layout
