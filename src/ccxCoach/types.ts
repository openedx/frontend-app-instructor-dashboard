import type { TabProps } from '@src/instructorNav/useDashboardTabs';

export interface CcxCoachInfoResponse {
  courseId: string;
  ccxCourseId: string;
  tabs?: TabProps[];
}
