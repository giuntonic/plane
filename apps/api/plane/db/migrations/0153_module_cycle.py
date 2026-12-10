# Pespo 1.10: módulo passa a morar dentro de um ciclo (campo opcional no banco; a API exige o ciclo
# ao criar módulo novo e na primeira edição de um módulo antigo).

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("db", "0152_acervo"),
    ]

    operations = [
        migrations.AddField(
            model_name="module",
            name="cycle",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="modules",
                to="db.cycle",
            ),
        ),
    ]
