import { useParams } from 'react-router-dom';
import { useDashboardConfig } from '@src/dashboardConfig/DashboardConfigContext';
import { useWidgetProps } from '@src/slots/SlotUtils';

export interface TabProps {
  tabId: string;
  url: string;
  title: string;
  sortOrder: number;
}

/**
 * Builds the list of instructor dashboard tabs for the current course.
 *
 * Starts from the tabs returned by the dashboard config's `useTabsInfo` (the LMS
 * already filters them by the user's course permissions), then merges the tabs
 * provided through the `navTabsSlotId` widget slot: a slot tab with a `tabId` and
 * `title` is added, or replaces the LMS tab with the same `tabId`. The result is
 * sorted by `sortOrder` (tabs without one go last). While the tabs info is loading,
 * `tabs` is empty.
 *
 * Shared by `InstructorNav` and the landing redirect in `routes.tsx`.
 *
 * @returns The sorted `tabs`, plus `authzEnabled`, `isLoading` and `error` from the tabs info query.
 */
export const useDashboardTabs = () => {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const { useTabsInfo, navTabsSlotId } = useDashboardConfig();
  const { data, isLoading, error } = useTabsInfo(courseId);
  const authzEnabled = data?.authzEnabled ?? false;
  const widgetTabs = useWidgetProps<TabProps>(navTabsSlotId);

  if (isLoading) return { tabs: [], authzEnabled, isLoading, error };

  // The LMS filters its tabs by course permissions. Slot tabs can add to or replace them.
  const tabsById = new Map(data?.tabs?.map(tab => [tab.tabId, tab]));
  widgetTabs.forEach(tab => {
    if (tab.tabId && tab.title) {
      tabsById.set(tab.tabId, tab);
    }
  });

  const tabs = [...tabsById.values()].sort((a, b) => (a.sortOrder ?? 1000) - (b.sortOrder ?? 1000));
  return { tabs, authzEnabled, isLoading, error };
};
