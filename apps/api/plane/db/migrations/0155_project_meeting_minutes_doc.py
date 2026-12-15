from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("db", "0154_reset_project_deploy_board_identity"),
    ]

    operations = [
        migrations.AddField(
            model_name="project",
            name="meeting_minutes_doc_id",
            field=models.CharField(blank=True, db_default="", default="", max_length=255),
        ),
    ]
