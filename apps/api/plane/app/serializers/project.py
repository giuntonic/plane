# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Third party imports
from rest_framework import serializers

# Python imports
import re

# Module imports
from .base import BaseSerializer, DynamicBaseSerializer
from django.db.models import Max
from plane.app.serializers.workspace import WorkspaceLiteSerializer
from plane.app.serializers.user import UserLiteSerializer, UserAdminLiteSerializer
from plane.app.permissions import ROLE
from plane.utils.google_docs import doc_id_from
from plane.utils.google_drive import is_valid_drive_id
from plane.utils.client_notices import clean_client_notices
from plane.utils.meeting_booking import clean_booking
from plane.db.models import (
    FileAsset,
    Project,
    ProjectMember,
    ProjectMemberInvite,
    ProjectIdentifier,
    DeployBoard,
    ProjectPublicMember,
    IssueSequence,
    WorkspaceMember,
)
from plane.utils.content_validator import (
    validate_html_content,
)



TEAM_ONLY_PROJECT_FIELDS = ("meeting_minutes_doc_id",)


def hide_team_only_fields(data, member_role):
    """Pespo: o documento de atas é da equipe. Quem não é admin nem membro do projeto (o cliente convidado, ou
    quem só enxerga o projeto) não recebe o id dele."""
    if (member_role or 0) < ROLE.MEMBER.value:
        for field in TEAM_ONLY_PROJECT_FIELDS:
            data.pop(field, None)
    return data

class ProjectSerializer(BaseSerializer):
    workspace_detail = WorkspaceLiteSerializer(source="workspace", read_only=True)
    inbox_view = serializers.BooleanField(read_only=True, source="intake_view")

    class Meta:
        model = Project
        fields = "__all__"
        # Audit fields are set server-side by BaseModel.save().
        # Pespo: a pasta do Acervo só muda pelo endpoint do Acervo, que confere o caminho e cria no Nextcloud.
        read_only_fields = ["workspace", "deleted_at", "created_by", "updated_by", "acervo_folder"]

    def validate_name(self, name):
        project_id = self.instance.id if self.instance else None
        workspace_id = self.context["workspace_id"]

        if re.match(Project.FORBIDDEN_IDENTIFIER_CHARS_PATTERN, name):
            raise serializers.ValidationError(detail="PROJECT_NAME_CANNOT_CONTAIN_SPECIAL_CHARACTERS")

        project = Project.objects.filter(name=name, workspace_id=workspace_id)

        if project_id:
            project = project.exclude(id=project_id)

        if project.exists():
            raise serializers.ValidationError(
                detail="PROJECT_NAME_ALREADY_EXIST",
            )

        return name

    def validate_meeting_booking(self, value):
        # Pespo: "Solicitar reunião". Quem atende precisa ser da equipe do projeto.
        member_ids = []
        if self.instance:
            member_ids = ProjectMember.objects.filter(project=self.instance, is_active=True, role__gte=15).values_list(
                "member_id", flat=True
            )
        try:
            return clean_booking(value or {}, member_ids)
        except ValueError as e:
            raise serializers.ValidationError(detail=str(e)) from e

    def validate_client_notices(self, value):
        # Pespo: avisos ao cliente por e-mail
        try:
            return clean_client_notices(value or {})
        except ValueError as e:
            raise serializers.ValidationError(detail=str(e)) from e

    def validate_google_drive_folder_id(self, value):
        # Pespo: só um id de pasta do Drive (ou vazio, para tirar a pasta)
        if value and not is_valid_drive_id(value):
            raise serializers.ValidationError(detail="INVALID_GOOGLE_DRIVE_FOLDER")
        return value or ""

    def validate_meeting_minutes_doc_id(self, value):
        # Pespo: link do Google Docs (ou o id) do documento de atas; vazio tira o envio.
        if not value:
            return ""
        doc_id = doc_id_from(value)
        if not doc_id:
            raise serializers.ValidationError(detail="INVALID_MINUTES_DOC")
        return doc_id

    def validate_cover_image_asset(self, value):
        # Only this project's own cover asset (or null) can be linked
        if value is not None and (
            self.instance is None
            or value.project_id != self.instance.id
            or value.entity_type != FileAsset.EntityTypeContext.PROJECT_COVER
        ):
            raise serializers.ValidationError("Invalid asset.")
        return value

    def validate_identifier(self, identifier):
        project_id = self.instance.id if self.instance else None
        workspace_id = self.context["workspace_id"]

        if re.match(Project.FORBIDDEN_IDENTIFIER_CHARS_PATTERN, identifier):
            raise serializers.ValidationError(detail="PROJECT_IDENTIFIER_CANNOT_CONTAIN_SPECIAL_CHARACTERS")

        # Pespo: na criação o identificador é gerado pelo frontend a partir do nome (o campo não aparece
        # mais), então uma colisão vira sufixo numérico (PROJ, PROJ2, PROJ3…) em vez de erro.
        if not project_id:
            return self._unique_identifier(identifier, workspace_id)

        project = Project.objects.filter(identifier=identifier, workspace_id=workspace_id).exclude(id=project_id)

        if project.exists():
            raise serializers.ValidationError(
                detail="PROJECT_IDENTIFIER_ALREADY_EXIST",
            )

        return identifier

    @staticmethod
    def _unique_identifier(identifier, workspace_id):
        max_length = Project._meta.get_field("identifier").max_length
        base = identifier.strip().upper()[:max_length]

        def is_taken(candidate):
            return (
                Project.objects.filter(identifier=candidate, workspace_id=workspace_id).exists()
                or ProjectIdentifier.objects.filter(name=candidate, workspace_id=workspace_id).exists()
            )

        candidate = base
        suffix = 2
        while is_taken(candidate):
            candidate = f"{base[: max_length - len(str(suffix))]}{suffix}"
            suffix += 1
        return candidate

    def validate(self, data):
        # project_lead / default_assignee must be active members of the workspace
        for field in ("project_lead", "default_assignee"):
            user = data.get(field)
            # an unchanged assignment may be resent after the user left the workspace
            if user is not None and self.instance and getattr(self.instance, f"{field}_id") == user.pk:
                continue
            if user is not None and not WorkspaceMember.objects.filter(
                workspace_id=self.context["workspace_id"], member=user, is_active=True
            ).exists():
                raise serializers.ValidationError({field: "The provided user is not a member of this workspace."})

        # Validate description content for security
        if "description_html" in data and data["description_html"]:
            is_valid, error_msg, sanitized_html = validate_html_content(str(data["description_html"]))
            # Update the data with sanitized HTML if available
            if sanitized_html is not None:
                data["description_html"] = sanitized_html

            if not is_valid:
                raise serializers.ValidationError({"error": "html content is not valid"})

        return data

    def create(self, validated_data):
        workspace_id = self.context["workspace_id"]

        project = Project.objects.create(**validated_data, workspace_id=workspace_id)

        ProjectIdentifier.objects.create(name=project.identifier, project=project, workspace_id=workspace_id)

        return project


class ProjectLiteSerializer(BaseSerializer):
    class Meta:
        model = Project
        fields = [
            "id",
            "identifier",
            "name",
            "cover_image",
            "cover_image_url",
            "logo_props",
            "description",
        ]
        read_only_fields = fields


class ProjectListSerializer(DynamicBaseSerializer):
    is_favorite = serializers.BooleanField(read_only=True)
    sort_order = serializers.FloatField(read_only=True)
    member_role = serializers.IntegerField(read_only=True)
    anchor = serializers.CharField(read_only=True)
    members = serializers.SerializerMethodField()
    cover_image_url = serializers.CharField(read_only=True)
    inbox_view = serializers.BooleanField(read_only=True, source="intake_view")
    next_work_item_sequence = serializers.SerializerMethodField()

    def get_members(self, obj):
        project_members = getattr(obj, "members_list", None)
        if project_members is not None:
            # Filter members by the project ID
            return [member.member_id for member in project_members if member.is_active and not member.member.is_bot]
        return []

    def get_next_work_item_sequence(self, obj):
        """Get the next sequence ID that will be assigned to a new issue"""
        max_sequence = IssueSequence.objects.filter(project_id=obj.id).aggregate(max_seq=Max("sequence"))["max_seq"]
        return (max_sequence + 1) if max_sequence else 1

    def to_representation(self, instance):
        return hide_team_only_fields(super().to_representation(instance), getattr(instance, "member_role", None))

    class Meta:
        model = Project
        fields = "__all__"


class ProjectDetailSerializer(BaseSerializer):
    # workspace = WorkSpaceSerializer(read_only=True)
    default_assignee = UserLiteSerializer(read_only=True)
    project_lead = UserLiteSerializer(read_only=True)
    is_favorite = serializers.BooleanField(read_only=True)
    sort_order = serializers.FloatField(read_only=True)
    member_role = serializers.IntegerField(read_only=True)
    anchor = serializers.CharField(read_only=True)

    def to_representation(self, instance):
        return hide_team_only_fields(super().to_representation(instance), getattr(instance, "member_role", None))

    class Meta:
        model = Project
        fields = "__all__"


class ProjectMemberSerializer(BaseSerializer):
    workspace = WorkspaceLiteSerializer(read_only=True)
    project = ProjectLiteSerializer(read_only=True)
    member = UserLiteSerializer(read_only=True)

    class Meta:
        model = ProjectMember
        fields = "__all__"
        read_only_fields = ["deleted_at", "created_by", "updated_by"]


class ProjectMemberPreferenceSerializer(BaseSerializer):
    class Meta:
        model = ProjectMember
        fields = ["preferences", "project_id", "member_id", "workspace_id"]

    def validate_preferences(self, value):
        preferences = self.instance.preferences

        preferences.update(value)
        return preferences


class ProjectMemberAdminSerializer(BaseSerializer):
    workspace = WorkspaceLiteSerializer(read_only=True)
    project = ProjectLiteSerializer(read_only=True)
    member = UserAdminLiteSerializer(read_only=True)

    class Meta:
        model = ProjectMember
        fields = "__all__"


class ProjectMemberRoleSerializer(DynamicBaseSerializer):
    original_role = serializers.IntegerField(source="role", read_only=True)

    class Meta:
        model = ProjectMember
        fields = ("id", "role", "member", "project", "original_role", "created_at")
        read_only_fields = ["original_role", "created_at"]


class ProjectMemberInviteSerializer(BaseSerializer):
    project = ProjectLiteSerializer(read_only=True)
    workspace = WorkspaceLiteSerializer(read_only=True)

    class Meta:
        model = ProjectMemberInvite
        fields = "__all__"


class ProjectMemberInvitePublicSerializer(BaseSerializer):
    """Safe read-only serializer for the public project invite GET endpoint.

    Intentionally excludes ``email`` and ``token`` so that an unauthenticated
    caller cannot retrieve the invitee's email address or the acceptance token
    (GHSA-2r58-hgv7-635q).
    """

    project = ProjectLiteSerializer(read_only=True)
    workspace = WorkspaceLiteSerializer(read_only=True)

    class Meta:
        model = ProjectMemberInvite
        fields = [
            "id",
            "project",
            "workspace",
            "role",
            "message",
            "accepted",
            "responded_at",
        ]
        read_only_fields = fields


class ProjectIdentifierSerializer(BaseSerializer):
    class Meta:
        model = ProjectIdentifier
        fields = "__all__"


class ProjectMemberLiteSerializer(BaseSerializer):
    member = UserLiteSerializer(read_only=True)
    is_subscribed = serializers.BooleanField(read_only=True)

    class Meta:
        model = ProjectMember
        fields = ["member", "id", "is_subscribed"]
        read_only_fields = fields


class DeployBoardSerializer(BaseSerializer):
    project_details = ProjectLiteSerializer(read_only=True, source="project")
    workspace_detail = WorkspaceLiteSerializer(read_only=True, source="workspace")

    class Meta:
        model = DeployBoard
        fields = "__all__"
        # The published entity is fixed when the board is created from the URL project.
        read_only_fields = ["workspace", "project", "anchor", "entity_identifier", "entity_name"]

    def validate_intake(self, intake):
        # A board can only publish an intake from its own project.
        if intake and intake.project_id != getattr(self.instance, "project_id", None):
            raise serializers.ValidationError("Intake is not valid please pass a valid intake")
        return intake


class ProjectPublicMemberSerializer(BaseSerializer):
    class Meta:
        model = ProjectPublicMember
        fields = "__all__"
        read_only_fields = ["workspace", "project", "member"]
