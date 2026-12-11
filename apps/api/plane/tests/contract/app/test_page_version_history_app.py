# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Saving a page through the API ends up in its version history."""

from unittest.mock import patch

import pytest
from rest_framework import status

from plane.bgtasks.page_version_task import track_page_version
from plane.db.models import Page, Project, ProjectMember, ProjectPage

DESCRIPTION_JSON = {
    "type": "doc",
    "content": [{"type": "paragraph", "content": [{"type": "text", "text": "new text"}]}],
}


@pytest.mark.contract
@pytest.mark.django_db
def test_saved_page_is_listed_in_the_version_history(session_client, workspace, create_user):
    project = Project.objects.create(name="Project", identifier="PRJ", workspace=workspace)
    ProjectMember.objects.create(workspace=workspace, project=project, member=create_user, role=20)
    page = Page.objects.create(workspace=workspace, owned_by=create_user, name="Page")
    ProjectPage.objects.create(workspace=workspace, project=project, page=page)
    base = f"/api/workspaces/{workspace.slug}/projects/{project.id}/pages/{page.id}/"

    # Run the version task in place of the worker.
    with (
        patch("plane.app.views.page.base.page_transaction.delay"),
        patch("plane.app.views.page.base.track_page_version.delay", side_effect=track_page_version),
    ):
        response = session_client.patch(
            f"{base}description/",
            {"description_html": "<p>new text</p>", "description_json": DESCRIPTION_JSON},
            format="json",
        )
    assert response.status_code == status.HTTP_200_OK

    versions = session_client.get(f"{base}versions/")
    assert versions.status_code == status.HTTP_200_OK
    assert len(versions.data) == 1

    version = session_client.get(f"{base}versions/{versions.data[0]['id']}/")
    assert version.status_code == status.HTTP_200_OK
    assert version.data["description_html"] == "<p>new text</p>"
    assert version.data["description_json"] == DESCRIPTION_JSON
    assert str(version.data["owned_by"]) == str(create_user.id)
