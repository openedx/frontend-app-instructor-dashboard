import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSiteConfig } from '@openedx/frontend-base';
import DetailAssessmentsList from './DetailAssessmentsList';
import { useDetailAssessmentsData } from '@src/openResponses/data/apiHook';
import { renderWithIntl } from '@src/testUtils';
import messages from '@src/openResponses/messages';

jest.mock('react-router-dom', () => ({
  useParams: () => ({ courseId: 'course-v1:edX+Test+2024' }),
}));

jest.mock('@src/openResponses/data/apiHook', () => ({
  useDetailAssessmentsData: jest.fn(),
}));

const mockResults = [
  {
    blockId: 'block-v1:edX+Test+2024+type@openassessment+block@ora1',
    unitName: 'Unit 1',
    displayName: 'Assessment 1',
    totalResponses: 2,
    training: 0,
    peer: 1,
    self: 0,
    waiting: 0,
    staff: 0,
    finalGradeReceived: 1,
    staffOraGradingUrl: 'http://test-url.com',
  },
];

describe('DetailAssessmentsList', () => {
  it('renders loading state', () => {
    (useDetailAssessmentsData as jest.Mock).mockReturnValue({
      data: { count: 0, results: [] },
      isLoading: true,
    });
    renderWithIntl(<DetailAssessmentsList />);
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('renders table with data', () => {
    (useDetailAssessmentsData as jest.Mock).mockReturnValue({
      data: { count: 1, results: mockResults },
      isLoading: false,
    });
    renderWithIntl(<DetailAssessmentsList />);
    expect(screen.getByText(mockResults[0].unitName)).toBeInTheDocument();
    expect(screen.getByText(mockResults[0].displayName)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View and Grade Responses/i })).toBeInTheDocument();
  });

  it('links the assessment name to the block in the course', () => {
    (useDetailAssessmentsData as jest.Mock).mockReturnValue({
      data: { count: 1, results: mockResults },
      isLoading: false,
    });
    renderWithIntl(<DetailAssessmentsList />);
    expect(screen.getByRole('link', { name: mockResults[0].displayName })).toHaveAttribute(
      'href',
      `${getSiteConfig().lmsBaseUrl}/courses/course-v1:edX+Test+2024/jump_to/${mockResults[0].blockId}`,
    );
  });

  it('renders correct number of columns', () => {
    (useDetailAssessmentsData as jest.Mock).mockReturnValue({
      data: { count: 1, results: mockResults },
      isLoading: false,
    });
    renderWithIntl(<DetailAssessmentsList />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(10);
  });

  it('calls fetchData on page change', async () => {
    (useDetailAssessmentsData as jest.Mock).mockReturnValue({
      data: { count: 30, results: mockResults },
      isLoading: false,
    });
    renderWithIntl(<DetailAssessmentsList />);
    const nextButton = screen.getByLabelText(/next/i);
    const user = userEvent.setup();
    await user.click(nextButton);
    await waitFor(() => {
      expect(useDetailAssessmentsData).toHaveBeenCalled();
    });
  });

  it('renders empty state when no data', () => {
    (useDetailAssessmentsData as jest.Mock).mockReturnValue({
      data: { count: 0, results: [] },
      isLoading: false,
    });
    renderWithIntl(<DetailAssessmentsList />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText(messages.noAssessmentsFoundMessage.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText('View and Grade Responses')).not.toBeInTheDocument();
  });
});
