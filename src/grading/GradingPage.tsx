import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useIntl } from '@openedx/frontend-base';
import { Button, ButtonGroup, Card, Skeleton } from '@openedx/paragon';
import { PendingTasks } from '@src/components/PendingTasks';
import { useCourseInfo } from '@src/data/apiHook';
import GradingActionRow from '@src/grading/components/GradingActionRow';
import GradingLearnerContent from '@src/grading/components/GradingLearnerContent';
import messages from '@src/grading/messages';
import { GradingToolsType } from '@src/grading/types';
import { COURSE_PERMISSIONS, PermissionAlert, PermissionGate, useCoursePermission } from '@src/permissions';
import AccessErrorAlert from '@src/providers/AccessErrorAlert';

const GradingContent = () => {
  const intl = useIntl();
  const { allowed: canManageGrading } = useCoursePermission(COURSE_PERMISSIONS.MANAGE_LEARNER_GRADING);
  const { allowed: canManageBulkGrading } = useCoursePermission(COURSE_PERMISSIONS.MANAGE_BULK_LEARNER_GRADING);
  const [preferredTools, setSelectedTools] = useState<GradingToolsType>('single');
  // Derived on every render so the active tool always matches the granted permissions,
  // even if they resolve after the first render (e.g. the legacy Gradebook access path).
  let selectedTools: GradingToolsType = preferredTools;
  if (!canManageGrading) {
    selectedTools = 'all';
  } else if (!canManageBulkGrading) {
    selectedTools = 'single';
  }
  const [isPendingTasksOpen, setIsPendingTasksOpen] = useState(false);

  const handleOpenPendingTasks = () => {
    setIsPendingTasksOpen(true);
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center">
        <h3 className="text-primary-700 mb-0">{intl.formatMessage(messages.pageTitle)}</h3>
        <GradingActionRow />
      </div>
      <PermissionGate
        anyOf={[COURSE_PERMISSIONS.MANAGE_LEARNER_GRADING, COURSE_PERMISSIONS.MANAGE_BULK_LEARNER_GRADING]}
        fallback={<PermissionAlert className="mt-4" />}
      >
        <Card className="bg-light-200 p-4 mt-4.5">
          <ButtonGroup className="d-block">
            <PermissionGate
              permission={COURSE_PERMISSIONS.MANAGE_LEARNER_GRADING}
            >
              <Button
                onClick={() => setSelectedTools('single')}
                variant={selectedTools === 'single' ? 'primary' : 'outline-primary'}
              >
                {intl.formatMessage(messages.singleLearner)}
              </Button>
            </PermissionGate>
            <PermissionGate
              permission={COURSE_PERMISSIONS.MANAGE_BULK_LEARNER_GRADING}
            >
              <Button
                onClick={() => setSelectedTools('all')}
                variant={selectedTools === 'all' ? 'primary' : 'outline-primary'}
              >
                {intl.formatMessage(messages.allLearners)}
              </Button>
            </PermissionGate>
          </ButtonGroup>
          <GradingLearnerContent toolType={selectedTools} onShowTasks={handleOpenPendingTasks} />
        </Card>
        <PendingTasks isOpen={isPendingTasksOpen} onToggle={() => setIsPendingTasksOpen(prev => !prev)} />
      </PermissionGate>
    </>
  );
};

// Tab visibility comes from courseInfo.tabs; this gate protects direct URLs.
const GradingPage = () => {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const { data } = useCourseInfo(courseId);

  // Gradebook uses legacy access checks until its API adopts AuthZ.
  if (data?.hasGradebookAccess) {
    return <GradingContent />;
  }

  return (
    <PermissionGate
      anyOf={[
        COURSE_PERMISSIONS.VIEW_GRADING_CONFIGURATION,
        COURSE_PERMISSIONS.VIEW_GRADING_SETTINGS,
        COURSE_PERMISSIONS.MANAGE_LEARNER_GRADING,
        COURSE_PERMISSIONS.MANAGE_BULK_LEARNER_GRADING,
      ]}
      loading={<Skeleton className="lead" />}
      fallback={<AccessErrorAlert errorType="forbidden" />}
    >
      <GradingContent />
    </PermissionGate>
  );
};

export default GradingPage;
