# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Cycles of the same project may overlap in time (Pespo customization)."""

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework import status

from plane.db.models import Cycle, Project, ProjectMember


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(name="P", identifier="OVL", workspace=workspace, created_by=create_user)
    ProjectMember.objects.create(project=project, member=create_user, role=20, is_active=True)
    return project


@pytest.mark.contract
class TestOverlappingCycles:
    def test_date_check_accepts_overlapping_dates(self, session_client, workspace, project, create_user):
        now = timezone.now()
        Cycle.objects.create(
            name="A",
            project=project,
            workspace=workspace,
            owned_by=create_user,
            start_date=now - timedelta(days=2),
            end_date=now + timedelta(days=5),
        )
        url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/cycles/date-check/"
        response = session_client.post(
            url,
            {
                "start_date": (now - timedelta(days=1)).date().isoformat(),
                "end_date": (now + timedelta(days=3)).date().isoformat(),
            },
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data["status"] is True
