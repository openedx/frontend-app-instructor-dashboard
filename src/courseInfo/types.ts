import { TabProps } from '@src/instructorNav/useDashboardTabs';

export interface CourseInfoResponse {
  courseId: string;
  displayName: string;
  courseNumber: string;
  courseRun: string;
  enrollmentCounts: EnrollmentCounts;
  start: string | null;
  end: string | null;
  tabs?: TabProps[];
  totalEnrollment: number;
  studioUrl: string;
  pacing: string;
  org?: string;
  numSections: number;
  hasStarted: boolean;
  hasEnded: boolean;
  enrollmentEnd: string | null;
  enrollmentStart: string | null;
  gradeCutoffs: string | null;
  staffCount: number;
  learnerCount: number;
  permissions: {
    admin: boolean;
    dataResearcher: boolean;
    [key: string]: boolean;
  };
  /**
   * Whether AuthZ is enabled for the course (`authz.enable_course_authoring`
   * waffle flag). Passed to frontend-base `usePermissions` as `featureEnabled`
   * so permissions are only checked through AuthZ when it is on. Optional
   * because older backends do not send it. See `@src/permissions`.
   */
  authzEnabled?: boolean;
  /**
   * Whether the current user passes the Gradebook API's legacy access checks.
   * Always returned by the backend, regardless of whether AuthZ is enabled.
   * Controls the View Gradebook link until the Gradebook API adopts AuthZ.
   */
  hasGradebookAccess: boolean;
  gradebookUrl: string;
  studioGradingUrl?: string;
  certificatesEnabled?: boolean;
  proctoredExamsEnabled?: boolean;
  adminConsoleUrl: string | null;
  username: string;
}

interface EnrollmentCounts extends Record<string, number> {
  total: number;
}
