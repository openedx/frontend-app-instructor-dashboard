import { useParams, Link } from 'react-router-dom';
import { Nav, Navbar, Skeleton } from '@openedx/paragon';
import { useAlert } from '@src/providers/AlertProvider';
import { useAccessError } from '@src/providers/AccessErrorProvider';
import { useDashboardTabs } from './useDashboardTabs';

export type { TabProps } from './useDashboardTabs';

const InstructorNav = () => {
  const { tabId = '' } = useParams<{ tabId?: string }>();
  const { tabs, isLoading } = useDashboardTabs();
  const { clearAlerts } = useAlert();
  const { clearError, errorType } = useAccessError();

  const handleTabClick = () => {
    clearAlerts();
    clearError();
  };

  if (isLoading) {
    return <Skeleton className="lead" />;
  }

  if (tabs.length === 0 || errorType !== null) return null;

  return (
    <Navbar expand="md" className="py-0">
      <Nav
        variant="tabs"
        activeKey={tabId}
      >
        <Navbar.Toggle aria-controls="instructor-nav" />
        <Navbar.Collapse id="instructor-nav">
          {
            tabs.map((tab) => {
              const isInternal = tab.url.startsWith('/');
              return (
                <Nav.Item key={tab.tabId}>
                  <Nav.Link
                    {...(isInternal
                      ? { to: tab.url, as: Link }
                      : { href: tab.url }
                    )}
                    active={tab.tabId === tabId}
                    onClick={handleTabClick}
                  >
                    {tab.title}
                  </Nav.Link>
                </Nav.Item>
              );
            })
          }
        </Navbar.Collapse>
      </Nav>
    </Navbar>
  );
};

export default InstructorNav;
