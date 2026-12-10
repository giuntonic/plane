# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Pespo: o worker só conhece as tarefas dos módulos que importa ao subir (``CELERY_IMPORTS`` e o que eles
importam). As do Acervo ficaram de fora desde a 1.8 e o beat recebia "unregistered task" a cada 10 min. O teste
sobe um processo novo, como o worker, porque no processo do pytest as views já importaram quase tudo."""

# Python imports
import json
import os
import subprocess
import sys
from pathlib import Path

# Third party imports
import pytest

WORKER_SCRIPT = """
import json
import django
from plane.celery import app
django.setup()
app.loader.import_default_modules()
print(json.dumps(sorted(app.tasks.keys())))
"""

# Chamadas com .delay() fora do beat que precisam estar registradas no worker.
DELAYED_TASKS = {"plane.bgtasks.acervo_task.create_project_folder"}


def _worker_registered_tasks():
    import plane

    env = {**os.environ, "DJANGO_SETTINGS_MODULE": os.environ.get("DJANGO_SETTINGS_MODULE", "plane.settings.test")}
    result = subprocess.run(
        [sys.executable, "-c", WORKER_SCRIPT],
        capture_output=True,
        text=True,
        env=env,
        cwd=Path(plane.__file__).resolve().parent.parent,
        timeout=180,
        check=True,
    )
    return set(json.loads(result.stdout.strip().splitlines()[-1]))


@pytest.mark.unit
def test_worker_registers_scheduled_and_delayed_tasks():
    from plane.celery import app

    registered = _worker_registered_tasks()
    scheduled = {entry["task"] for entry in app.conf.beat_schedule.values()}

    assert scheduled - registered == set()
    assert DELAYED_TASKS - registered == set()
