import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';

const Login = lazy(() => import('./pages/Auth/Login'));
const Register = lazy(() => import('./pages/Auth/Register'));
const Unauthorized = lazy(() => import('./pages/Auth/Unauthorized'));
const SuperAdminDashboard = lazy(() => import('./pages/Dashboard/SuperAdminDashboard'));
const UserManagement = lazy(() => import('./pages/Users/UserManagement'));
const DepartmentsManagement = lazy(() => import('./pages/Departments/DepartmentsManagement'));
const AssetInventory = lazy(() => import('./pages/Assets/AssetInventory'));
const QRTracking = lazy(() => import('./pages/QRTracking/QRTracking'));
const AssetAssignments = lazy(() => import('./pages/Assignments/AssetAssignments'));
const MaintenanceManagement = lazy(() => import('./pages/Maintenance/MaintenanceManagement'));
const AssetHistory = lazy(() => import('./pages/History/AssetHistory'));
const NoticeManagement = lazy(() => import('./pages/Notices/NoticeManagement'));
const DisplayScreens = lazy(() => import('./pages/DisplayScreens/DisplayScreens'));
const Notifications = lazy(() => import('./pages/Notifications/Notifications'));
const AnalyticsReports = lazy(() => import('./pages/Analytics/AnalyticsReports'));
const AIAssistant = lazy(() => import('./pages/AIAssistant/AIAssistant'));
const SystemSettings = lazy(() => import('./pages/Settings/SystemSettings'));

function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoader />}>
            <Routes>
            {/* Public Authentication Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Protected Campus Workspace */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<DashboardLayout />}>
                <Route index element={<SuperAdminDashboard />} />

                <Route element={<ProtectedRoute allowedRoles={['Super Admin', 'Department Admin']} />}>
                  <Route path="users" element={<UserManagement />} />
                  <Route path="departments" element={<DepartmentsManagement />} />
                  <Route path="display-screens" element={<DisplayScreens />} />
                  <Route path="analytics" element={<AnalyticsReports />} />
                </Route>

                <Route
                  element={
                    <ProtectedRoute allowedRoles={['Super Admin', 'Department Admin', 'Faculty']} />
                  }
                >
                  <Route path="maintenance" element={<MaintenanceManagement />} />
                  <Route path="asset-history" element={<AssetHistory />} />
                </Route>

                <Route path="assets" element={<AssetInventory />} />
                <Route path="qr-tracking" element={<QRTracking />} />
                <Route path="assignments" element={<AssetAssignments />} />
                <Route path="notices" element={<NoticeManagement />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="ai-assistant" element={<AIAssistant />} />
                <Route path="settings" element={<SystemSettings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </ToastProvider>
  );
}

export default App;
