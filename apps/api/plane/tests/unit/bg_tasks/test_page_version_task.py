# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""
``track_page_version`` swallows every exception, so a renamed ``Page`` field
(``description`` -> ``description_json``) silently stopped the version history
from being recorded. These tests run the task for real and look at the rows.
"""

import json
import uuid
from datetime import timedelta

import pytest
from django.utils import timezone

from plane.bgtasks.page_version_task import PAGE_VERSION_TASK_TIMEOUT, track_page_version
from plane.db.models import Page, PageVersion, User

OLD_HTML = "<p>before</p>"
NEW_HTML = "<p>after</p>"
NEW_JSON = {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "after"}]}]}
NEW_BINARY = b"\x01\x02after"


@pytest.fixture
def page(workspace, create_user):
    return Page.objects.create(
        workspace=workspace,
        owned_by=create_user,
        name="Page",
        description_html=NEW_HTML,
        description_json=NEW_JSON,
        description_binary=NEW_BINARY,
    )


def _run(page, user, old_html=OLD_HTML):
    track_page_version(
        page_id=str(page.id),
        existing_instance=json.dumps({"description_html": old_html}),
        user_id=str(user.id),
    )


def _make_version(page, user, age_seconds=0, html=OLD_HTML):
    return PageVersion.objects.create(
        workspace_id=page.workspace_id,
        page=page,
        owned_by=user,
        description_html=html,
        last_saved_at=timezone.now() - timedelta(seconds=age_seconds),
    )


@pytest.mark.unit
@pytest.mark.django_db
class TestTrackPageVersion:
    def test_changed_page_creates_a_version_with_its_content(self, page, create_user):
        _run(page, create_user)

        version = PageVersion.objects.get(page=page)
        assert version.description_html == NEW_HTML
        assert version.description_json == NEW_JSON
        assert bytes(version.description_binary) == NEW_BINARY
        assert version.description_stripped == "after"
        assert version.owned_by_id == create_user.id
        assert version.workspace_id == page.workspace_id

    def test_unchanged_page_creates_no_version(self, page, create_user):
        _run(page, create_user, old_html=NEW_HTML)

        assert not PageVersion.objects.filter(page=page).exists()

    def test_same_author_within_the_window_updates_the_version(self, page, create_user):
        version = _make_version(page, create_user, age_seconds=PAGE_VERSION_TASK_TIMEOUT - 60)

        _run(page, create_user)

        assert PageVersion.objects.filter(page=page).count() == 1
        version.refresh_from_db()
        assert version.description_html == NEW_HTML
        assert version.description_json == NEW_JSON
        assert bytes(version.description_binary) == NEW_BINARY

    def test_same_author_after_the_window_creates_a_new_version(self, page, create_user):
        version = _make_version(page, create_user, age_seconds=PAGE_VERSION_TASK_TIMEOUT + 60)

        _run(page, create_user)

        assert PageVersion.objects.filter(page=page).count() == 2
        version.refresh_from_db()
        assert version.description_html == OLD_HTML

    def test_another_author_creates_a_new_version(self, page, create_user):
        version = _make_version(page, create_user)
        other = User.objects.create(email="other@plane.so", username=f"other_{uuid.uuid4().hex[:8]}")

        _run(page, other)

        assert PageVersion.objects.filter(page=page).count() == 2
        assert PageVersion.objects.filter(page=page, owned_by=other, description_html=NEW_HTML).exists()
        version.refresh_from_db()
        assert version.description_html == OLD_HTML

    def test_keeps_the_twenty_most_recent_versions(self, page, create_user):
        versions = [
            _make_version(page, create_user, age_seconds=PAGE_VERSION_TASK_TIMEOUT * (21 - index))
            for index in range(20)
        ]

        _run(page, create_user)

        remaining = set(PageVersion.objects.filter(page=page).values_list("id", flat=True))
        assert len(remaining) == 20
        assert versions[0].id not in remaining
        assert {version.id for version in versions[1:]} <= remaining
