# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.urls import path

from plane.app.views.issue.acervo import (
    IssueAcervoEndpoint,
    IssueAcervoFolderEndpoint,
    IssueAcervoLinkDetailEndpoint,
    IssueAcervoLinkEndpoint,
)
from plane.app.views.issue.calendar_event import IssueMeetingRequestEndpoint, IssueMeetingSlotsEndpoint
from plane.app.views.issue.meeting_recording import (
    IssueMeetingRecordingEndpoint,
    MeetingRecordingAudioEndpoint,
    MeetingRecordingChunkEndpoint,
    MeetingRecordingDetailEndpoint,
    MeetingRecordingFinishEndpoint,
    MeetingRecordingPublishEndpoint,
    MeetingRecordingRetryEndpoint,
    MeetingRecordingSubtasksEndpoint,
)
from plane.app.views import (
    BulkCreateIssueLabelsEndpoint,
    BulkDeleteIssuesEndpoint,
    SubIssuesEndpoint,
    IssueLinkViewSet,
    IssueGoogleDriveFileEndpoint,
    IssueCalendarEventEndpoint,
    IssueCalendarEventLinkEndpoint,
    IssueCalendarEventInstantEndpoint,
    IssueCalendarEventDetailEndpoint,
    IssueGoogleDriveFileDetailEndpoint,
    IssueGoogleDriveImportEndpoint,
    IssueChecklistItemEndpoint,
    IssueChecklistItemDetailEndpoint,
    IssueChecklistEndpoint,
    IssueChecklistDetailEndpoint,
    IssueChecklistItemConvertEndpoint,
    WorkspaceDatedChecklistItemsEndpoint,
    IssueCopyStructureEndpoint,
    IssueConvertToChecklistEndpoint,
    ProjectCardExtrasEndpoint,
    IssueCoverEndpoint,
    IssueRecurrenceEndpoint,
    MediaReviewCommentEndpoint,
    MediaReviewCommentDetailEndpoint,
    MediaRenditionEndpoint,
    MediaRenditionFileEndpoint,
    MediaRenditionRetryEndpoint,
    IssueTimeEntryEndpoint,
    IssueTimeEntryDetailEndpoint,
    IssueTimeEntryStartEndpoint,
    WorkspaceRunningTimeEntryEndpoint,
    IssueAttachmentEndpoint,
    CommentReactionViewSet,
    IssueActivityEndpoint,
    IssueArchiveViewSet,
    IssueCommentViewSet,
    IssueListEndpoint,
    IssueReactionViewSet,
    IssueRelationViewSet,
    IssueSubscriberViewSet,
    ProjectUserDisplayPropertyEndpoint,
    IssueViewSet,
    LabelViewSet,
    BulkArchiveIssuesEndpoint,
    DeletedIssuesListViewSet,
    IssuePaginatedViewSet,
    IssueDetailEndpoint,
    IssueAttachmentV2Endpoint,
    IssueBulkUpdateDateEndpoint,
    IssueVersionEndpoint,
    WorkItemDescriptionVersionEndpoint,
    IssueMetaEndpoint,
    IssueDetailIdentifierEndpoint,
)

urlpatterns = [
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/list/",
        IssueListEndpoint.as_view(),
        name="project-issue",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/",
        IssueViewSet.as_view({"get": "list", "post": "create"}),
        name="project-issue",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues-detail/",
        IssueDetailEndpoint.as_view(),
        name="project-issue-detail",
    ),
    # updated v1 paginated issues
    # updated v2 paginated issues
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/v2/issues/",
        IssuePaginatedViewSet.as_view({"get": "list"}),
        name="project-issues-paginated",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:pk>/",
        IssueViewSet.as_view(
            {
                "get": "retrieve",
                "put": "update",
                "patch": "partial_update",
                "delete": "destroy",
            }
        ),
        name="project-issue",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issue-labels/",
        LabelViewSet.as_view({"get": "list", "post": "create"}),
        name="project-issue-labels",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issue-labels/<uuid:pk>/",
        LabelViewSet.as_view(
            {
                "get": "retrieve",
                "put": "update",
                "patch": "partial_update",
                "delete": "destroy",
            }
        ),
        name="project-issue-labels",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/bulk-create-labels/",
        BulkCreateIssueLabelsEndpoint.as_view(),
        name="project-bulk-labels",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/bulk-delete-issues/",
        BulkDeleteIssuesEndpoint.as_view(),
        name="project-issues-bulk",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/bulk-archive-issues/",
        BulkArchiveIssuesEndpoint.as_view(),
        name="bulk-archive-issues",
    ),
    ##
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/sub-issues/",
        SubIssuesEndpoint.as_view(),
        name="sub-issues",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/issue-links/",
        IssueLinkViewSet.as_view({"get": "list", "post": "create"}),
        name="project-issue-links",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/issue-links/<uuid:pk>/",
        IssueLinkViewSet.as_view(
            {
                "get": "retrieve",
                "put": "update",
                "patch": "partial_update",
                "delete": "destroy",
            }
        ),
        name="project-issue-links",
    ),
    # Pespo: Google Calendar meetings linked to a work item
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/calendar-events/",
        IssueCalendarEventEndpoint.as_view(),
        name="project-issue-calendar-events",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/calendar-events/link/",
        IssueCalendarEventLinkEndpoint.as_view(),
        name="project-issue-calendar-events-link",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/calendar-events/instant/",
        IssueCalendarEventInstantEndpoint.as_view(),
        name="project-issue-calendar-events-instant",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/calendar-events/<uuid:pk>/",
        IssueCalendarEventDetailEndpoint.as_view(),
        name="project-issue-calendar-event-detail",
    ),
    # Pespo: Google Drive files linked to / copied into a work item
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/google-drive-files/",
        IssueGoogleDriveFileEndpoint.as_view(),
        name="project-issue-google-drive-files",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/google-drive-files/import/",
        IssueGoogleDriveImportEndpoint.as_view(),
        name="project-issue-google-drive-import",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/google-drive-files/<uuid:pk>/",
        IssueGoogleDriveFileDetailEndpoint.as_view(),
        name="project-issue-google-drive-file-detail",
    ),
    # Pespo: Acervo da peça no Nextcloud (links de envio e de entrega, pastas)
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/acervo/",
        IssueAcervoEndpoint.as_view(),
        name="project-issue-acervo",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/acervo/folder/",
        IssueAcervoFolderEndpoint.as_view(),
        name="project-issue-acervo-folder",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/acervo/links/",
        IssueAcervoLinkEndpoint.as_view(),
        name="project-issue-acervo-links",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/acervo/links/<uuid:pk>/",
        IssueAcervoLinkDetailEndpoint.as_view(),
        name="project-issue-acervo-link-detail",
    ),
    # Pespo: subtarefas leves (checklist em árvore) de um item de trabalho
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/checklist-items/",
        IssueChecklistItemEndpoint.as_view(),
        name="project-issue-checklist-items",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/checklist-items/<uuid:pk>/",
        IssueChecklistItemDetailEndpoint.as_view(),
        name="project-issue-checklist-item-detail",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/checklist-items/<uuid:pk>/convert/",
        IssueChecklistItemConvertEndpoint.as_view(),
        name="project-issue-checklist-item-convert",
    ),
    # Pespo 1.10: itens de checklist com data (gantt e calendário)
    path(
        "workspaces/<str:slug>/checklist-items/dated/",
        WorkspaceDatedChecklistItemsEndpoint.as_view(),
        name="workspace-dated-checklist-items",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/checklists/",
        IssueChecklistEndpoint.as_view(),
        name="project-issue-checklists",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/checklists/<uuid:pk>/",
        IssueChecklistDetailEndpoint.as_view(),
        name="project-issue-checklist-detail",
    ),
    # Pespo: revisão de peça (comentários no tempo do vídeo ou no ponto da imagem, com desenho)
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/media-review/comments/",
        MediaReviewCommentEndpoint.as_view(),
        name="project-issue-media-review-comments",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/media-review/comments/<uuid:pk>/",
        MediaReviewCommentDetailEndpoint.as_view(),
        name="project-issue-media-review-comment-detail",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/media-review/renditions/",
        MediaRenditionEndpoint.as_view(),
        name="project-issue-media-renditions",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/media-review/renditions/"
        "<uuid:asset_id>/retry/",
        MediaRenditionRetryEndpoint.as_view(),
        name="project-issue-media-rendition-retry",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/media-review/renditions/"
        "<uuid:asset_id>/<str:kind>/",
        MediaRenditionFileEndpoint.as_view(),
        name="project-issue-media-rendition-file",
    ),
    # Pespo: tempo gasto por peça (cronômetro e lançamentos) e o cronômetro de quem está logado
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/time-entries/",
        IssueTimeEntryEndpoint.as_view(),
        name="project-issue-time-entries",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/time-entries/start/",
        IssueTimeEntryStartEndpoint.as_view(),
        name="project-issue-time-entry-start",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/time-entries/<uuid:pk>/",
        IssueTimeEntryDetailEndpoint.as_view(),
        name="project-issue-time-entry-detail",
    ),
    path(
        "workspaces/<str:slug>/time-entries/running/",
        WorkspaceRunningTimeEntryEndpoint.as_view(),
        name="workspace-running-time-entry",
    ),
    # Pespo: extras dos cards (progresso das subtarefas, capa) e a capa do item
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/card-extras/",
        ProjectCardExtrasEndpoint.as_view(),
        name="project-card-extras",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/cover/",
        IssueCoverEndpoint.as_view(),
        name="project-issue-cover",
    ),
    # Pespo: item recorrente (regra de repetição)
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/recurrence/",
        IssueRecurrenceEndpoint.as_view(),
        name="project-issue-recurrence",
    ),
    # Pespo: cópia do item com subtarefas, links e sub-itens
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/copy-structure/",
        IssueCopyStructureEndpoint.as_view(),
        name="project-issue-copy-structure",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/convert-to-checklist/",
        IssueConvertToChecklistEndpoint.as_view(),
        name="project-issue-convert-to-checklist",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/issue-attachments/",
        IssueAttachmentEndpoint.as_view(),
        name="project-issue-attachments",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/issue-attachments/<uuid:pk>/",
        IssueAttachmentEndpoint.as_view(),
        name="project-issue-attachments",
    ),
    # V2 Attachments
    path(
        "assets/v2/workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/attachments/",
        IssueAttachmentV2Endpoint.as_view(),
        name="project-issue-attachments",
    ),
    path(
        "assets/v2/workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/attachments/<uuid:pk>/",
        IssueAttachmentV2Endpoint.as_view(),
        name="project-issue-attachments",
    ),
    ## End Issues
    ## Issue Activity
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/history/",
        IssueActivityEndpoint.as_view(),
        name="project-issue-history",
    ),
    ## Issue Activity
    ## IssueComments
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/comments/",
        IssueCommentViewSet.as_view({"get": "list", "post": "create"}),
        name="project-issue-comment",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/comments/<uuid:pk>/",
        IssueCommentViewSet.as_view(
            {
                "get": "retrieve",
                "put": "update",
                "patch": "partial_update",
                "delete": "destroy",
            }
        ),
        name="project-issue-comment",
    ),
    ## End IssueComments
    # Issue Subscribers
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/issue-subscribers/",
        IssueSubscriberViewSet.as_view({"get": "list", "post": "create"}),
        name="project-issue-subscribers",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/issue-subscribers/<uuid:subscriber_id>/",
        IssueSubscriberViewSet.as_view({"delete": "destroy"}),
        name="project-issue-subscribers",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/subscribe/",
        IssueSubscriberViewSet.as_view({"get": "subscription_status", "post": "subscribe", "delete": "unsubscribe"}),
        name="project-issue-subscribers",
    ),
    ## End Issue Subscribers
    # Issue Reactions
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/reactions/",
        IssueReactionViewSet.as_view({"get": "list", "post": "create"}),
        name="project-issue-reactions",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/reactions/<str:reaction_code>/",
        IssueReactionViewSet.as_view({"delete": "destroy"}),
        name="project-issue-reactions",
    ),
    ## End Issue Reactions
    # Comment Reactions
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/comments/<uuid:comment_id>/reactions/",
        CommentReactionViewSet.as_view({"get": "list", "post": "create"}),
        name="project-issue-comment-reactions",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/comments/<uuid:comment_id>/reactions/<str:reaction_code>/",
        CommentReactionViewSet.as_view({"delete": "destroy"}),
        name="project-issue-comment-reactions",
    ),
    ## End Comment Reactions
    ## ProjectUserProperty
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/user-properties/",
        ProjectUserDisplayPropertyEndpoint.as_view(),
        name="project-issue-display-properties",
    ),
    ## ProjectUserProperty End
    ## Issue Archives
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/archived-issues/",
        IssueArchiveViewSet.as_view({"get": "list"}),
        name="project-issue-archive",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:pk>/archive/",
        IssueArchiveViewSet.as_view({"get": "retrieve", "post": "archive", "delete": "unarchive"}),
        name="project-issue-archive-unarchive",
    ),
    ## End Issue Archives
    ## Issue Relation
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/issue-relation/",
        IssueRelationViewSet.as_view({"get": "list", "post": "create"}),
        name="issue-relation",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/remove-relation/",
        IssueRelationViewSet.as_view({"post": "remove_relation"}),
        name="issue-relation",
    ),
    ## End Issue Relation
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/deleted-issues/",
        DeletedIssuesListViewSet.as_view(),
        name="deleted-issues",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issue-dates/",
        IssueBulkUpdateDateEndpoint.as_view(),
        name="project-issue-dates",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/versions/",
        IssueVersionEndpoint.as_view(),
        name="issue-versions",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/versions/<uuid:pk>/",
        IssueVersionEndpoint.as_view(),
        name="issue-versions",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/work-items/<uuid:work_item_id>/description-versions/",
        WorkItemDescriptionVersionEndpoint.as_view(),
        name="work-item-versions",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/work-items/<uuid:work_item_id>/description-versions/<uuid:pk>/",
        WorkItemDescriptionVersionEndpoint.as_view(),
        name="work-item-versions",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meta/",
        IssueMetaEndpoint.as_view(),
        name="issue-meta",
    ),
    path(
        "workspaces/<str:slug>/work-items/<str:project_identifier>-<str:issue_identifier>/",
        IssueDetailIdentifierEndpoint.as_view(),
        name="issue-detail-identifier",
    ),
    # Pespo: reuniões gravadas pelo Hub (gravação, transcrição e ata)
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/",
        IssueMeetingRecordingEndpoint.as_view(),
        name="issue-meeting-recordings",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/<uuid:pk>/",
        MeetingRecordingDetailEndpoint.as_view(),
        name="issue-meeting-recording-detail",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/<uuid:pk>/chunks/",
        MeetingRecordingChunkEndpoint.as_view(),
        name="issue-meeting-recording-chunks",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/<uuid:pk>/finish/",
        MeetingRecordingFinishEndpoint.as_view(),
        name="issue-meeting-recording-finish",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/<uuid:pk>/publish/",
        MeetingRecordingPublishEndpoint.as_view(),
        name="issue-meeting-recording-publish",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/<uuid:pk>/subtasks/",
        MeetingRecordingSubtasksEndpoint.as_view(),
        name="issue-meeting-recording-subtasks",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/<uuid:pk>/retry/",
        MeetingRecordingRetryEndpoint.as_view(),
        name="issue-meeting-recording-retry",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-recordings/<uuid:pk>/audio/<str:track>/",
        MeetingRecordingAudioEndpoint.as_view(),
        name="issue-meeting-recording-audio",
    ),
    # Pespo: "Solicitar reunião" (horários livres de quem atende e o pedido)
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-slots/",
        IssueMeetingSlotsEndpoint.as_view(),
        name="issue-meeting-slots",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/meeting-requests/",
        IssueMeetingRequestEndpoint.as_view(),
        name="issue-meeting-requests",
    ),
]
