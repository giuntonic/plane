# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Imported pytest fixtures are requested by parameter name, which F811 misreads as redefinition.
# ruff: noqa: F811

"""Contract tests (Pespo): what the Hub adds to a work item follows the same guest rule as the rest of it.

With ``guest_view_all_features=False`` a guest only reaches the work items they created: checklists, recurrence,
meetings, Drive files, media review, custom field values and time. The project-wide endpoints (card extras and
the pieces panel) only bring the guest's own items.

Admins, members, unrestricted guests and the guest's own items are unaffected.
"""

from datetime import date
from unittest import mock

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework import status

from plane.db.models import (
    FileAsset,
    GoogleCalendarConnection,
    Issue,
    IssueChecklist,
    IssueChecklistItem,
    IssueGoogleDriveFile,
    IssueLabel,
    IssueRecurrence,
    IssueTimeEntry,
    Label,
    MediaRendition,
    MediaReviewComment,
    State,
)
from plane.tests.contract.app.test_guest_issue_subresource_scope_app import (  # noqa: F401
    foreign_issue,
    guest,
    guest_client,
    own_issue,
    project,
)
from plane.utils import meeting_booking as booking

HIDDEN = "You are not allowed to view this issue"
CONTRACT_PATH = "plane.app.views.project.pieces.get_project_contract"

# (rota, método, corpo, resposta de quem pode ver o item)
ROUTES = [
    ("project-issue-checklist-items", "get", None, 200),
    ("project-issue-checklists", "get", None, 200),
    ("project-issue-recurrence", "get", None, 200),
    ("project-issue-calendar-events", "get", None, 200),
    ("project-issue-google-drive-files", "get", None, 200),
    # passa da conferência do convidado e para no arquivo inválido
    ("project-issue-google-drive-import", "post", {"file_id": "../x"}, 400),
    ("project-issue-media-review-comments", "get", None, 200),
    ("project-issue-media-review-comments", "post", {"text": "x"}, 400),
    ("project-issue-media-renditions", "get", None, 200),
    ("issue-custom-field-values", "get", None, 200),
    ("project-issue-time-entries", "get", None, 200),
    # agendamento ligado e ninguém com a agenda conectada
    ("issue-meeting-slots", "get", None, 409),
    ("issue-meeting-requests", "post", {"start": "2026-11-09T10:00:00-03:00"}, 409),
]


def _url(name, issue, **kwargs):
    return reverse(
        name, kwargs={"slug": issue.workspace.slug, "project_id": issue.project_id, "issue_id": issue.id, **kwargs}
    )


def _call(client, method, url, body):
    return getattr(client, method)(url, body, format="json") if body is not None else getattr(client, method)(url)


def _is_hidden(response):
    return response.status_code == status.HTTP_403_FORBIDDEN and str(response.data.get("detail")) == HIDDEN


def _show_all(project):
    project.guest_view_all_features = True
    project.save(update_fields=["guest_view_all_features"])


def _fill(issue, user):
    """O que o Hub guarda junto do item, para a resposta não vir vazia por falta de dados."""
    scope = {"issue": issue, "project": issue.project, "workspace": issue.workspace}
    checklist = IssueChecklist.objects.create(name="Aprovação", **scope)
    IssueChecklistItem.objects.create(name="Linha", checklist=checklist, **scope)
    IssueRecurrence.objects.create(
        frequency="weekly", anchor_date=date(2026, 11, 2), next_date=date(2026, 11, 9), **scope
    )
    IssueGoogleDriveFile.objects.create(drive_file_id="f", name="Roteiro", web_view_link="https://x", **scope)
    now = timezone.now()
    IssueTimeEntry.objects.create(user=user, started_at=now, ended_at=now, duration_seconds=1800, **scope)


@pytest.fixture
def open_project(project, create_user):
    """Tempo visível ao cliente e agendamento ligado: sem isso essas rotas respondem 403 por outro motivo."""
    project.time_tracking_client_visible = True
    project.meeting_booking = booking.clean_booking(
        {"enabled": True, "host_ids": [str(create_user.id)]}, [create_user.id]
    )
    project.save()
    assert not GoogleCalendarConnection.objects.filter(user=create_user).exists()
    return project


@pytest.fixture
def filled(open_project, own_issue, foreign_issue, create_user):
    for issue in (own_issue, foreign_issue):
        _fill(issue, create_user)


@pytest.mark.contract
@pytest.mark.django_db
class TestGuestIssueExtras:
    @pytest.mark.parametrize(("name", "method", "body", "allowed"), ROUTES)
    def test_restricted_guest_only_reaches_own_issue(
        self, guest_client, filled, own_issue, foreign_issue, name, method, body, allowed
    ):
        blocked = _call(guest_client, method, _url(name, foreign_issue), body)
        assert _is_hidden(blocked), (blocked.status_code, blocked.data)
        assert _call(guest_client, method, _url(name, own_issue), body).status_code == allowed

    @pytest.mark.parametrize(("name", "method", "body", "allowed"), ROUTES)
    def test_others_unaffected(
        self, guest_client, session_client, filled, project, foreign_issue, name, method, body, allowed
    ):
        assert _call(session_client, method, _url(name, foreign_issue), body).status_code == allowed
        _show_all(project)
        assert _call(guest_client, method, _url(name, foreign_issue), body).status_code == allowed

    def test_media_review_files_and_own_comment(self, guest, guest_client, workspace, project, foreign_issue):
        """Nem os arquivos convertidos, nem um comentário que a pessoa deixou quando ainda via o item."""
        asset = FileAsset.objects.get(issue=foreign_issue)
        MediaRendition.objects.create(asset=asset, status=MediaRendition.Status.READY, poster_key="media-review/p.jpg")
        review = MediaReviewComment(
            issue=foreign_issue, project=project, workspace=workspace, asset=asset, x=1, y=1, text="Antes"
        )
        review.save(created_by_id=guest.id)
        poster = _url("project-issue-media-rendition-file", foreign_issue, asset_id=asset.id, kind="poster")
        detail = _url("project-issue-media-review-comment-detail", foreign_issue, pk=review.id)

        with mock.patch("plane.app.views.issue.media_review.S3Storage") as storage:
            storage.return_value.generate_presigned_url.return_value = "https://storage.example/p.jpg"
            assert _is_hidden(guest_client.get(poster))
            assert _is_hidden(guest_client.patch(detail, {"text": "Depois"}, format="json"))
            assert _is_hidden(guest_client.delete(detail))
            review.refresh_from_db()
            assert review.text == "Antes"

            _show_all(project)
            assert guest_client.get(poster).status_code == status.HTTP_302_FOUND
            assert guest_client.patch(detail, {"text": "Depois"}, format="json").status_code == status.HTTP_200_OK

    def test_own_archived_issue_stays_readable(self, guest_client, open_project, own_issue, create_user):
        _fill(own_issue, create_user)
        Issue.objects.filter(pk=own_issue.pk).update(archived_at=timezone.now())
        for name in ("project-issue-checklist-items", "project-issue-media-review-comments"):
            assert guest_client.get(_url(name, own_issue)).status_code == status.HTTP_200_OK

    def test_card_extras_only_bring_own_issues(
        self, guest_client, session_client, filled, workspace, project, own_issue, foreign_issue
    ):
        for issue in (own_issue, foreign_issue):
            FileAsset.objects.filter(issue=issue).update(attributes={"name": "c.png", "pespo_cover": True})
        url = reverse("project-card-extras", kwargs={"slug": workspace.slug, "project_id": project.id})
        both = {str(own_issue.id), str(foreign_issue.id)}

        restricted = guest_client.get(url)
        assert restricted.status_code == status.HTTP_200_OK
        assert set(restricted.data) == {str(own_issue.id)}
        own = restricted.data[str(own_issue.id)]
        assert own["checklist"] == {"done": 0, "total": 1} and own["recurring"] is True and own["time"] == 1800

        assert set(session_client.get(url).data) == both
        _show_all(project)
        assert set(guest_client.get(url).data) == both

    def test_pieces_panel_only_names_own_pieces(
        self, guest_client, session_client, workspace, project, own_issue, foreign_issue
    ):
        """O saldo do contrato continua contando todas as peças; a lista de peças, só as da pessoa."""
        scope = {"project": project, "workspace": workspace}
        done = State.objects.create(name="Entregue", group="completed", **scope)
        label = Label.objects.create(name="Post", **scope)
        for issue in (own_issue, foreign_issue):
            IssueLabel.objects.create(issue=issue, label=label, **scope)
            Issue.objects.filter(pk=issue.pk).update(state=done, completed_at=timezone.now())
        contract = {
            "client_name": "Cliente Teste",
            "contract": {
                "type": "FEE",
                "start_date": date(2026, 1, 1),
                "end_date": date(2027, 12, 31),
                "urgent_limit": 2,
                "categories": [{"category": "Post", "contracted": 4}],
            },
            "expiring": None,
        }
        url = reverse("project-pieces-panel", kwargs={"slug": workspace.slug, "project_id": project.id})

        def panel(client):
            with mock.patch(CONTRACT_PATH, return_value=contract):
                response = client.get(url)
            assert response.status_code == status.HTTP_200_OK
            names = {row["name"] for row in response.data["delivered_this_month"]}
            return names, response.data["total_pieces"], response.data["availability"]["categories"][0]["used"]

        both = {own_issue.name, foreign_issue.name}
        assert panel(guest_client) == ({own_issue.name}, 1, 2)
        assert panel(session_client) == (both, 2, 2)
        _show_all(project)
        assert panel(guest_client) == (both, 2, 2)
