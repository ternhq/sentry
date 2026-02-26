import {screen} from '@testing-library/react';
import {act} from 'react-dom/test-utils';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';

import SessionHistory from 'app/views/settings/account/accountSecurity/sessionHistory';

// Mock ListLink to avoid router context issues
jest.mock('app/components/links/listLink', () => {
  return function MockListLink({children}) {
    return <a href="#">{children}</a>;
  };
});

const mockSessionApiResponse = [
  {
    countryCode: null,
    regionCode: null,
    lastSeen: '2018-09-07T17:24:36.590Z',
    ipAddress: '127.0.0.1',
    id: '1',
    firstSeen: '2018-09-07T06:17:26.714Z',
  },
  {
    countryCode: null,
    regionCode: null,
    lastSeen: '2018-09-08T17:26:13.000Z',
    ipAddress: '192.168.0.1',
    id: '2',
    firstSeen: '2018-09-08T14:12:16.000Z',
  },
];

describe('AccountSecuritySessionHistory', function () {
  beforeEach(function () {
    MockApiClient.clearMockResponses();
    MockApiClient.addMockResponse({
      url: '/users/me/ips/',
      body: mockSessionApiResponse,
    });
  });

  it('renders ip addresses', async function () {
    const params = {
      orgId: 'org-slug',
    };

    renderWithTheme(
      <SessionHistory
        location={TestStubs.location()}
        routes={[]}
        params={params}
        router={TestStubs.router()}
      />,
      TestStubs.routerContext()
    );

    // Wait for component to load (async API call)
    await act(() => tick());

    // Verify IP addresses are displayed (getByText throws if not found)
    screen.getByText('127.0.0.1');
    screen.getByText('192.168.0.1');
  });
});
