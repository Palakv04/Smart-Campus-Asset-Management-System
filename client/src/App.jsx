import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './components/layout/DashboardLayout';
import SuperAdminDashboard from './pages/Dashboard/SuperAdminDashboard';
import UserManagement from './pages/Users/UserManagement';
import DepartmentsManagement from './pages/Departments/DepartmentsManagement';
import AssetInventory from './pages/Assets/AssetInventory';
import QRTracking from './pages/QRTracking/QRTracking';
import AssetAssignments from './pages/Assignments/AssetAssignments';
import MaintenanceManagement from './pages/Maintenance/MaintenanceManagement';
import AssetHistory from './pages/History/AssetHistory';
import NoticeManagement from './pages/Notices/NoticeManagement';
import DisplayScreens from './pages/DisplayScreens/DisplayScreens';
import Notifications from './pages/Notifications/Notifications';
import AnalyticsReports from './pages/Analytics/AnalyticsReports';
import AIAssistant from './pages/AIAssistant/AIAssistant';
import SystemSettings from './pages/Settings/SystemSettings';

function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<DashboardLayout />}>
              <Route index element={<SuperAdminDashboard />} />
              <Route path="users" element={<UserManagement />} />
              <Route path="departments" element={<DepartmentsManagement />} />
              <Route path="assets" element={<AssetInventory />} />
              <Route path="qr-tracking" element={<QRTracking />} />
              <Route path="assignments" element={<AssetAssignments />} />
              <Route path="maintenance" element={<MaintenanceManagement />} />
              <Route path="asset-history" element={<AssetHistory />} />
              <Route path="notices" element={<NoticeManagement />} />
              <Route path="display-screens" element={<DisplayScreens />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="analytics" element={<AnalyticsReports />} />
              <Route path="ai-assistant" element={<AIAssistant />} />
              <Route path="settings" element={<SystemSettings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ToastProvider>
  );
}

export default App;
