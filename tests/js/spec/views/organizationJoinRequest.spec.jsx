import {screen, fireEvent} from '@testing-library/react';
import {act} from 'react-dom/test-utils';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';

import {addErrorMessage} from 'app/actionCreators/indicator';
import {trackAdhocEvent} from 'app/utils/analytics';
import OrganizationJoinRequest from 'app/views/organizationJoinRequest';

jest.mock('app/utils/analytics', () => ({
  trackAdhocEvent: jest.fn(),
}));
jest.mock('app/actionCreators/indicator');

describe('OrganizationJoinRequest', function () {
  const org = TestStubs.Organization({slug: 'test-org'});
  const endpoint = `/organizations/${org.slug}/join-request/`;

  beforeEach(function () {
    trackAdhocEvent.mockClear();
    MockApiClient.clearMockResponses();
  });

  it('renders', function () {
    renderWithTheme(<OrganizationJoinRequest params={{orgId: org.slug}} />);

    expect(screen.getByRole('heading', {name: 'Request to Join'})).toBeTruthy();
    expect(screen.getByRole('textbox', {name: 'Email Address'})).toBeTruthy();
    expect(screen.getByRole('button', {name: 'Request to Join'})).toBeTruthy();

    expect(trackAdhocEvent).toHaveBeenCalledWith({
      eventKey: 'join_request.viewed',
      org_slug: org.slug,
    });
  });

  it('submits', async function () {
    const postMock = MockApiClient.addMockResponse({
      url: endpoint,
      method: 'POST',
    });

    renderWithTheme(<OrganizationJoinRequest params={{orgId: org.slug}} />);

    fireEvent.change(screen.getByRole('textbox', {name: 'Email Address'}), {
      target: {value: 'email@example.com'},
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Request to Join'}));
      await tick();
    });

    expect(postMock).toHaveBeenCalled();
    expect(screen.getByRole('heading', {name: 'Request Sent'})).toBeTruthy();
    expect(screen.queryByRole('textbox', {name: 'Email Address'})).toBeNull();
    expect(screen.queryByRole('button', {name: 'Request to Join'})).toBeNull();
  });

  it('errors', async function () {
    const postMock = MockApiClient.addMockResponse({
      url: endpoint,
      method: 'POST',
      statusCode: 400,
    });

    renderWithTheme(<OrganizationJoinRequest params={{orgId: org.slug}} />);

    fireEvent.change(screen.getByRole('textbox', {name: 'Email Address'}), {
      target: {value: 'email@example.com'},
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Request to Join'}));
      await tick();
    });

    expect(postMock).toHaveBeenCalled();
    expect(addErrorMessage).toHaveBeenCalled();
    expect(screen.getByRole('heading', {name: 'Request to Join'})).toBeTruthy();
    expect(screen.getByRole('textbox', {name: 'Email Address'})).toBeTruthy();
    expect(screen.getByRole('button', {name: 'Request to Join'})).toBeTruthy();
  });

  it('cancels', function () {
    const spy = jest.spyOn(window.location, 'assign').mockImplementation(() => {});
    renderWithTheme(<OrganizationJoinRequest params={{orgId: org.slug}} />);

    fireEvent.click(screen.getByRole('button', {name: 'Cancel'}));
    expect(spy).toHaveBeenCalledWith(`/auth/login/${org.slug}/`);
  });
});
