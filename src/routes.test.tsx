import React from 'react';
import { screen } from '@testing-library/react';
import { Navigate, useParams } from 'react-router-dom';
import { authenticatedLoader } from '@openedx/frontend-base';
import routes from './routes';
import { DashboardConfig, DashboardConfigProvider } from './dashboardConfig/DashboardConfigContext';
import { ccxCoachConfig } from './dashboardConfig/configs';
import { useWidgetProps } from './slots/SlotUtils';
import { instructorDashboardRole } from './constants';
import { renderWithIntl } from './testUtils';
import CourseInfoPage from './courseInfo/CourseInfoPage';
import { COURSE_PERMISSIONS } from './permissions';
import { mockCoursePermissions } from './permissions/testUtils';
import AccessErrorObserver from './providers/AccessErrorObserver';
import { AccessErrorGuard, AccessErrorProvider } from './providers/AccessErrorProvider';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: jest.fn(),
  Navigate: jest.fn(() => null),
}));

jest.mock('./slots/SlotUtils', () => ({
  useWidgetProps: jest.fn(),
}));

jest.mock('./permissions/useCoursePermissions');

jest.mock('@src/instructorNav/InstructorNav', () => ({
  __esModule: true,
  default: () => <div data-testid="instructor-nav" />,
}));

jest.mock('./dashboardConfig/configs', () => ({
  instructorDashboardConfig: {
    variantId: 'instructorDashboard',
    defaultTabs: [],
    routesSlotId: 'r.instructor',
    navTabsSlotId: 'n.instructor',
    useTabsInfo: () => ({ isLoading: false, data: { tabs: [] } }),
    titleMessage: { id: 't', defaultMessage: 't' },
    headerMessage: { id: 'h', defaultMessage: 'h' },
    defaultLandingTabId: 'course_info',
  },
  ccxCoachConfig: {
    variantId: 'ccxCoach',
    defaultTabs: [],
    routesSlotId: 'r.ccx',
    navTabsSlotId: 'n.ccx',
    useTabsInfo: () => ({ isLoading: false, data: { tabs: [] } }),
    titleMessage: { id: 't2', defaultMessage: 't2' },
    headerMessage: { id: 'h2', defaultMessage: 'h2' },
    defaultLandingTabId: 'new',
  },
}));

const testConfig: DashboardConfig = {
  variantId: 'test',
  defaultTabs: [
    { tabId: 'tab_a', content: <div>Content A</div> },
    { tabId: 'tab_b', content: <div>Content B</div> },
  ],
  routesSlotId: 'test.routes',
  navTabsSlotId: 'test.nav',
  useTabsInfo: () => ({ isLoading: false, data: { tabs: [] } }),
  titleMessage: { id: 't', defaultMessage: 't' },
  headerMessage: { id: 'h', defaultMessage: 'h' },
  defaultLandingTabId: 'course_info',
};

const renderWithConfig = (element: React.ReactNode, config = testConfig) => (
  renderWithIntl(<DashboardConfigProvider value={config}>{element}</DashboardConfigProvider>)
);

const courseId = 'course-v1:edX+DemoX+Demo_Course';
const courseInfo = { tabId: 'course_info', url: `/instructor-dashboard/${courseId}/course_info`, title: 'Course Info', sortOrder: 10 };
const enrollments = { tabId: 'enrollments', url: `/instructor-dashboard/${courseId}/enrollments`, title: 'Enrollments', sortOrder: 20 };
const courseTeam = { tabId: 'course_team', url: `/instructor-dashboard/${courseId}/course_team`, title: 'Course Team', sortOrder: 30 };
const dataDownloads = { tabId: 'data_downloads', url: `/instructor-dashboard/${courseId}/data_downloads`, title: 'Data Downloads', sortOrder: 60 };

describe('routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('shape', () => {
    it('exports two routes', () => {
      expect(routes).toHaveLength(2);
    });

    it.each([
      [0, 'org.openedx.frontend.route.instructorDashboard.main', 'instructor-dashboard/:courseId'],
      [1, 'org.openedx.frontend.route.ccxCoach.main', 'ccx-coach/:courseId'],
    ])('route %i has the expected id and path', (index, id, path) => {
      expect(routes[index].id).toBe(id);
      expect(routes[index].path).toBe(path);
    });

    it.each([[0], [1]])('route %i uses authenticatedLoader and the instructor role', (index) => {
      expect(routes[index].loader).toBe(authenticatedLoader);
      expect(routes[index].handle).toEqual({ roles: [instructorDashboardRole] });
    });

    it('the instructor-dashboard route has an index redirect and a :tabId child', () => {
      const children = routes[0].children!;
      expect(children).toHaveLength(2);
      expect(children[0]).toMatchObject({ index: true });
      expect(children[1]).toMatchObject({ path: ':tabId' });
    });

    it('the ccx-coach route wraps its tab children in a layout element (CcxCourseIdGuard)', () => {
      const children = routes[1].children!;
      expect(children).toHaveLength(1);
      const layout = children[0];
      expect(layout.element).toBeDefined();
      expect(layout.children).toHaveLength(2);
      expect(layout.children![0]).toMatchObject({ index: true });
      expect(layout.children![1]).toMatchObject({ path: ':tabId' });
    });
  });

  describe('lazy()', () => {
    beforeEach(() => {
      (useParams as jest.Mock).mockReturnValue({ courseId: 'course-v1:edX+DemoX+Demo_Course' });
    });

    it.each([
      [0, 'instructorDashboard', 'h'],
      [1, 'ccxCoach', 'h2'],
    ])('route %i lazily loads Main wrapped with the matching config', async (index, variantId, headerText) => {
      const result = await routes[index].lazy!();
      const { Component } = result as { Component: React.ComponentType & { displayName?: string } };

      expect(Component.displayName).toBe(`DashboardRoot(${variantId})`);

      renderWithIntl(<Component />);
      expect(screen.getByRole('main')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 2, name: headerText })).toBeInTheDocument();
      expect(screen.getByTestId('instructor-nav')).toBeInTheDocument();
    });
  });

  describe('dashboard entry redirects', () => {
    const renderIndex = (
      info: ReturnType<DashboardConfig['useTabsInfo']>,
      defaultLandingTabId = testConfig.defaultLandingTabId,
    ) => renderWithConfig(
      routes[0].children![0].element,
      { ...testConfig, defaultLandingTabId, useTabsInfo: () => info },
    );

    beforeEach(() => {
      (useParams as jest.Mock).mockReturnValue({ courseId });
      (useWidgetProps as jest.Mock).mockReturnValue([]);
    });

    it.each([
      ['Course Info is available', [courseTeam, courseInfo, enrollments], courseInfo.url],
      ['Course Info is unavailable', [courseTeam, enrollments], enrollments.url],
      ['only Course Team is available', [courseTeam], courseTeam.url],
      ['only Data Downloads is available', [dataDownloads], dataDownloads.url],
    ])('navigates to the first visible tab with AuthZ enabled when %s', (_, tabs, destination) => {
      renderIndex({ data: { tabs, authzEnabled: true }, isLoading: false });

      expect(Navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: destination, replace: true }),
        expect.anything(),
      );
    });

    it.each([false, undefined])('uses the configured default with authzEnabled=%s even when absent from the tab list', (authzEnabled) => {
      renderIndex({ data: { tabs: [dataDownloads], authzEnabled }, isLoading: false });

      expect(Navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: testConfig.defaultLandingTabId, replace: true }),
        expect.anything(),
      );
    });

    it('follows navigation order with AuthZ enabled even when the configured default is visible', () => {
      renderIndex({ data: { tabs: [courseTeam, enrollments], authzEnabled: true }, isLoading: false }, courseTeam.tabId);

      expect(Navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: enrollments.url, replace: true }),
        expect.anything(),
      );
    });

    it('includes slot overrides when choosing the first tab with AuthZ enabled', () => {
      const replacement = { ...courseTeam, url: '/custom-course-team', sortOrder: 5 };
      (useWidgetProps as jest.Mock).mockReturnValue([replacement]);

      renderIndex({ data: { tabs: [enrollments, courseTeam], authzEnabled: true }, isLoading: false });

      expect(Navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: replacement.url, replace: true }),
        expect.anything(),
      );
    });

    it('uses document navigation when the first authorized tab links to another application', () => {
      const url = `https://apps.example.com/communications/courses/${courseId}/bulk_email`;
      const replace = jest.fn();
      const location = jest.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, replace });

      try {
        renderIndex({
          data: { tabs: [{ tabId: 'bulk_email', url, title: 'Bulk Email', sortOrder: 100 }], authzEnabled: true },
          isLoading: false,
        });

        expect(replace).toHaveBeenCalledWith(url);
        expect(Navigate).not.toHaveBeenCalled();
      } finally {
        location.mockRestore();
      }
    });

    it('waits for the authorized tabs to load', () => {
      renderIndex({ isLoading: true });

      expect(Navigate).not.toHaveBeenCalled();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('shows the forbidden alert when no tabs are available', () => {
      renderIndex({ data: { tabs: [], authzEnabled: true }, isLoading: false });

      expect(screen.getByRole('alert')).toHaveTextContent('Access Denied');
      expect(Navigate).not.toHaveBeenCalled();
    });

    it.each([
      [403, 'Access Denied'],
      [500, 'Something went wrong'],
    ])('shows the dashboard guard error for metadata HTTP %i without redirecting', (status, message) => {
      const error = { response: { status } };
      const config = {
        ...testConfig,
        useTabsInfo: () => ({ data: { tabs: [courseInfo] }, isLoading: false, error }),
      };

      renderWithConfig(
        <AccessErrorProvider>
          <AccessErrorObserver />
          <AccessErrorGuard>{routes[0].children![0].element}</AccessErrorGuard>
        </AccessErrorProvider>,
        config,
      );

      expect(screen.getByRole('alert')).toHaveTextContent(message);
      expect(Navigate).not.toHaveBeenCalled();
    });

    it('redirects the CCX Coach index to its configured landing tab', () => {
      const useTabsInfo = jest.fn(ccxCoachConfig.useTabsInfo);
      renderWithConfig(routes[1].children![0].children![0].element, { ...ccxCoachConfig, useTabsInfo });

      expect(Navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'new', replace: true }),
        expect.anything(),
      );
      expect(useTabsInfo).not.toHaveBeenCalled();
    });
  });

  describe('TabContent (:tabId child)', () => {
    const getElement = () => routes[0].children![1].element;

    it('renders the matching defaultTabs content', () => {
      (useParams as jest.Mock).mockReturnValue({ tabId: 'tab_b' });
      (useWidgetProps as jest.Mock).mockReturnValue([]);

      renderWithConfig(getElement());

      expect(screen.getByText('Content B')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1, name: 'Page not found' })).not.toBeInTheDocument();
    });

    it('renders route-widget content when tabId matches a widget', () => {
      (useParams as jest.Mock).mockReturnValue({ tabId: 'widget_tab' });
      (useWidgetProps as jest.Mock).mockReturnValue([
        { tabId: 'widget_tab', content: <div>Widget Content</div> },
      ]);

      renderWithConfig(getElement());

      expect(screen.getByText('Widget Content')).toBeInTheDocument();
    });

    it('lets widgets override a defaultTab with the same tabId', () => {
      (useParams as jest.Mock).mockReturnValue({ tabId: 'tab_a' });
      (useWidgetProps as jest.Mock).mockReturnValue([
        { tabId: 'tab_a', content: <div>Overridden A</div> },
      ]);

      renderWithConfig(getElement());

      expect(screen.getByText('Overridden A')).toBeInTheDocument();
      expect(screen.queryByText('Content A')).not.toBeInTheDocument();
    });

    it('keeps a directly requested Course Info tab restricted when permission is denied', () => {
      (useParams as jest.Mock).mockReturnValue({ courseId, tabId: courseInfo.tabId });
      (useWidgetProps as jest.Mock).mockReturnValue([]);
      mockCoursePermissions({ [COURSE_PERMISSIONS.VIEW_COURSE_INFO]: false });

      renderWithConfig(getElement(), {
        ...testConfig,
        defaultTabs: [{ tabId: courseInfo.tabId, content: <CourseInfoPage /> }],
      });

      expect(screen.getByRole('alert')).toHaveTextContent('Access Denied');
      expect(Navigate).not.toHaveBeenCalled();
    });

    it('renders PageNotFound when no defaultTab or widget matches', () => {
      (useParams as jest.Mock).mockReturnValue({ tabId: 'missing' });
      (useWidgetProps as jest.Mock).mockReturnValue([]);

      renderWithIntl(
        <DashboardConfigProvider value={testConfig}>{getElement()}</DashboardConfigProvider>
      );

      expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    });
  });
});
