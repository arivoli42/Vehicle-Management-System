import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import MainLayout from '../layouts/MainLayout'
import ProtectedRoute from '../components/ProtectedRoute'

import Login from '../pages/Auth/Login'
import Vehicle from '../pages/Vehicle/Vehicle'
import Driver from '../pages/Driver/Driver'
import VehicleAssignment from '../pages/VehicleAssignments/VehicleAssignments'
import FuelLogs from '../pages/FuelLogs/FuelLogs'
import TripLogs from '../pages/TripLogs/TripLogs'
import Maintenance from '../pages/Maintenance/Maintenance'
import ServiceRecords from '../pages/ServiceRecords/ServiceRecords'
import ExpenseClaims from '../pages/ExpenseClaims/ExpenseClaims'
import Settings from '../pages/Settings/Settings'
import VehicleDocuments from '../pages/VehicleDocuments/VehicleDocuments'
import TollLogs from '../pages/TollLogs/TollLogs'
import Insurance from '../pages/Insurance/Insurance'
import Dashboard from '../pages/Dashboard/Dashboard'

// =====================================================
// MASTER DATA
// =====================================================

import MasterData from '../pages/masterdata/MasterData'
import VehicleBrand from '../pages/masterdata/VehicleBrand'
import FuelType from '../pages/masterdata/FuelType'
import VehicleType from '../pages/masterdata/VehicleType'
import Users from '../pages/masterdata/Users'
import CompanyCards from '../pages/masterdata/CompanyCards'
import Notifications from '../pages/masterdata/Notifications'

// =====================================================
// PLACEHOLDER PAGE
// =====================================================

function ModulePage({ title }) {
  return (
    <div className="min-h-full bg-[#eef3f9] p-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-[#0d1830]">{title}</h1>
        <p className="mt-2 text-slate-500">
          {title} module will be developed here.
        </p>
      </div>
    </div>
  )
}

// =====================================================
// HELPER — protect + layout
// =====================================================

function AppPage({ children }) {
  return (
    <ProtectedRoute>
      <MainLayout>{children}</MainLayout>
    </ProtectedRoute>
  )
}

// =====================================================
// APPLICATION ROUTES
// =====================================================

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* =================================================
            PUBLIC — LOGIN
        ================================================= */}

        <Route path="/login" element={<Login />} />

        {/* =================================================
            DASHBOARD
        ================================================= */}

        <Route
          path="/"
          element={
            <AppPage>
              <Dashboard />
            </AppPage>
          }
        />

        {/* =================================================
            VEHICLE
        ================================================= */}

        <Route
          path="/vehicle"
          element={
            <AppPage>
              <Vehicle />
            </AppPage>
          }
        />

        {/* =================================================
            DRIVERS
        ================================================= */}

        <Route
          path="/drivers"
          element={
            <AppPage>
              <Driver />
            </AppPage>
          }
        />

        {/* =================================================
            TRIP LOGS
        ================================================= */}

        <Route
          path="/trip-logs"
          element={
            <AppPage>
              <TripLogs />
            </AppPage>
          }
        />

        {/* =================================================
            FUEL LOGS
        ================================================= */}

        <Route
          path="/fuel-logs"
          element={
            <AppPage>
              <FuelLogs />
            </AppPage>
          }
        />

        {/* =================================================
            TOLL LOGS
        ================================================= */}

        <Route
          path="/toll-logs"
          element={
            <AppPage>
              <TollLogs />
            </AppPage>
          }
        />

        {/* =================================================
            MAINTENANCE
        ================================================= */}

        <Route
          path="/maintenance"
          element={
            <AppPage>
              <Maintenance />
            </AppPage>
          }
        />

        {/* =================================================
            SERVICE RECORDS
        ================================================= */}

        <Route
          path="/service-records"
          element={
            <AppPage>
              <ServiceRecords />
            </AppPage>
          }
        />

        {/* =================================================
            INSURANCE
        ================================================= */}

        <Route
          path="/insurance"
          element={
            <AppPage>
              <Insurance />
            </AppPage>
          }
        />

        {/* =================================================
            EXPENSE CLAIMS
        ================================================= */}

        <Route
          path="/expense-claims"
          element={
            <AppPage>
              <ExpenseClaims />
            </AppPage>
          }
        />

        {/* =================================================
            VEHICLE ASSIGNMENTS
        ================================================= */}

        <Route
          path="/vehicle-assignments"
          element={
            <AppPage>
              <VehicleAssignment />
            </AppPage>
          }
        />

        {/* =================================================
            VEHICLE DOCUMENTS
        ================================================= */}

        <Route
          path="/vehicle-documents"
          element={
            <AppPage>
              <VehicleDocuments />
            </AppPage>
          }
        />

        {/* =================================================
            MASTER DATA HOME
        ================================================= */}

        <Route
          path="/master-data"
          element={
            <AppPage>
              <MasterData />
            </AppPage>
          }
        />

        {/* =================================================
            VEHICLE BRAND MASTER
        ================================================= */}

        <Route
          path="/master-data/vehicle-brand"
          element={
            <AppPage>
              <VehicleBrand />
            </AppPage>
          }
        />

        {/* =================================================
            FUEL TYPE MASTER
        ================================================= */}

        <Route
          path="/master-data/fuel-type"
          element={
            <AppPage>
              <FuelType />
            </AppPage>
          }
        />

        {/* =================================================
            VEHICLE TYPE MASTER
        ================================================= */}

        <Route
          path="/master-data/vehicle-type"
          element={
            <AppPage>
              <VehicleType />
            </AppPage>
          }
        />

        {/* =================================================
            USERS MASTER
        ================================================= */}

        <Route
          path="/master-data/company-cards"
          element={
            <AppPage>
              <CompanyCards />
            </AppPage>
          }
        />

        <Route
          path="/master-data/notifications"
          element={
            <AppPage>
              <Notifications />
            </AppPage>
          }
        />

        <Route
          path="/master-data/users"
          element={
            <AppPage>
              <Users />
            </AppPage>
          }
        />

        {/* =================================================
            SETTINGS
        ================================================= */}

        <Route
          path="/settings"
          element={
            <AppPage>
              <Settings />
            </AppPage>
          }
        />

        {/* =================================================
            FALLBACK — send unknown paths to dashboard
            (still protected)
        ================================================= */}

        <Route
          path="*"
          element={
            <AppPage>
              <Dashboard />
            </AppPage>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRoutes
