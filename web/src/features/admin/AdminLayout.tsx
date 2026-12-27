import { useGetReports } from '@allez/api-client';
import { NavLink, Outlet } from 'react-router';

export function AdminLayout() {
  const open = useGetReports({ pageSize: 1 }).data?.total;
  const tab = ({ isActive }: { isActive: boolean }) =>
    `border-b-4 py-3 font-semibold ${isActive ? 'border-accent' : 'border-transparent'}`;
  return (
    <>
      <nav aria-label="Gym admin" className="border-line bg-surface border-b print:hidden">
        <div className="mx-auto flex max-w-6xl gap-6 px-4 sm:px-6">
          <NavLink to="/admin" end className={tab}>
            Gyms
          </NavLink>
          <NavLink to="/admin/reports" className={tab}>
            Reports{open ? ` (${open})` : ''}
          </NavLink>
        </div>
      </nav>
      <Outlet />
    </>
  );
}
