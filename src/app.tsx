import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import DataProvider from '@/context/DataProvider';
import Layout from '@/components/Layout';
import { Toaster } from '@/components/ui/sonner';

const DashboardPage = lazy(() => import('@/pages/Dashboard/DashboardPage'));
const OrgPage = lazy(() => import('@/pages/Org/OrgPage'));
const EmployeesPage = lazy(() => import('@/pages/Employees/EmployeesPage'));
const EmployeeDetailPage = lazy(() => import('@/pages/Employees/EmployeeDetailPage'));
const ShiftsPage = lazy(() => import('@/pages/Shifts/ShiftsPage'));
const SchedulePage = lazy(() => import('@/pages/Schedule/SchedulePage'));
const PunchesPage = lazy(() => import('@/pages/Punches/PunchesPage'));
const SettlementPage = lazy(() => import('@/pages/Settlement/SettlementPage'));
const AnomaliesPage = lazy(() => import('@/pages/Anomalies/AnomaliesPage'));
const RequestsPage = lazy(() => import('@/pages/Requests/RequestsPage'));
const ApprovalsPage = lazy(() => import('@/pages/Approvals/ApprovalsPage'));
const ReportsPage = lazy(() => import('@/pages/Reports/ReportsPage'));
const RolesPage = lazy(() => import('@/pages/Roles/RolesPage'));
const AuditPage = lazy(() => import('@/pages/Audit/AuditPage'));
const SettingsPage = lazy(() => import('@/pages/Settings/SettingsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage/NotFoundPage'));

export default function App() {
  return (
    <DataProvider>
      <Suspense
        fallback={
          <div role="status" className="grid min-h-screen place-items-center text-sm text-muted-foreground">
            正在加载页面…
          </div>
        }
      >
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="org" element={<OrgPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="employees/:id" element={<EmployeeDetailPage />} />
            <Route path="shifts" element={<ShiftsPage />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="punches" element={<PunchesPage />} />
            <Route path="settlement" element={<SettlementPage />} />
            <Route path="anomalies" element={<AnomaliesPage />} />
            <Route path="requests" element={<RequestsPage />} />
            <Route path="approvals" element={<ApprovalsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </DataProvider>
  );
}
