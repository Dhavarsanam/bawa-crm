import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './Layout.jsx'
import { useStore } from './store.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import { Billing, Invoices, Alterations } from './pages/Sales.jsx'
import { Customers, CustomerProfile } from './pages/Customers.jsx'
import { Leads, Followups, Campaigns } from './pages/Crm.jsx'
import { Inventory, Suppliers, Team, Reports, Settings } from './pages/Business.jsx'

export default function App() {
  const { user } = useStore()
  if (!user) return <Login />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="billing" element={<Billing />} />
        <Route path="invoices" element={<Invoices />} />
        <Route path="alterations" element={<Alterations />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerProfile />} />
        <Route path="leads" element={<Leads />} />
        <Route path="followups" element={<Followups />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="suppliers" element={<Suppliers />} />
        <Route path="team" element={<Team />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
