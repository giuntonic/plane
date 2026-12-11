# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Third Party imports
from rest_framework.exceptions import PermissionDenied

# Module imports
from .base import issue_hidden_from_guest


class GuestIssueScopeMixin:
    """Pespo: para as views com ``issue_id`` na rota. Convidado de projeto sem "ver tudo"
    (``guest_view_all_features``) só alcança os itens que criou; nos outros, 403 em qualquer método,
    a mesma regra do detalhe do item (``issue_hidden_from_guest``). Vem antes da view base na herança."""

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if issue_hidden_from_guest(request, kwargs["slug"], kwargs["project_id"], kwargs["issue_id"]):
            raise PermissionDenied("You are not allowed to view this issue")
