# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Pespo 1.10: módulo só existe dentro de um ciclo."""

from datetime import date, datetime, timezone as dt_timezone

import pytest
from rest_framework import status

from plane.db.models import Cycle, Module, Project, ProjectMember
from plane.utils.cycle_transfer_modules import apply_module_transfers


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Projeto", identifier="PRJ", workspace=workspace, created_by=create_user, cycle_view=True, module_view=True
    )
    ProjectMember.objects.create(project=project, member=create_user, role=20, is_active=True)
    return project


def make_cycle(project, workspace, user, name="Ciclo", start=(2026, 12, 1), end=(2026, 12, 31), **extra):
    return Cycle.objects.create(
        name=name,
        project=project,
        workspace=workspace,
        owned_by=user,
        start_date=datetime(*start, 12, 0, tzinfo=dt_timezone.utc),
        end_date=datetime(*end, 12, 0, tzinfo=dt_timezone.utc),
        **extra,
    )


@pytest.fixture
def cycle(project, workspace, create_user):
    return make_cycle(project, workspace, create_user)


def modules_url(workspace, project, module_id=None):
    base = f"/api/workspaces/{workspace.slug}/projects/{project.id}/modules/"
    return f"{base}{module_id}/" if module_id else base


@pytest.mark.contract
class TestModuleBelongsToCycle:
    @pytest.mark.django_db
    def test_create_without_cycle_is_rejected(self, session_client, workspace, project):
        response = session_client.post(modules_url(workspace, project), {"name": "Sem ciclo"}, format="json")
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "cycle_id" in response.data
        assert not Module.objects.filter(name="Sem ciclo").exists()

    @pytest.mark.django_db
    def test_create_with_cycle_inherits_cycle_dates(self, session_client, workspace, project, cycle):
        response = session_client.post(
            modules_url(workspace, project), {"name": "Site novo", "cycle_id": str(cycle.id)}, format="json"
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert str(response.data["cycle_id"]) == str(cycle.id)
        module = Module.objects.get(name="Site novo")
        assert module.cycle_id == cycle.id
        assert module.start_date == date(2026, 12, 1)
        assert module.target_date == date(2026, 12, 31)

    @pytest.mark.django_db
    def test_dates_outside_the_cycle_are_rejected(self, session_client, workspace, project, cycle):
        response = session_client.post(
            modules_url(workspace, project),
            {"name": "Fora", "cycle_id": str(cycle.id), "start_date": "2026-11-20", "target_date": "2026-12-10"},
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        response = session_client.post(
            modules_url(workspace, project),
            {"name": "Dentro", "cycle_id": str(cycle.id), "start_date": "2026-12-05", "target_date": "2026-12-10"},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data

    @pytest.mark.django_db
    def test_cycle_from_another_project_is_rejected(self, session_client, workspace, project, create_user):
        other = Project.objects.create(name="Outro", identifier="OUT", workspace=workspace, created_by=create_user)
        ProjectMember.objects.create(project=other, member=create_user, role=20, is_active=True)
        foreign_cycle = make_cycle(other, workspace, create_user)
        response = session_client.post(
            modules_url(workspace, project), {"name": "X", "cycle_id": str(foreign_cycle.id)}, format="json"
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "cycle_id" in response.data

    @pytest.mark.django_db
    def test_legacy_module_asks_for_cycle_on_first_edit(self, session_client, workspace, project, cycle):
        legacy = Module.objects.create(name="Antigo", project=project, workspace=workspace)
        response = session_client.patch(modules_url(workspace, project, legacy.id), {"name": "Novo nome"}, format="json")
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "cycle_id" in response.data
        # reordenar não é edição do módulo
        response = session_client.patch(modules_url(workspace, project, legacy.id), {"sort_order": 1}, format="json")
        assert response.status_code == status.HTTP_200_OK, response.data
        # com o ciclo, a edição passa
        response = session_client.patch(
            modules_url(workspace, project, legacy.id),
            {"name": "Novo nome", "cycle_id": str(cycle.id)},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK, response.data
        legacy.refresh_from_db()
        assert legacy.cycle_id == cycle.id and legacy.name == "Novo nome"

    @pytest.mark.django_db
    def test_deleting_a_cycle_detaches_its_modules(self, session_client, workspace, project, cycle):
        module = Module.objects.create(name="M", project=project, workspace=workspace, cycle=cycle)
        url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/cycles/{cycle.id}/"
        response = session_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        module.refresh_from_db()
        assert module.cycle_id is None

    @pytest.mark.django_db
    def test_module_kept_in_an_archived_cycle_stays_editable(self, session_client, workspace, project, cycle):
        module = Module.objects.create(name="Histórico", project=project, workspace=workspace, cycle=cycle)
        Cycle.objects.filter(pk=cycle.pk).update(archived_at=datetime(2027, 1, 5, tzinfo=dt_timezone.utc))
        response = session_client.patch(modules_url(workspace, project, module.id), {"status": "completed"}, format="json")
        assert response.status_code == status.HTTP_200_OK, response.data
        # mas um ciclo arquivado não recebe módulo novo
        response = session_client.post(
            modules_url(workspace, project), {"name": "Novo", "cycle_id": str(cycle.id)}, format="json"
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_cycle_dates_changed_later_only_block_date_edits(self, session_client, workspace, project, cycle):
        module = Module.objects.create(
            name="Antes",
            project=project,
            workspace=workspace,
            cycle=cycle,
            start_date=date(2026, 12, 1),
            target_date=date(2026, 12, 31),
        )
        # o ciclo encolheu depois que o módulo nasceu
        Cycle.objects.filter(pk=cycle.pk).update(end_date=datetime(2026, 12, 15, 12, 0, tzinfo=dt_timezone.utc))
        response = session_client.patch(modules_url(workspace, project, module.id), {"name": "Depois"}, format="json")
        assert response.status_code == status.HTTP_200_OK, response.data
        response = session_client.patch(
            modules_url(workspace, project, module.id), {"target_date": "2026-12-20"}, format="json"
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        response = session_client.patch(
            modules_url(workspace, project, module.id), {"target_date": "2026-12-15"}, format="json"
        )
        assert response.status_code == status.HTTP_200_OK, response.data

    @pytest.mark.django_db
    def test_module_cannot_leave_its_cycle(self, session_client, workspace, project, cycle):
        module = Module.objects.create(name="Preso", project=project, workspace=workspace, cycle=cycle)
        response = session_client.patch(modules_url(workspace, project, module.id), {"cycle_id": None}, format="json")
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        module.refresh_from_db()
        assert module.cycle_id == cycle.id


@pytest.mark.contract
class TestProjectFeaturesDependency:
    def url(self, workspace, project):
        return f"/api/workspaces/{workspace.slug}/projects/{project.id}/"

    @pytest.mark.django_db
    def test_turning_cycles_off_turns_modules_off(self, session_client, workspace, project):
        response = session_client.patch(self.url(workspace, project), {"cycle_view": False}, format="json")
        assert response.status_code == status.HTTP_200_OK, response.data
        project.refresh_from_db()
        assert project.cycle_view is False and project.module_view is False

    @pytest.mark.django_db
    def test_modules_cannot_be_on_without_cycles(self, session_client, workspace, project):
        Project.objects.filter(pk=project.pk).update(cycle_view=False, module_view=False)
        response = session_client.patch(self.url(workspace, project), {"module_view": True}, format="json")
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        project.refresh_from_db()
        assert project.module_view is False


@pytest.mark.contract
class TestEndOfCycleModules:
    @pytest.mark.django_db
    def test_each_open_module_gets_its_own_decision(self, workspace, project, cycle, create_user):
        next_cycle = make_cycle(project, workspace, create_user, name="Janeiro", start=(2027, 1, 1), end=(2027, 1, 31))
        moved = Module.objects.create(
            name="Mover", project=project, workspace=workspace, cycle=cycle, start_date=date(2026, 12, 1), target_date=date(2026, 12, 31)
        )
        kept = Module.objects.create(name="Manter", project=project, workspace=workspace, cycle=cycle)
        done = Module.objects.create(name="Concluir", project=project, workspace=workspace, cycle=cycle)

        result = apply_module_transfers(
            slug=workspace.slug,
            project_id=project.id,
            cycle_id=cycle.id,
            new_cycle_id=next_cycle.id,
            decisions=[
                {"module_id": str(moved.id), "action": "move"},
                {"module_id": str(kept.id), "action": "keep"},
                {"module_id": str(done.id), "action": "complete"},
            ],
        )
        assert all(item["applied"] for item in result)
        moved.refresh_from_db(), kept.refresh_from_db(), done.refresh_from_db()
        assert moved.cycle_id == next_cycle.id
        assert (moved.start_date, moved.target_date) == (date(2027, 1, 1), date(2027, 1, 31))
        assert kept.cycle_id == cycle.id and kept.status == "planned"
        assert done.cycle_id == cycle.id and done.status == "completed"

    @pytest.mark.django_db
    def test_modules_of_other_cycles_are_ignored(self, workspace, project, cycle, create_user):
        other_cycle = make_cycle(project, workspace, create_user, name="Outro")
        next_cycle = make_cycle(project, workspace, create_user, name="Janeiro", start=(2027, 1, 1), end=(2027, 1, 31))
        stranger = Module.objects.create(name="Alheio", project=project, workspace=workspace, cycle=other_cycle)
        result = apply_module_transfers(
            slug=workspace.slug,
            project_id=project.id,
            cycle_id=cycle.id,
            new_cycle_id=next_cycle.id,
            decisions=[{"module_id": str(stranger.id), "action": "move"}],
        )
        assert result[0]["applied"] is False
        stranger.refresh_from_db()
        assert stranger.cycle_id == other_cycle.id
