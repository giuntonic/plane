# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Pespo 1.10: o que acontece com os módulos quando um ciclo termina.

from plane.app.serializers.module import cycle_date_bounds
from plane.db.models import Cycle, Module

ACTION_MOVE = "move"
ACTION_KEEP = "keep"
ACTION_COMPLETE = "complete"
VALID_ACTIONS = {ACTION_MOVE, ACTION_KEEP, ACTION_COMPLETE}


def apply_module_transfers(*, slug, project_id, cycle_id, new_cycle_id, decisions):
    """
    Aplica a decisão da pessoa para cada módulo aberto do ciclo que está terminando.

    decisions: [{"module_id": "...", "action": "move" | "keep" | "complete"}]

    - move: o módulo passa para o próximo ciclo. Se as datas dele ficarem fora do novo ciclo, passam a ser
      as do novo ciclo (a regra é "datas do módulo dentro das do ciclo").
    - keep: continua no ciclo antigo, como histórico.
    - complete: continua no ciclo antigo e vira "concluído".

    Só mexe em módulos do próprio ciclo (e do mesmo projeto). Devolve o que foi feito, módulo a módulo.
    """
    new_cycle = Cycle.objects.filter(
        pk=new_cycle_id, project_id=project_id, workspace__slug=slug, archived_at__isnull=True
    ).first()
    allowed = {
        str(module.id): module
        for module in Module.objects.filter(
            cycle_id=cycle_id, project_id=project_id, workspace__slug=slug, archived_at__isnull=True
        )
    }

    results = []
    for decision in decisions:
        module = allowed.get(str(decision.get("module_id")))
        action = decision.get("action")
        if module is None or action not in VALID_ACTIONS:
            results.append({"module_id": decision.get("module_id"), "applied": False})
            continue

        if action == ACTION_MOVE:
            if new_cycle is None:
                results.append({"module_id": str(module.id), "applied": False})
                continue
            module.cycle = new_cycle
            new_start, new_end = cycle_date_bounds(new_cycle)
            if new_start and (module.start_date is None or module.start_date < new_start):
                module.start_date = new_start
            if new_end and (module.target_date is None or module.target_date > new_end):
                module.target_date = new_end
            if module.start_date and module.target_date and module.start_date > module.target_date:
                module.start_date = new_start
                module.target_date = new_end
            module.save()
        elif action == ACTION_COMPLETE:
            module.status = "completed"
            module.save(update_fields=["status", "updated_at"])
        # keep: nada a fazer
        results.append({"module_id": str(module.id), "action": action, "applied": True})
    return results
