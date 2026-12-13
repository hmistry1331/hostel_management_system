import { useState } from 'react'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

export default function DashboardLayout({ children, role }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <div className="sc-app">
    <Sidebar role={role} open={menuOpen} onClose={() => setMenuOpen(false)} />
    <div className="flex min-w-0 flex-1 flex-col">
      <Navbar role={role} onMenu={() => setMenuOpen(true)} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  </div>
}