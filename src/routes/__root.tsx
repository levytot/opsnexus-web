import { createRootRoute, Outlet } from '@tanstack/react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { ToastContainer } from '../components/ui/Toast';

export const Route = createRootRoute({
  component: () => {
    return (
      <AppLayout>
        <Outlet />
        <ToastContainer />
      </AppLayout>
    );
  },
});
