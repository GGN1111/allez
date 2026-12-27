import { Navigate, Outlet, useLocation } from 'react-router';
import { Button, Page, Spinner } from '../components/ui';
import { isAdmin, restoreSession, useSession, useUser } from './session';

/** These guards only decide what to show. The API checks every request on its own. */
export function RequireSignIn() {
  const session = useSession();
  const location = useLocation();
  switch (session.status) {
    case 'loading':
      return <Spinner label="Signing you in" />;
    case 'offline':
      return (
        <Page title="The server cannot be reached">
          <p className="mb-4">You are still signed in. Check your connection and try again.</p>
          <Button onClick={() => void restoreSession()}>Try again</Button>
        </Page>
      );
    case 'anonymous':
      return <Navigate to="/login" replace state={{ from: location }} />;
    case 'signedIn':
      return <Outlet />;
  }
}

export function RequireAdmin() {
  return isAdmin(useUser()) ? (
    <Outlet />
  ) : (
    <Page title="Staff only">
      <p>This area is for gym staff. Ask an admin if you need access.</p>
    </Page>
  );
}
