import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminScheduleSection } from '../components/admin/AdminScheduleSection';
import { AdminLayout } from '../components/layout/AdminLayout';

export function AdminDashboardPage() {
  return (
    <AdminLayout>
      <Routes>
        <Route index element={<AdminScheduleSection />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}
