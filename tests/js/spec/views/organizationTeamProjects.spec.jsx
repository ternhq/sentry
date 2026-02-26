import {screen, fireEvent, within} from '@testing-library/react';
import {act} from 'react-dom/test-utils';

import {renderWithTheme} from 'sentry-test/reactTestingLibrary';
import {initializeOrg} from 'sentry-test/initializeOrg';

import {Client} from 'app/api';
import {TeamProjects as OrganizationTeamProjects} from 'app/views/settings/organizationTeams/teamProjects';

describe('OrganizationTeamProjects', function () {
  let team;
  let getMock;
  let putMock;
  let postMock;
  let deleteMock;

  const project = TestStubs.Project({teams: [team]});
  const project2 = TestStubs.Project({
    id: '3',
    slug: 'project-slug-2',
    name: 'Project Name 2',
  });

  const {organization} = initializeOrg({
    organization: TestStubs.Organization({slug: 'org-slug'}),
    projects: [project, project2],
  });

  beforeEach(function () {
    team = TestStubs.Team({slug: 'team-slug'});

    getMock = Client.addMockResponse({
      url: '/organizations/org-slug/projects/',
      body: [project, project2],
    });

    putMock = Client.addMockResponse({
      method: 'PUT',
      url: '/projects/org-slug/project-slug/',
      body: project,
    });

    postMock = Client.addMockResponse({
      method: 'POST',
      url: `/projects/org-slug/${project2.slug}/teams/${team.slug}/`,
      body: {...project2, teams: [team]},
      status: 201,
    });

    deleteMock = Client.addMockResponse({
      method: 'DELETE',
      url: `/projects/org-slug/${project2.slug}/teams/${team.slug}/`,
      body: {...project2, teams: []},
      status: 204,
    });
  });

  afterEach(function () {
    Client.clearMockResponses();
  });

  it('fetches linked and unlinked projects', function () {
    renderWithTheme(
      <OrganizationTeamProjects
        api={new MockApiClient()}
        organization={organization}
        params={{orgId: 'org-slug', teamId: team.slug}}
        location={{query: {}}}
      />
    );

    expect(getMock).toHaveBeenCalledTimes(2);

    expect(getMock.mock.calls[0][1].query.query).toBe('team:team-slug');
    expect(getMock.mock.calls[1][1].query.query).toBe('!team:team-slug');
  });

  it('Should render', async function () {
    renderWithTheme(
      <OrganizationTeamProjects
        api={new MockApiClient()}
        organization={organization}
        params={{orgId: 'org-slug', teamId: team.slug}}
        location={{query: {}}}
      />
    );

    // Wait for the projects to load and render
    await act(() => tick());

    // Verify the project name is displayed
    expect(screen.getByText('project-slug')).toBeTruthy();
  });

  it('Should allow bookmarking', async function () {
    renderWithTheme(
      <OrganizationTeamProjects
        api={new MockApiClient()}
        organization={organization}
        params={{orgId: 'org-slug', teamId: team.slug}}
        location={{query: {}}}
      />
    );

    // Wait for the projects to load
    await act(() => tick());

    // Find the bookmark stars - they're SVGs with the Star/BookmarkLink class
    const stars = document.querySelectorAll('[class*="BookmarkLink"]');
    expect(stars).toHaveLength(2);

    await act(async () => {
      fireEvent.click(stars[0]);
      await tick();
    });

    expect(putMock).toHaveBeenCalledTimes(1);
  });

  it('Should allow adding and removing projects', async function () {
    renderWithTheme(
      <OrganizationTeamProjects
        api={new MockApiClient()}
        organization={organization}
        params={{orgId: 'org-slug', teamId: team.slug}}
        location={{query: {}}}
      />
    );

    // Wait for the projects to load
    await act(() => tick());

    // Click the "Add Project" dropdown button
    const addButton = screen.getByText('Add Project');
    await act(async () => {
      fireEvent.click(addButton);
      await tick();
    });

    // Find the autocomplete list using querySelector since RTL getByTestId may have issues
    const autocompleteList = document.querySelector('[data-test-id="autocomplete-list"]');
    expect(autocompleteList).toBeTruthy();

    // Find the project item within the list and click it
    const projectItem = within(autocompleteList).getByText('project-slug-2');
    await act(async () => {
      fireEvent.click(projectItem);
      await tick();
    });

    expect(postMock).toHaveBeenCalledTimes(1);

    // Wait for the project list to update
    await act(() => tick());

    // Find and click the remove button for the second project
    const removeButtons = screen.getAllByRole('button', {name: /remove/i});
    await act(async () => {
      fireEvent.click(removeButtons[1]);
      await tick();
    });

    expect(deleteMock).toHaveBeenCalledTimes(1);
  });

  it('handles filtering unlinked projects', async function () {
    renderWithTheme(
      <OrganizationTeamProjects
        api={new MockApiClient()}
        organization={organization}
        params={{orgId: 'org-slug', teamId: team.slug}}
        location={{query: {}}}
      />
    );

    // Wait for the projects to load
    await act(() => tick());

    expect(getMock).toHaveBeenCalledTimes(2);

    // Click the "Add Project" dropdown button
    const addButton = screen.getByText('Add Project');
    await act(async () => {
      fireEvent.click(addButton);
      await tick();
    });

    // Find the search input and type in it to filter projects
    const input = screen.getByRole('textbox');
    await act(async () => {
      fireEvent.change(input, {target: {value: 'a'}});
      await tick();
    });

    expect(getMock).toHaveBeenCalledTimes(3);

    expect(getMock).toHaveBeenCalledWith(
      '/organizations/org-slug/projects/',
      expect.objectContaining({
        query: expect.objectContaining({
          query: '!team:team-slug a',
        }),
      })
    );
  });
});
