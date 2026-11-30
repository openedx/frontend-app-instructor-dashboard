import { useEffect } from 'react';
import { useParams, Navigate, type RouteObject } from 'react-router-dom';
import PageNotFound from '@src/components/PageNotFound';
import { useDashboardTabs } from '@src/instructorNav/useDashboardTabs';
import AccessErrorAlert from '@src/providers/AccessErrorAlert';
import { useWidgetProps } from './slots/SlotUtils';
import { instructorDashboardRole } from './constants';
import {
  DashboardConfig,
  DashboardConfigProvider,
  DashboardRouteProps,
  useDashboardConfig,
} from './dashboardConfig/DashboardConfigContext';
import { authenticatedLoader } from '@openedx/frontend-base';
import CcxCourseIdGuard from '@src/ccxCoach/CcxCourseIdGuard';

const TabContent = () => {
  const { tabId } = useParams<{ tabId: string }>();
  const { defaultTabs, routesSlotId } = useDashboardConfig();
  const routeWidgets = useWidgetProps(routesSlotId) as DashboardRouteProps[];

  const tabRoutes = [
    ...defaultTabs.filter(
      defaultTab => !routeWidgets.some(slotTab => slotTab.tabId === defaultTab.tabId)
    ),
    ...routeWidgets
  ];

  const foundTab = tabRoutes.find(tab => tab.tabId === tabId);

  return foundTab ? foundTab.content : <PageNotFound />;
};

// Tabs such as Bulk Email open another application. The dashboard only follows
// HTTP(S) links automatically when opening the landing tab.
const getExternalTabUrl = (url: string) => {
  try {
    const destination = new URL(url, window.location.href);
    if (destination.protocol === 'https:' || destination.protocol === 'http:') {
      return destination.href;
    }
  } catch {
    // A malformed tab URL cannot be used as a redirect target.
  }
  return undefined;
};

const DefaultTabRedirect = () => {
  const { defaultLandingTabId } = useDashboardConfig();
  return <Navigate to={defaultLandingTabId} replace />;
};

const InstructorTabRedirect = () => {
  const { tabs, authzEnabled, isLoading, error } = useDashboardTabs();
  // AuthZ uses the first visible tab. Legacy mode uses the configured default.
  const url = authzEnabled && !error ? tabs[0]?.url : undefined;
  const internalUrl = url?.startsWith('/') && !url.startsWith('//') ? url : undefined;
  const externalUrl = url && !internalUrl ? getExternalTabUrl(url) : undefined;

  useEffect(() => {
    if (externalUrl) window.location.replace(externalUrl);
  }, [externalUrl]);

  // The dashboard's access guard renders loading and API errors.
  if (isLoading || error || externalUrl) return null;
  if (!authzEnabled) return <DefaultTabRedirect />;
  return internalUrl ? <Navigate to={internalUrl} replace /> : <AccessErrorAlert errorType="forbidden" />;
};

const buildDashboardComponent = (Main: React.ComponentType, config: DashboardConfig) => {
  const DashboardRoot = () => (
    <DashboardConfigProvider value={config}>
      <Main />
    </DashboardConfigProvider>
  );
  DashboardRoot.displayName = `DashboardRoot(${config.variantId})`;
  return DashboardRoot;
};

type ConfigsModule = typeof import('./dashboardConfig/configs');

const createDashboardRoute = (
  id: string,
  path: string,
  getConfig: (configs: ConfigsModule) => DashboardConfig,
  indexElement: React.ReactElement,
  layoutElement?: React.ReactElement,
) => {
  const tabChildren: RouteObject[] = [
    { index: true, element: indexElement },
    { path: ':tabId', element: <TabContent /> },
  ];
  return {
    id,
    path,
    loader: authenticatedLoader,
    handle: { roles: [instructorDashboardRole] },
    async lazy() {
      const [{ default: Main }, configs] = await Promise.all([
        import('./Main'),
        import('./dashboardConfig/configs'),
      ]);
      return { Component: buildDashboardComponent(Main, getConfig(configs)) };
    },
    children: layoutElement
      ? [{ element: layoutElement, children: tabChildren }]
      : tabChildren,
  };
};

const routes = [
  createDashboardRoute(
    'org.openedx.frontend.route.instructorDashboard.main',
    'instructor-dashboard/:courseId',
    m => m.instructorDashboardConfig,
    <InstructorTabRedirect />,
  ),
  createDashboardRoute(
    'org.openedx.frontend.route.ccxCoach.main',
    'ccx-coach/:courseId',
    m => m.ccxCoachConfig,
    <DefaultTabRedirect />,
    <CcxCourseIdGuard />,
  ),
];

export default routes;
