import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAppState } from './lib/store'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import Customers from './pages/Customers'
import CustomerPage from './pages/Customer'
import Scan from './pages/Scan'
import Voice from './pages/Voice'
import Settings from './pages/Settings'
import Pay from './pages/Pay'
import Onboarding from './pages/Onboarding'

function Shell() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

export default function App() {
  const { shop } = useAppState()
  return (
    <Routes>
      {/* The pay page is public: customers open it from WhatsApp without the shop's data. */}
      <Route path="/pay" element={<Pay />} />
      {!shop ? (
        <Route path="*" element={<Onboarding />} />
      ) : (
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/c/:id" element={<CustomerPage />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/voice" element={<Voice />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      )}
    </Routes>
  )
}
