# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Third Party imports
import pytz
from rest_framework import serializers

# Module imports
from .base import BaseSerializer, DynamicBaseSerializer
from .project import ProjectLiteSerializer

# Django imports
from django.core.validators import URLValidator
from django.core.exceptions import ValidationError

from plane.utils.content_validator import validate_html_content
from plane.db.models import (
    Cycle,
    User,
    Module,
    ModuleMember,
    ModuleIssue,
    ModuleLink,
    ModuleUserProperties,
)


# Pespo: campos cuja edição exige que o módulo (antigo) já esteja dentro de um ciclo.
MODULE_FIELDS_THAT_REQUIRE_CYCLE = {
    "name",
    "description",
    "description_text",
    "description_html",
    "start_date",
    "target_date",
    "status",
    "lead",
    "member_ids",
}


def cycle_date_bounds(cycle):
    """Primeiro e último dia do ciclo (data local do ciclo), ou None onde o ciclo não tem data."""
    tz = pytz.timezone(cycle.timezone or "UTC")
    start = cycle.start_date.astimezone(tz).date() if cycle.start_date else None
    end = cycle.end_date.astimezone(tz).date() if cycle.end_date else None
    return start, end


class ModuleWriteSerializer(BaseSerializer):
    lead_id = serializers.PrimaryKeyRelatedField(
        source="lead", queryset=User.objects.all(), required=False, allow_null=True
    )
    # Pespo: ciclo ao qual o módulo pertence.
    cycle_id = serializers.PrimaryKeyRelatedField(
        source="cycle", queryset=Cycle.objects.all(), required=False, allow_null=True
    )
    member_ids = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(queryset=User.objects.all()),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Module
        fields = "__all__"
        read_only_fields = [
            "workspace",
            "project",
            "created_by",
            "updated_by",
            "created_at",
            "updated_at",
            "archived_at",
            "deleted_at",
            "cycle",
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["member_ids"] = [str(member.id) for member in instance.members.all()]
        return data

    def validate(self, data):
        instance = self.instance
        project = self.context.get("project") or (instance.project if instance else None)

        start_date = data.get("start_date", instance.start_date if instance else None)
        target_date = data.get("target_date", instance.target_date if instance else None)
        if start_date is not None and target_date is not None and start_date > target_date:
            raise serializers.ValidationError("Start date cannot exceed target date")

        # description_html is a JSONField: sanitize HTML strings, leave other JSON values as they are.
        # Pespo: fica antes da regra do ciclo, que pode sair mais cedo.
        if isinstance(data.get("description_html"), str) and data["description_html"]:
            is_valid, _, sanitized_html = validate_html_content(data["description_html"])
            if not is_valid:
                raise serializers.ValidationError({"error": "html content is not valid"})
            data["description_html"] = sanitized_html

        # Pespo: o módulo só existe dentro de um ciclo.
        cycle = data["cycle"] if "cycle" in data else (instance.cycle if instance else None)
        cycle_changed = instance is None or ("cycle" in data and (cycle.id if cycle else None) != instance.cycle_id)
        if instance is None and cycle is None:
            raise serializers.ValidationError({"cycle_id": "A module must belong to a cycle"})
        if instance is not None and cycle is None and instance.cycle_id is not None:
            raise serializers.ValidationError({"cycle_id": "A module cannot leave its cycle"})
        if instance is not None and cycle is None and MODULE_FIELDS_THAT_REQUIRE_CYCLE & set(data.keys()):
            # módulo antigo, sem ciclo: o ciclo é pedido na primeira edição
            raise serializers.ValidationError({"cycle_id": "Choose the cycle this module belongs to"})
        if cycle is not None:
            # Projeto e arquivamento só contam ao escolher o ciclo: o módulo mantido num ciclo que terminou (e
            # depois foi arquivado) continua editável.
            if cycle_changed:
                if project is not None and cycle.project_id != project.id:
                    raise serializers.ValidationError({"cycle_id": "The cycle must belong to the same project"})
                if cycle.archived_at is not None:
                    raise serializers.ValidationError({"cycle_id": "Archived cycles cannot receive modules"})

            cycle_start, cycle_end = cycle_date_bounds(cycle)
            if instance is None:
                # padrão: herda o período do ciclo
                if "start_date" not in data and cycle_start:
                    data["start_date"] = start_date = cycle_start
                if "target_date" not in data and cycle_end:
                    data["target_date"] = target_date = cycle_end
            # As datas só são conferidas quando elas ou o ciclo mudam: se o período do ciclo mudou depois, mudar o
            # nome ou o status do módulo não pode travar.
            if not (cycle_changed or "start_date" in data or "target_date" in data):
                return data
            if (start_date and cycle_start and start_date < cycle_start) or (
                target_date and cycle_end and target_date > cycle_end
            ):
                raise serializers.ValidationError(
                    {"start_date": "Module dates must be within the cycle dates", "cycle_id": "Module dates must be within the cycle dates"}
                )
            if (target_date and cycle_start and target_date < cycle_start) or (
                start_date and cycle_end and start_date > cycle_end
            ):
                raise serializers.ValidationError({"cycle_id": "Module dates must be within the cycle dates"})
        return data

    def create(self, validated_data):
        members = validated_data.pop("member_ids", None)
        project = self.context["project"]

        module_name = validated_data.get("name")
        if module_name:
            # Lookup for the module name in the module table for that project
            if Module.objects.filter(name=module_name, project=project).exists():
                raise serializers.ValidationError({"error": "Module with this name already exists"})

        module = Module.objects.create(**validated_data, project=project)
        if members is not None:
            ModuleMember.objects.bulk_create(
                [
                    ModuleMember(
                        module=module,
                        member=member,
                        project=project,
                        workspace=project.workspace,
                        created_by=module.created_by,
                        updated_by=module.updated_by,
                    )
                    for member in members
                ],
                batch_size=10,
                ignore_conflicts=True,
            )

        return module

    def update(self, instance, validated_data):
        members = validated_data.pop("member_ids", None)
        module_name = validated_data.get("name")
        if module_name:
            # Lookup for the module name in the module table for that project
            if Module.objects.filter(name=module_name, project=instance.project).exclude(id=instance.id).exists():
                raise serializers.ValidationError({"error": "Module with this name already exists"})

        if members is not None:
            ModuleMember.objects.filter(module=instance).delete()
            ModuleMember.objects.bulk_create(
                [
                    ModuleMember(
                        module=instance,
                        member=member,
                        project=instance.project,
                        workspace=instance.project.workspace,
                        created_by=instance.created_by,
                        updated_by=instance.updated_by,
                    )
                    for member in members
                ],
                batch_size=10,
                ignore_conflicts=True,
            )

        return super().update(instance, validated_data)


class ModuleFlatSerializer(BaseSerializer):
    class Meta:
        model = Module
        fields = "__all__"
        read_only_fields = [
            "workspace",
            "project",
            "created_by",
            "updated_by",
            "created_at",
            "updated_at",
        ]


class ModuleIssueSerializer(BaseSerializer):
    module_detail = ModuleFlatSerializer(read_only=True, source="module")
    issue_detail = ProjectLiteSerializer(read_only=True, source="issue")
    sub_issues_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = ModuleIssue
        fields = "__all__"
        read_only_fields = [
            "workspace",
            "project",
            "created_by",
            "updated_by",
            "created_at",
            "updated_at",
            "module",
        ]


class ModuleLinkSerializer(BaseSerializer):
    class Meta:
        model = ModuleLink
        fields = "__all__"
        read_only_fields = [
            "workspace",
            "project",
            "created_by",
            "updated_by",
            "created_at",
            "updated_at",
            "module",
        ]

    def to_internal_value(self, data):
        # Modify the URL before validation by appending http:// if missing
        url = data.get("url", "")
        if url and not url.startswith(("http://", "https://")):
            data["url"] = "http://" + url

        return super().to_internal_value(data)

    def validate_url(self, value):
        # Use Django's built-in URLValidator for validation
        url_validator = URLValidator()
        try:
            url_validator(value)
        except ValidationError:
            raise serializers.ValidationError({"error": "Invalid URL format."})

        return value

    def create(self, validated_data):
        validated_data["url"] = self.validate_url(validated_data.get("url"))
        if ModuleLink.objects.filter(url=validated_data.get("url"), module_id=validated_data.get("module_id")).exists():
            raise serializers.ValidationError({"error": "URL already exists."})
        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data["url"] = self.validate_url(validated_data.get("url"))
        if (
            ModuleLink.objects.filter(url=validated_data.get("url"), module_id=instance.module_id)
            .exclude(pk=instance.id)
            .exists()
        ):
            raise serializers.ValidationError({"error": "URL already exists for this Issue"})

        return super().update(instance, validated_data)


class ModuleSerializer(DynamicBaseSerializer):
    member_ids = serializers.ListField(child=serializers.UUIDField(), required=False, allow_null=True)
    is_favorite = serializers.BooleanField(read_only=True)
    total_issues = serializers.IntegerField(read_only=True)
    cancelled_issues = serializers.IntegerField(read_only=True)
    completed_issues = serializers.IntegerField(read_only=True)
    started_issues = serializers.IntegerField(read_only=True)
    unstarted_issues = serializers.IntegerField(read_only=True)
    backlog_issues = serializers.IntegerField(read_only=True)
    total_estimate_points = serializers.FloatField(read_only=True)
    completed_estimate_points = serializers.FloatField(read_only=True)

    class Meta:
        model = Module
        fields = [
            # Required fields
            "id",
            "workspace_id",
            "project_id",
            # Model fields
            "name",
            "description",
            "description_text",
            "description_html",
            "start_date",
            "target_date",
            "status",
            "lead_id",
            "cycle_id",
            "member_ids",
            "view_props",
            "sort_order",
            "external_source",
            "external_id",
            "logo_props",
            # computed fields
            "total_estimate_points",
            "completed_estimate_points",
            "is_favorite",
            "total_issues",
            "cancelled_issues",
            "completed_issues",
            "started_issues",
            "unstarted_issues",
            "backlog_issues",
            "created_at",
            "updated_at",
            "archived_at",
        ]
        read_only_fields = fields


class ModuleDetailSerializer(ModuleSerializer):
    link_module = ModuleLinkSerializer(read_only=True, many=True)
    sub_issues = serializers.IntegerField(read_only=True)
    backlog_estimate_points = serializers.FloatField(read_only=True)
    unstarted_estimate_points = serializers.FloatField(read_only=True)
    started_estimate_points = serializers.FloatField(read_only=True)
    cancelled_estimate_points = serializers.FloatField(read_only=True)

    class Meta(ModuleSerializer.Meta):
        fields = ModuleSerializer.Meta.fields + [
            "link_module",
            "sub_issues",
            "backlog_estimate_points",
            "unstarted_estimate_points",
            "started_estimate_points",
            "cancelled_estimate_points",
        ]


class ModuleUserPropertiesSerializer(BaseSerializer):
    class Meta:
        model = ModuleUserProperties
        fields = "__all__"
        read_only_fields = ["workspace", "project", "module", "user"]
