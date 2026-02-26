import {fireEvent, screen} from '@testing-library/react';
import {act} from 'react-dom/test-utils';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';

import GlobalModal from 'app/components/globalModal';
import AccountClose from 'app/views/settings/account/accountClose';

describe('AccountClose', function () {
  let deleteMock;

  beforeEach(function () {
    MockApiClient.clearMockResponses();
    MockApiClient.addMockResponse({
      url: '/organizations/?owner=1',
      body: [
        {
          organization: TestStubs.Organization(),
          singleOwner: true,
        },
        {
          organization: TestStubs.Organization({
            id: '4',
            slug: 'non-single-owner',
          }),
          singleOwner: false,
        },
      ],
    });

    deleteMock = MockApiClient.addMockResponse({
      url: '/users/me/',
      method: 'DELETE',
    });
  });

  it('lists all orgs user is an owner of', async function () {
    renderWithTheme(<AccountClose />, TestStubs.routerContext());

    // Render global modal for confirm dialog
    renderWithTheme(<GlobalModal />);

    // Wait for orgs to load
    await act(() => tick());

    const checkboxes = screen.getAllByRole('checkbox');

    // Input for single owner org - should be checked and disabled
    expect(checkboxes[0].checked).toBe(true);
    expect(checkboxes[0].disabled).toBe(true);

    // Input for non-single-owner org - should be unchecked and enabled
    expect(checkboxes[1].checked).toBe(false);
    expect(checkboxes[1].disabled).toBe(false);

    // Can check 2nd org
    await act(async () => {
      fireEvent.click(checkboxes[1]);
    });

    expect(checkboxes[1].checked).toBe(true);

    // Delete - click the "Close Account" button to open confirm dialog
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: /close account/i}));
    });

    // Wait for modal to appear
    await act(() => tick());

    // Click Confirm button in modal
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: /confirm/i}));
    });

    // Wait for delete request to be made
    await act(() => tick());

    expect(deleteMock).toHaveBeenCalledWith(
      '/users/me/',
      expect.objectContaining({
        data: {
          organizations: ['org-slug', 'non-single-owner'],
        },
      })
    );
  });
});
