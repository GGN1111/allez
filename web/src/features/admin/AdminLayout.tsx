import { useGetReports } from '@allez/api-client';
import { NavLink, Outlet } from 'react-router';
import { COLUMN } from '../../components/ui';

export function AdminLayout() {
  const open = useGetReports({ pageSize: 1 }).data?.total;
  const tab = ({ isActive }: { isActive: boolean }) =>
    `py-3 font-bold decoration-2 underline-offset-4 ${isActive ? 'underline' : 'hover:underline'}`;
  return (
    <>
      <nav aria-label="Gym admin" className="band border-line border-b-2 print:hidden">
        <div className={`${COLUMN} flex gap-6`}>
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
