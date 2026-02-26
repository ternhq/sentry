import React from 'react';

import {fireEvent, screen, waitFor} from '@testing-library/react';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';

import {Client} from 'app/api';
import PasswordForm from 'app/views/settings/account/passwordForm';

const ENDPOINT = '/users/me/password/';

describe('PasswordForm', function () {
  let putMock;
  const routerContext = TestStubs.routerContext([
    {
      router: {
        ...TestStubs.router(),
        params: {
          authId: 15,
        },
      },
    },
  ]);

  beforeEach(function () {
    Client.clearMockResponses();
    putMock = Client.addMockResponse({
      url: ENDPOINT,
      method: 'PUT',
    });
  });

  it('has 3 text inputs', function () {
    renderWithTheme(<PasswordForm />, routerContext);

    const passwordInputs = screen.getAllByLabelText(/password/i);
    expect(passwordInputs).toHaveLength(3);
  });

  it('does not submit when any password field is empty', function () {
    renderWithTheme(<PasswordForm />, routerContext);

    const currentPasswordInput = screen.getByLabelText('Current Password');
    const newPasswordInput = screen.getByLabelText('New Password');
    const verifyPasswordInput = screen.getByLabelText('Verify New Password');

    // Only fill current password, leave others empty
    fireEvent.change(currentPasswordInput, {target: {value: 'test'}});
    fireEvent.click(screen.getByRole('button', {name: /change password/i}));
    expect(putMock).not.toHaveBeenCalled();

    // Clear current, fill new passwords
    fireEvent.change(currentPasswordInput, {target: {value: ''}});
    fireEvent.change(newPasswordInput, {target: {value: 'test'}});
    fireEvent.change(verifyPasswordInput, {target: {value: 'test'}});
    fireEvent.click(screen.getByRole('button', {name: /change password/i}));
    expect(putMock).not.toHaveBeenCalled();
  });

  it('does not submit when new passwords dont match', function () {
    renderWithTheme(<PasswordForm />, routerContext);

    fireEvent.change(screen.getByLabelText('Current Password'), {target: {value: 'test'}});
    fireEvent.change(screen.getByLabelText('New Password'), {target: {value: 'test'}});
    fireEvent.change(screen.getByLabelText('Verify New Password'), {target: {value: 'nottest'}});
    fireEvent.click(screen.getByRole('button', {name: /change password/i}));

    expect(putMock).not.toHaveBeenCalled();
  });

  it('calls API when all fields are validated and clears form on success', async function () {
    renderWithTheme(<PasswordForm />, routerContext);

    const currentPasswordInput = screen.getByLabelText('Current Password');
    const newPasswordInput = screen.getByLabelText('New Password');
    const verifyPasswordInput = screen.getByLabelText('Verify New Password');

    fireEvent.change(currentPasswordInput, {target: {value: 'test'}});
    fireEvent.change(newPasswordInput, {target: {value: 'nottest'}});
    fireEvent.change(verifyPasswordInput, {target: {value: 'nottest'}});
    fireEvent.click(screen.getByRole('button', {name: /change password/i}));

    expect(putMock).toHaveBeenCalledWith(
      ENDPOINT,
      expect.objectContaining({
        method: 'PUT',
        data: {
          password: 'test',
          passwordNew: 'nottest',
          passwordVerify: 'nottest',
        },
      })
    );

    // Wait for form to clear after successful submission
    await waitFor(() => {
      expect(currentPasswordInput).toHaveValue('');
    });
  });

  it('validates mismatched passwords and removes validation on match', async function () {
    renderWithTheme(<PasswordForm />, routerContext);

    fireEvent.change(screen.getByLabelText('Current Password'), {target: {value: 'test'}});
    fireEvent.change(screen.getByLabelText('New Password'), {target: {value: 'nottest'}});
    fireEvent.change(screen.getByLabelText('Verify New Password'), {target: {value: 'nottest-mismatch'}});

    // Error should appear
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();

    // Fix the mismatch
    fireEvent.change(screen.getByLabelText('Verify New Password'), {target: {value: 'nottest'}});

    // Error should disappear
    await waitFor(() => {
      expect(screen.queryByText('Passwords do not match')).not.toBeInTheDocument();
    });
  });
});
