import type { RouteObject } from 'react-router';
import { GOOGLE_WEB_PATHS } from './app.paths';
import { GoogleLayout } from './features/google-layout';
import { ConnectionPage } from './pages/connection.page';
import { ErrorPage } from './pages/error.page';
import { SettingsPage } from './pages/settings.page';

export const appRoutes: RouteObject[] = [
  {
    Component: GoogleLayout,
    ErrorBoundary: ErrorPage,
    children: [
      { path: GOOGLE_WEB_PATHS.home, Component: ConnectionPage },
      { path: GOOGLE_WEB_PATHS.settings, Component: SettingsPage },
    ],
  },
];
