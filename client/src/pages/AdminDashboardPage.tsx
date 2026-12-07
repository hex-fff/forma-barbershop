import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminScheduleSection } from '../components/admin/AdminScheduleSection';
import { AdminServicesSection } from '../components/admin/AdminServicesSection';
import { AdminTeamSection } from '../components/admin/AdminTeamSection';
import { AdminLayout } from '../components/layout/AdminLayout';

export function AdminDashboardPage() {
  return (
    <AdminLayout>
      <Routes>
        <Route index element={<AdminScheduleSection />} />
        <Route path="services" element={<AdminServicesSection />} />
        <Route path="team" element={<AdminTeamSection />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}
