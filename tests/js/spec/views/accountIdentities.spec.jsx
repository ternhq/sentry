import {fireEvent, screen} from '@testing-library/react';
import {act} from 'react-dom/test-utils';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';

import AccountIdentities from 'app/views/settings/account/accountIdentities';

const ENDPOINT = '/users/me/social-identities/';

describe('AccountIdentities', function () {
  beforeEach(function () {
    MockApiClient.clearMockResponses();
  });

  it('renders empty', async function () {
    MockApiClient.addMockResponse({
      url: ENDPOINT,
      method: 'GET',
      body: [],
    });

    renderWithTheme(<AccountIdentities />, TestStubs.routerContext());

    // Wait for component to load
    await act(() => tick());

    // Verify empty message is displayed (getByText throws if not found)
    screen.getByText('There are no identities associated with this account');
  });

  it('renders list', async function () {
    MockApiClient.addMockResponse({
      url: ENDPOINT,
      method: 'GET',
      body: [
        {
          id: '1',
          provider: 'github',
          providerLabel: 'GitHub',
        },
      ],
    });

    renderWithTheme(<AccountIdentities />, TestStubs.routerContext());

    // Wait for component to load
    await act(() => tick());

    // Verify GitHub identity is displayed (getByText throws if not found)
    screen.getByText('GitHub');

    // Verify disconnect button is present
    screen.getByRole('button', {name: /disconnect/i});
  });

  it('disconnects identity', async function () {
    MockApiClient.addMockResponse({
      url: ENDPOINT,
      method: 'GET',
      body: [
        {
          id: '1',
          provider: 'github',
          providerLabel: 'GitHub',
        },
      ],
    });

    renderWithTheme(<AccountIdentities />, TestStubs.routerContext());

    // Wait for component to load
    await act(() => tick());

    const disconnectRequest = {
      url: `${ENDPOINT}1/`,
      method: 'DELETE',
    };

    const mock = MockApiClient.addMockResponse(disconnectRequest);

    expect(mock).not.toHaveBeenCalled();

    // Click the disconnect button
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: /disconnect/i}));
    });

    expect(mock).toHaveBeenCalledTimes(1);
    expect(mock).toHaveBeenCalledWith(
      `${ENDPOINT}1/`,
      expect.objectContaining({
        method: 'DELETE',
      })
    );
  });
});
