import React from 'react';

import {act} from 'react-dom/test-utils';
import {render, screen} from '@testing-library/react';
import {cache} from '@emotion/css'; // eslint-disable-line emotion/no-vanilla
import {CacheProvider, ThemeProvider} from '@emotion/react';

import {initializeOrg} from 'sentry-test/initializeOrg';
import {lightTheme} from 'app/utils/theme';
import ProjectLatestAlerts from 'app/views/projectDetail/projectLatestAlerts';

function renderComponent(component) {
  return render(component, {
    wrapper: ({children}) => (
      <CacheProvider value={cache}>
        <ThemeProvider theme={lightTheme}>{children}</ThemeProvider>
      </CacheProvider>
    ),
  });
}

describe('ProjectDetail > ProjectLatestAlerts', function () {
  let endpointMock, rulesEndpointMock;
  const {organization, project, router} = initializeOrg();

  beforeEach(function () {
    endpointMock = MockApiClient.addMockResponse({
      url: `/organizations/${organization.slug}/incidents/`,
      body: [
        TestStubs.Incident({id: 1, status: 20}), // critical
        TestStubs.Incident({id: 2, status: 10}), // warning
        TestStubs.Incident({id: 3, status: 2}), // closed
      ],
    });
    rulesEndpointMock = MockApiClient.addMockResponse({
      url: `/organizations/${organization.slug}/alert-rules/`,
      body: [TestStubs.IncidentRule()],
    });
  });

  afterEach(function () {
    MockApiClient.clearMockResponses();
  });

  it('renders a list', async function () {
    renderComponent(
      <ProjectLatestAlerts
        organization={organization}
        projectSlug={project.slug}
        location={router.location}
        isProjectStabilized
      />
    );

    // Wait for async operations to complete
    await act(() => tick());

    expect(endpointMock).toHaveBeenCalledTimes(2); // one for closed, one for open
    expect(rulesEndpointMock).toHaveBeenCalledTimes(0);
    expect(endpointMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        query: {per_page: 3, status: expect.anything()},
      })
    );

    expect(screen.getByText('Latest Alerts')).toBeTruthy();

    // Check that we have 3 alert links (the component uses AlertRowLink which renders as <a>)
    const alertLinks = screen.getAllByText(/Too many Chrome errors/i);
    expect(alertLinks).toHaveLength(3);

    // Check the first alert link href
    expect(alertLinks[0].closest('a')).toHaveAttribute(
      'href',
      `/organizations/${organization.slug}/alerts/rules/details/4/`
    );
  });

  it('renders empty state', async function () {
    MockApiClient.clearMockResponses();
    MockApiClient.addMockResponse({
      url: `/organizations/${organization.slug}/incidents/`,
      body: [],
    });
    MockApiClient.addMockResponse({
      url: `/organizations/${organization.slug}/alert-rules/`,
      body: [TestStubs.IncidentRule()],
    });

    renderComponent(
      <ProjectLatestAlerts
        organization={organization}
        projectSlug={project.slug}
        location={router.location}
        isProjectStabilized
      />
    );

    await act(() => tick());

    // if there are no alerts, we check if any rules are set
    expect(screen.getByText('No alerts found')).toBeTruthy();
  });

  it('shows configure alerts buttons', async function () {
    MockApiClient.addMockResponse({
      url: `/organizations/${organization.slug}/incidents/`,
      body: [],
    });
    MockApiClient.addMockResponse({
      url: `/organizations/${organization.slug}/alert-rules/`,
      body: [],
    });

    renderComponent(
      <ProjectLatestAlerts
        organization={organization}
        projectSlug={project.slug}
        location={router.location}
        isProjectStabilized
      />
    );

    await act(() => tick());

    // These render as buttons with role="button" even though they're links
    const createRuleButton = screen.getByRole('button', {name: /Create Alert/i});
    const learnMoreButton = screen.getByRole('button', {name: /Learn More/i});

    expect(createRuleButton).toHaveAttribute(
      'href',
      `/organizations/${organization.slug}/alerts/${project.slug}/new/?referrer=project_detail`
    );

    expect(learnMoreButton).toHaveAttribute(
      'href',
      'https://docs.sentry.io/product/alerts-notifications/metric-alerts/'
    );
  });

  it('calls API with the right params', function () {
    renderComponent(
      <ProjectLatestAlerts
        organization={organization}
        projectSlug={project.slug}
        location={{
          query: {statsPeriod: '7d', environment: 'staging', somethingBad: 'nope'},
        }}
        projectId={project.slug}
        isProjectStabilized
      />
    );

    expect(endpointMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        query: {per_page: 3, statsPeriod: '7d', environment: 'staging', status: 'open'},
      })
    );
  });

  it('handles null dateClosed with resolved alerts', async function () {
    MockApiClient.addMockResponse({
      url: `/organizations/${organization.slug}/incidents/`,
      body: [
        TestStubs.Incident({id: 1, status: 20}), // critical
        TestStubs.Incident({id: 2, status: 10}), // warning
        TestStubs.Incident({id: 3, status: 2, dateClosed: null}), // closed with null dateClosed
      ],
    });

    renderComponent(
      <ProjectLatestAlerts
        organization={organization}
        projectSlug={project.slug}
        location={router.location}
        isProjectStabilized
      />
    );

    await act(() => tick());

    // The third alert with null dateClosed should show just "Resolved"
    expect(screen.getByText('Resolved')).toBeTruthy();
  });

  it('does not call API if project is not stabilized yet', function () {
    renderComponent(
      <ProjectLatestAlerts
        organization={organization}
        projectSlug={project.slug}
        location={router.location}
        isProjectStabilized={false}
      />
    );

    expect(endpointMock).toHaveBeenCalledTimes(0);
  });
});
