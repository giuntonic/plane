# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Pespo: o primeiro login do cliente liberado no Hub. Com o cadastro desligado, ele entra por código no e-mail ou
pelo Google e cai nos projetos dele; quem só sabe o e-mail e tenta se cadastrar com senha não entra."""

import json
import uuid
from unittest.mock import patch

import pytest
from django.core.cache import cache
from django.test import Client
from django.urls import reverse
from django.utils import timezone

from plane.authentication.provider.oauth.google import GoogleOAuthProvider
from plane.db.models import (
    APIToken,
    PespoClient,
    PespoClientLogin,
    Project,
    ProjectMember,
    User,
    WorkspaceMember,
    WorkspaceMemberInvite,
)
from plane.license.models import Instance
from plane.settings.redis import redis_instance
from plane.utils.pespo_clients import grant_access

EMAIL = "novo@acme.com"
PASSWORD = "a-Much-Stronger-Pass-2024!"


@pytest.fixture(autouse=True)
def _reset_auth_throttle_cache():
    cache.delete_pattern("throttle_authentication_*")
    yield
    cache.delete_pattern("throttle_authentication_*")


@pytest.fixture(autouse=True)
def _signup_disabled(db, monkeypatch):
    # Como no Hub: cadastro desligado, só entra quem foi convidado
    monkeypatch.setenv("ENABLE_SIGNUP", "0")
    Instance.objects.create(
        instance_name="Pespo Hub",
        instance_id=str(uuid.uuid4()),
        current_version="1.0.0",
        domain="http://localhost:8000",
        last_checked_at=timezone.now(),
        is_setup_done=True,
    )


@pytest.fixture
def project(workspace, create_user):
    project = Project.objects.create(name="Acme", identifier="ACME", workspace=workspace, created_by=create_user)
    client = PespoClient.objects.create(workspace=workspace, name="Acme")
    client.projects.add(project)
    return project


@pytest.fixture
def grant(project, create_user):
    client = PespoClient.objects.get(projects=project)

    def _grant():
        return grant_access(client, [EMAIL], create_user)[0]["status"]

    return _grant


def _browser():
    return Client(HTTP_USER_AGENT="Mozilla/5.0")


def _code(email):
    ri = redis_instance()
    ri.delete(f"magic_{email}", f"magic_{email}:issued")
    with patch("plane.bgtasks.magic_link_code_task.magic_link.delay"):
        response = _browser().post(reverse("magic-generate"), {"email": email}, content_type="application/json")
    assert response.status_code == 200
    return json.loads(ri.get(f"magic_{email}"))["token"]


def _is_client_of(project, email=EMAIL):
    return (
        WorkspaceMember.objects.filter(
            workspace=project.workspace, member__email=email, role=5, is_active=True
        ).exists()
        and ProjectMember.objects.filter(project=project, member__email=email, role=5, is_active=True).exists()
    )


@pytest.mark.contract
@pytest.mark.django_db
class TestPespoClientFirstLogin:
    def test_code_sign_up_joins_the_client_projects(self, project, grant):
        assert grant() == "invited"

        response = _browser().post(reverse("magic-sign-up"), {"email": EMAIL, "code": _code(EMAIL)})

        assert response.status_code == 302 and "error_code" not in response.url
        assert User.objects.get(email=EMAIL).is_email_verified is True
        assert _is_client_of(project)
        assert not WorkspaceMemberInvite.objects.filter(email=EMAIL).exists()

    def test_google_sign_up_joins_the_client_projects(self, project, grant, monkeypatch):
        monkeypatch.setenv("IS_GOOGLE_ENABLED", "1")
        monkeypatch.setenv("GOOGLE_CLIENT_ID", "id")
        monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "secret")
        assert grant() == "invited"

        browser = _browser()
        profile = {
            "id": "google-1",
            "email": EMAIL,
            "verified_email": True,
            "email_verified": True,
            "given_name": "Nova",
        }
        with (
            patch.object(GoogleOAuthProvider, "get_user_token", return_value={"access_token": "a"}),
            patch.object(GoogleOAuthProvider, "get_user_response", return_value=profile),
        ):
            browser.get(reverse("google-initiate"))
            response = browser.get(reverse("google-callback"), {"code": "c", "state": browser.session["state"]})

        assert response.status_code == 302 and "error_code" not in response.url
        assert User.objects.get(email=EMAIL).is_email_verified is True
        assert _is_client_of(project)

    def test_password_sign_up_with_the_client_email_is_refused(self, project, grant):
        assert grant() == "invited"

        response = _browser().post(reverse("sign-up"), {"email": EMAIL, "password": PASSWORD})

        assert "SIGNUP_DISABLED" in response.url
        assert not User.objects.filter(email=EMAIL).exists()
        assert WorkspaceMemberInvite.objects.filter(email=EMAIL).exists()

    def test_unproven_account_gets_in_only_after_the_owner_signs_in(self, project, grant):
        # Conta criada com senha por quem talvez não seja o dono do e-mail
        user = User.objects.create(email=EMAIL, username="novo_acme")
        user.set_password(PASSWORD)
        user.save()
        APIToken.objects.create(user=user, label="de quem se cadastrou")
        squatter = _browser()

        assert grant() == "invited"
        response = squatter.post(reverse("sign-in"), {"email": EMAIL, "password": PASSWORD})
        assert "error_code" not in response.url
        assert not WorkspaceMember.objects.filter(member=user).exists()
        assert not ProjectMember.objects.filter(member=user).exists()

        response = _browser().post(reverse("magic-sign-in"), {"email": EMAIL, "code": _code(EMAIL)})

        assert "error_code" not in response.url
        assert _is_client_of(project)
        # O que existia antes da prova do e-mail deixa de valer
        user.refresh_from_db()
        assert not user.check_password(PASSWORD)
        assert not APIToken.objects.filter(user=user, is_active=True).exists()
        assert squatter.get("/api/users/me/").status_code == 401

    def test_verified_account_joins_at_once(self, project, grant):
        User.objects.create(email=EMAIL, username="novo_acme", is_email_verified=True)

        assert grant() == "active"
        assert _is_client_of(project)

    def test_someone_already_in_the_workspace_joins_at_once(self, project, grant):
        # Da equipe, com senha e e-mail nunca provado: já está no espaço de trabalho, não volta a ser convidada
        user = User.objects.create(email=EMAIL, username="novo_acme")
        WorkspaceMember.objects.create(workspace=project.workspace, member=user, role=5)

        assert grant() == "active"
        assert _is_client_of(project)
        assert PespoClientLogin.objects.filter(email=EMAIL).count() == 1
