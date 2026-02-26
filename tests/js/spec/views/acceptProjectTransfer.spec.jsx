import {screen, fireEvent} from '@testing-library/react';
import {act} from 'react-dom/test-utils';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';

import AcceptProjectTransfer from 'app/views/acceptProjectTransfer';

describe('AcceptProjectTransfer', function () {
  let getMock;
  let postMock;
  const endpoint = '/accept-transfer/';

  beforeEach(function () {
    MockApiClient.clearMockResponses();

    getMock = MockApiClient.addMockResponse({
      url: endpoint,
      method: 'GET',
      body: {
        project: TestStubs.Project(),
        organizations: [TestStubs.Organization()],
      },
    });

    postMock = MockApiClient.addMockResponse({
      url: endpoint,
      method: 'POST',
      statusCode: 204,
    });
  });

  it('renders', async function () {
    renderWithTheme(
      <AcceptProjectTransfer
        location={{
          pathname: 'endpoint',
          query: {data: 'XYZ'},
        }}
      />
    );

    await act(() => tick());

    expect(getMock).toHaveBeenCalled();
  });

  it('submits', async function () {
    renderWithTheme(
      <AcceptProjectTransfer
        location={{
          pathname: 'endpoint',
          query: {data: 'XYZ'},
        }}
      />
    );

    await act(() => tick());

    // Verify data was fetched
    expect(getMock).toHaveBeenCalled();

    // Find and click the submit button
    const submitButton = screen.getByRole('button', {name: /transfer project/i});

    await act(async () => {
      fireEvent.click(submitButton);
    });

    expect(postMock).toHaveBeenCalled();
  });
});
