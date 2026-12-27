import { type RouteObject, isRouteErrorResponse, useRouteError } from 'react-router';
import { LoginPage, RegisterPage } from '../auth/AuthPages';
import { RequireAdmin, RequireSignIn } from '../auth/guards';
import { Layout } from '../components/Layout';
import { Button, ButtonLink, Page } from '../components/ui';

/** Also catches a page chunk that no longer exists after a new version was deployed. */
function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <Page title={notFound ? 'Page not found' : 'This page could not be shown'}>
      <div className="flex gap-2">
        {!notFound && <Button onClick={() => window.location.reload()}>Reload</Button>}
        <ButtonLink to="/" variant={notFound ? 'primary' : 'secondary'}>
          Go to the dashboard
        </ButtonLink>
      </div>
    </Page>
  );
}

// Pages load on demand: climbers never download the admin portal, and the charts load only with the dashboard.
export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      {
        element: <RequireSignIn />,
        children: [
          {
            element: <Layout />,
            children: [
              { index: true, lazy: async () => ({ Component: (await import('../features/dashboard/DashboardPage')).DashboardPage }) },
              { path: 'sessions', lazy: async () => ({ Component: (await import('../features/sessions/SessionsPage')).SessionsPage }) },
              { path: 'sessions/:id', lazy: async () => ({ Component: (await import('../features/sessions/SessionPage')).SessionPage }) },
              { path: 'workouts', lazy: async () => ({ Component: (await import('../features/workouts/WorkoutsPage')).WorkoutsPage }) },
              { path: 'workouts/:id', lazy: async () => ({ Component: (await import('../features/workouts/WorkoutPage')).WorkoutPage }) },
              { path: 'problems', lazy: async () => ({ Component: (await import('../features/problems/ProblemsPage')).ProblemsPage }) },
              // The address in the QR codes. Printed labels depend on it, so it must not change.
              { path: 'p/:shortCode', lazy: async () => ({ Component: (await import('../features/problems/ProblemPage')).ProblemPage }) },
              { path: 'profile', lazy: async () => ({ Component: (await import('../features/profile/ProfilePage')).ProfilePage }) },
              {
                path: 'admin',
                element: <RequireAdmin />,
                children: [
                  {
                    lazy: async () => ({ Component: (await import('../features/admin/AdminLayout')).AdminLayout }),
                    children: [
                      { index: true, lazy: async () => ({ Component: (await import('../features/admin/GymsPage')).GymsPage }) },
                      { path: 'gyms/:gymId', lazy: async () => ({ Component: (await import('../features/admin/GymPage')).GymPage }) },
                      { path: 'gyms/:gymId/labels', lazy: async () => ({ Component: (await import('../features/admin/LabelsPage')).LabelsPage }) },
                      { path: 'reports', lazy: async () => ({ Component: (await import('../features/admin/ReportsPage')).ReportsPage }) },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];
