import Navbar from './Navbar'
import Sidebar from './Sidebar'
import { useState } from 'react'

export default function DashboardLayout({ children, role }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <div className="flex min-h-screen bg-[#071414] font-sans text-[#8aacac]"><Sidebar role={role} open={menuOpen} onClose={() => setMenuOpen(false)} /><main className="min-w-0 flex-1"><Navbar role={role} onMenu={() => setMenuOpen(true)} />{children}</main></div>
}
