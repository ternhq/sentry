import React from 'react';

import {screen} from '@testing-library/react';
import {act} from 'react-dom/test-utils';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';

import AccountDetails from 'app/views/settings/account/accountDetails';

jest.mock('scroll-to-element', () => 'scroll-to-element');

const mockUserDetails = params => {
  MockApiClient.clearMockResponses();

  MockApiClient.addMockResponse({
    url: '/users/me/',
    method: 'GET',
    body: TestStubs.UserDetails(params),
  });
};

describe('AccountDetails', function () {
  beforeEach(function () {
    mockUserDetails();
  });

  it('renders', async function () {
    renderWithTheme(<AccountDetails location={{}} />, TestStubs.routerContext());

    // Wait for async data to load
    await act(() => tick());

    // Name input field (accessible name includes help text)
    expect(screen.getByRole('textbox', {name: /Name/})).toBeTruthy();

    // 4 SelectControls (react-select inputs don't have accessible names but there are 4 of them)
    // Theme, Stack Trace Order, Language, Timezone
    const selectInputs = screen.getAllByRole('textbox').filter(el => 
      el.id && el.id.startsWith('react-select-')
    );
    expect(selectInputs).toHaveLength(4);

    // Boolean field (24-hour clock checkbox)
    expect(screen.getByRole('checkbox', {name: 'Use a 24-hour clock'})).toBeTruthy();

    // RadioGroup for avatar
    expect(screen.getByRole('radiogroup')).toBeTruthy();
  });

  it('has username field if it is different than email', async function () {
    mockUserDetails({username: 'different@example.com'});
    renderWithTheme(<AccountDetails location={{}} />, TestStubs.routerContext());

    // Wait for async data to load
    await act(() => tick());

    const usernameField = screen.getByRole('textbox', {name: /Username/});
    expect(usernameField).toBeTruthy();
    expect(usernameField.disabled).toBe(false);
  });

  describe('Managed User', function () {
    it('does not have password fields', async function () {
      mockUserDetails({isManaged: true});
      renderWithTheme(<AccountDetails location={{}} />, TestStubs.routerContext());

      // Wait for async data to load
      await act(() => tick());

      expect(screen.getByRole('textbox', {name: /Name/})).toBeTruthy();

      // Password fields should not be present for managed users
      expect(screen.queryByLabelText(/password/i)).toBeNull();
    });

    it('has disabled username field if it is different than email', async function () {
      mockUserDetails({isManaged: true, username: 'different@example.com'});
      renderWithTheme(<AccountDetails location={{}} />, TestStubs.routerContext());

      // Wait for async data to load
      await act(() => tick());

      const usernameField = screen.getByRole('textbox', {name: /Username/});
      expect(usernameField).toBeTruthy();
      expect(usernameField.disabled).toBe(true);
    });
  });
});
