# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Pespo: as visualizações do espaço também abrem como kanban e calendário, que pedem os itens agrupados. O agrupamento
junta vários projetos e não pode mostrar mais do que a planilha já mostrava."""

import pytest
from rest_framework import status

from plane.db.models import Issue, IssueAssignee, Project, ProjectMember, State, User, WorkspaceMember


def _project(workspace, owner, name, identifier):
    project = Project.objects.create(name=name, identifier=identifier, workspace=workspace, created_by=owner)
    states = {
        group: State.objects.create(name=f"{name} {group}", group=group, color="#000", project=project)
        for group in ("backlog", "started", "completed")
    }
    return project, states


@pytest.fixture
def board(workspace, create_user):
    """Dois projetos da pessoa e um de que ela não participa."""
    aivu, aivu_states = _project(workspace, create_user, "Aivu", "AIV")
    site, site_states = _project(workspace, create_user, "Site", "SIT")
    secret, secret_states = _project(workspace, create_user, "Alheio", "ALH")
    for project in (aivu, site):
        ProjectMember.objects.create(project=project, member=create_user, role=20)

    def issue(project, state, name, **kwargs):
        return Issue.objects.create(project=project, workspace=workspace, state=state, name=name, **kwargs)

    issues = {
        "roteiro": issue(aivu, aivu_states["started"], "Roteiro", priority="high", target_date="2026-12-10"),
        "corte": issue(aivu, aivu_states["backlog"], "Corte", priority="low", target_date="2026-12-15"),
        "banner": issue(site, site_states["started"], "Banner", priority="high", target_date="2026-12-10"),
        "sem_data": issue(site, site_states["completed"], "Sem data"),
        "alheio": issue(secret, secret_states["started"], "Alheio", priority="high", target_date="2026-12-10"),
    }
    IssueAssignee.objects.create(
        issue=issues["roteiro"], assignee=create_user, project=aivu, workspace=workspace
    )
    return {"aivu": aivu, "site": site, "secret": secret, "issues": issues}


def _names(response, group):
    return {issue["name"] for issue in response.data["results"].get(str(group), {}).get("results", [])}


@pytest.mark.contract
@pytest.mark.django_db
class TestWorkspaceViewGrouping:
    def _get(self, client, workspace, **params):
        return client.get(f"/api/workspaces/{workspace.slug}/issues/", params)

    def test_groups_by_state_group_across_projects(self, session_client, workspace, board):
        response = self._get(session_client, workspace, group_by="state__group", per_page=30)

        assert response.status_code == status.HTTP_200_OK
        assert response.data["grouped_by"] == "state__group"
        assert _names(response, "started") == {"Roteiro", "Banner"}
        assert _names(response, "backlog") == {"Corte"}
        assert _names(response, "completed") == {"Sem data"}
        assert response.data["results"]["started"]["total_results"] == 2
        assert response.data["total_count"] == 4

    def test_project_columns_only_bring_the_persons_projects(self, session_client, workspace, board):
        response = self._get(session_client, workspace, group_by="project_id", per_page=30)

        assert set(response.data["results"]) == {str(board["aivu"].id), str(board["site"].id)}
        assert _names(response, board["site"].id) == {"Banner", "Sem data"}

    def test_groups_by_assignee_keeps_unassigned_items(self, session_client, workspace, board, create_user):
        response = self._get(session_client, workspace, group_by="assignees__id", per_page=30)

        assert _names(response, create_user.id) == {"Roteiro"}
        assert _names(response, "None") == {"Corte", "Banner", "Sem data"}
        roteiro = response.data["results"][str(create_user.id)]["results"][0]
        assert [str(user_id) for user_id in roteiro["assignee_ids"]] == [str(create_user.id)]

    def test_calendar_brings_only_the_days_in_range(self, session_client, workspace, board):
        response = self._get(
            session_client,
            workspace,
            group_by="target_date",
            target_date="2026-12-01;after,2026-12-12;before",
            per_page=4,
        )

        assert set(response.data["results"]) == {"2026-12-10"}
        assert _names(response, "2026-12-10") == {"Roteiro", "Banner"}

    def test_next_page_of_a_column(self, session_client, workspace, board):
        first = self._get(session_client, workspace, group_by="state__group", per_page=1, order_by="-created_at")
        assert _names(first, "started") == {"Banner"}
        assert first.data["results"]["started"]["total_results"] == 2

        more = self._get(
            session_client, workspace, state_group="started", per_page=1, cursor="1:1:0", order_by="-created_at"
        )
        assert [issue["name"] for issue in more.data["results"]] == ["Roteiro"]

    @pytest.mark.parametrize(
        "order_by",
        ["-created_at", "-updated_at", "start_date", "-priority", "target_date", "assignees__first_name", "labels__name"],
    )
    @pytest.mark.parametrize("group_by", ["state__group", "project_id", "priority", "assignees__id"])
    def test_every_column_accepts_every_order(self, session_client, workspace, board, group_by, order_by):
        response = self._get(session_client, workspace, group_by=group_by, order_by=order_by, per_page=30)

        assert response.status_code == status.HTTP_200_OK
        found = {issue["id"] for group in response.data["results"].values() for issue in group["results"]}
        assert found == {issue.id for name, issue in board["issues"].items() if name != "alheio"}

    def test_guest_sees_only_what_they_created(self, api_client, workspace, board):
        guest = User.objects.create(email="cliente@acme.com", username="cliente-acme")
        WorkspaceMember.objects.create(workspace=workspace, member=guest, role=5)
        ProjectMember.objects.create(project=board["aivu"], member=guest, role=5)
        own = Issue.objects.create(project=board["aivu"], workspace=workspace, name="Pedido do cliente")
        Issue.objects.filter(pk=own.pk).update(created_by=guest)
        api_client.force_authenticate(user=guest)

        response = self._get(api_client, workspace, group_by="project_id", per_page=30)

        assert response.status_code == status.HTTP_200_OK
        assert set(response.data["results"]) == {str(board["aivu"].id)}
        assert _names(response, board["aivu"].id) == {"Pedido do cliente"}

    def test_unknown_group_is_refused(self, session_client, workspace, board):
        response = self._get(session_client, workspace, group_by="created_by__password")

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_without_group_the_spreadsheet_answer_is_the_same(self, session_client, workspace, board):
        response = self._get(session_client, workspace, per_page=100)

        assert response.data["grouped_by"] is None
        assert {issue["name"] for issue in response.data["results"]} == {"Roteiro", "Corte", "Banner", "Sem data"}
