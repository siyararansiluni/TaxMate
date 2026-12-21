import { Routes, Route, Navigate } from 'react-router-dom'

import RegisterTaxpayer from '../pages/RegisterTaxpayer'
import RegisterAdvisor from '../pages/RegisterAdvisor'

import Home from '../pages/Home'
import Login from '../pages/Login'
import TaxRulesManagement from '../pages/TaxRulesManagement'
import TaxPayerDashboard from '../pages/TaxPayerDashboard'
import MyProfile from '../pages/MyProfile'
import IncomeManagement from '../pages/IncomeManagement'
import ExpensesDeductions from '../pages/ExpensesDeductions'
import TaxCalculator from '../pages/TaxCalculator'
import TaxReturns from '../pages/TaxReturns'
import Documents from '../pages/Documents'
import FindTaxAdvisor from '../pages/FindTaxAdvisor'
import AdvisorProfile from '../pages/AdvisorProfile'

import TaxpayerLayout from '../layouts/TaxpayerLayout'



import AdvisorLayout from '../layouts/AdvisorLayout'
import ProtectedRoute from './ProtectedRoute'

import AdvisorDashboard from '../pages/AdvisorDashboard'
import MyAdvisorProfile from '../pages/MyAdvisorProfile'
import AssignedClients from '../pages/AssignedClients' 
import ClientDetail from '../pages/ClientDetail'

import AdminDashboard from '../pages/AdminDashboard'
import AdminLayout from '../layouts/AdminLayout'
import UserManagement from '../pages/UserManagement'
import PendingAdvisorApplications from '../pages/PendingAdvisorApplications'
 


function AppRoutes() {
  return (
    <Routes>
      {/* Default route */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/home" element={<Home />} />

      <Route path="/register" element={<Navigate to="/login" replace state={{ openAccountType: true }} />} />
<Route path="/register/taxpayer" element={<RegisterTaxpayer />} />
<Route path="/register/advisor" element={<RegisterAdvisor />} />

      {/* Taxpayer only: shared sidebar layout */}
      <Route element={<ProtectedRoute allowedRoles={['TAXPAYER']} />}>
        <Route element={<TaxpayerLayout />}>
          <Route path="/dashboard" element={<TaxPayerDashboard />} />
          <Route path="/profile" element={<MyProfile />} />
          <Route path="/income" element={<IncomeManagement />} />
          <Route path="/expenses" element={<ExpensesDeductions />} />
          <Route path="/tax-calculator" element={<TaxCalculator />} />
          <Route path="/tax-returns" element={<TaxReturns />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/tax-advisor" element={<FindTaxAdvisor />} />
          <Route path="/tax-advisor/:advisorId" element={<AdvisorProfile />} />
        
        </Route>
      </Route>
      {/* Tax advisor only: advisor sidebar layout */}

  <Route element={<ProtectedRoute allowedRoles={['ADVISOR']} />}>
    <Route element={<AdvisorLayout />}>
    <Route path="/advisor/dashboard" element={<AdvisorDashboard />} />
    <Route
      path="/advisor/profile"
      element={<MyAdvisorProfile />} />
    <Route
      path="/advisor/clients"
      element={<AssignedClients />} />
    <Route
      path="/advisor/clients/:clientId"
      element={<ClientDetail />} />
      
    </Route>
  </Route>

      {/* Administrator only (replace ComingSoon with the real page later) */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
  <Route element={<AdminLayout />}>
    <Route path="/admin/dashboard" element={<AdminDashboard />} />
    <Route path="/admin/users" element={<UserManagement />} />
    <Route
  path="/admin/tax-rules"
  element={<TaxRulesManagement />}
 />
 <Route
  path="/admin/advisor-applications"
  element={<PendingAdvisorApplications />}
/>
  </Route>
</Route>
      

      
      
    </Routes>
  )
}

export default AppRoutes