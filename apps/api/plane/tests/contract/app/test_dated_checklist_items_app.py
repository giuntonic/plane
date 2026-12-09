# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Pespo 1.10: itens de checklist com data, para o gantt e o calendário."""

from datetime import date

import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from plane.db.models import Issue, IssueChecklistItem, Project, ProjectMember, State, User, WorkspaceMember


def make_project(workspace, user, identifier, role=20):
    project = Project.objects.create(name=identifier, identifier=identifier, workspace=workspace, created_by=user)
    if role:
        ProjectMember.objects.create(project=project, member=user, role=role, is_active=True)
    return project


def make_issue(project, name="Item", created_by=None):
    state, _ = State.objects.get_or_create(
        name="Todo", group="unstarted", project=project, workspace=project.workspace
    )
    issue = Issue.objects.create(name=name, project=project, workspace=project.workspace, state=state)
    if created_by:
        # o save() do modelo sobrescreve created_by com o usuário da requisição; fora dela fica nulo
        Issue.objects.filter(pk=issue.pk).update(created_by=created_by)
        issue.refresh_from_db()
    return issue


def url(workspace):
    return reverse("workspace-dated-checklist-items", kwargs={"slug": workspace.slug})


@pytest.mark.contract
class TestDatedChecklistItems:
    @pytest.mark.django_db
    def test_returns_only_items_with_a_due_date(self, session_client, workspace, create_user):
        project = make_project(workspace, create_user, "AAA")
        issue = make_issue(project)
        dated = IssueChecklistItem.objects.create(
            issue=issue, project=project, workspace=workspace, name="Com data", due_date=date(2026, 12, 20)
        )
        IssueChecklistItem.objects.create(issue=issue, project=project, workspace=workspace, name="Sem data")

        response = session_client.get(url(workspace), {"issue_ids": str(issue.id)})
        assert response.status_code == status.HTTP_200_OK
        assert [str(item["id"]) for item in response.data] == [str(dated.id)]
        assert response.data[0]["start_date"] == response.data[0]["due_date"]
        assert str(response.data[0]["issue"]) == str(issue.id)

    @pytest.mark.django_db
    def test_empty_or_missing_issue_ids_return_empty_list(self, session_client, workspace):
        assert session_client.get(url(workspace)).data == []
        assert session_client.get(url(workspace), {"issue_ids": ""}).data == []

    @pytest.mark.django_db
    def test_invalid_ids_are_a_400(self, session_client, workspace):
        response = session_client.get(url(workspace), {"issue_ids": "not-a-uuid"})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_items_of_projects_the_user_is_not_in_stay_hidden(self, session_client, workspace, create_user):
        other_owner = User.objects.create(email="owner-dated@plane.so", username="owner_dated")
        WorkspaceMember.objects.create(workspace=workspace, member=other_owner, role=20)
        hidden_project = make_project(workspace, other_owner, "HID")
        hidden_issue = make_issue(hidden_project)
        IssueChecklistItem.objects.create(
            issue=hidden_issue, project=hidden_project, workspace=workspace, name="Secreto", due_date=date(2026, 12, 20)
        )
        response = session_client.get(url(workspace), {"issue_ids": str(hidden_issue.id)})
        assert response.status_code == status.HTTP_200_OK
        assert response.data == []

    @pytest.mark.django_db
    def test_guest_only_sees_items_of_work_items_they_created(self, workspace, create_user):
        project = make_project(workspace, create_user, "GST")
        guest = User.objects.create(email="guest-dated@plane.so", username="guest_dated")
        WorkspaceMember.objects.create(workspace=workspace, member=guest, role=5)
        ProjectMember.objects.create(project=project, member=guest, role=5, is_active=True)
        own = make_issue(project, "Meu", created_by=guest)
        others = make_issue(project, "De outro", created_by=create_user)
        for issue in (own, others):
            IssueChecklistItem.objects.create(
                issue=issue, project=project, workspace=workspace, name="x", due_date=date(2026, 12, 20)
            )
        client = APIClient()
        client.force_authenticate(user=guest)
        response = client.get(url(workspace), {"issue_ids": f"{own.id},{others.id}"})
        assert response.status_code == status.HTTP_200_OK
        assert {str(item["issue"]) for item in response.data} == {str(own.id)}
