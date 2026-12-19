import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import AdminPanel from './pages/AdminPanel'
import ServerStats from './pages/ServerStats'
import Leaderboard from './pages/Leaderboard'
import GlobalEconomy from './pages/GlobalEconomy'
import Banks from './pages/Banks'
import BotSettings from './pages/BotSettings'
import GuildUsers from './pages/GuildUsers'
import Actions from './pages/Actions'
import GuildSettings from './pages/GuildSettings'
import Guard from './pages/Guard'
import AutoRoom from './pages/AutoRoom'
import AdminManagement from './pages/AdminManagement'
import AuditLogs from './pages/AuditLogs'
import PanelAccess from './pages/PanelAccess'

function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              color: '#fff',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          
          {/* Protected Routes - Require Authentication */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout><Dashboard /></Layout>} path="/" />
            <Route element={<Layout><AdminPanel /></Layout>} path="/admin" />
            <Route element={<Layout><GlobalEconomy /></Layout>} path="/economy/global" />
            <Route element={<Layout><Banks /></Layout>} path="/banks" />
            <Route element={<Layout><BotSettings /></Layout>} path="/bot/settings" />
            <Route element={<Layout><Guard /></Layout>} path="/guard" />
            <Route element={<Layout><AutoRoom /></Layout>} path="/autoroom" />
            <Route element={<Layout><ServerStats /></Layout>} path="/stats/:guildId" />
            <Route element={<Layout><Leaderboard /></Layout>} path="/leaderboard/:guildId" />
            <Route element={<Layout><GuildUsers /></Layout>} path="/guilds/:guildId/users" />
            <Route element={<Layout><Actions /></Layout>} path="/guilds/:guildId/actions" />
            <Route element={<Layout><GuildSettings /></Layout>} path="/guilds/:guildId/settings" />
            <Route element={<Layout><AuditLogs /></Layout>} path="/audit-logs" />
          </Route>
          
          {/* Superadmin Only Routes */}
          <Route element={<ProtectedRoute requireSuperAdmin />}>
            <Route element={<Layout><AdminManagement /></Layout>} path="/admin-management" />
            <Route element={<Layout><PanelAccess /></Layout>} path="/panel-access" />
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
