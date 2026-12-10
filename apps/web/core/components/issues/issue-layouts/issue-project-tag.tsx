/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import { Logo } from "@plane/propel/emoji-icon-picker";
import { EIssuesStoreType } from "@plane/types";
import { Tooltip } from "@plane/propel/tooltip";
import { cn } from "@plane/utils";
// hooks
import { useProject } from "@/hooks/store/use-project";
import { useIssueStoreType } from "@/hooks/use-issue-layout-store";
import { usePlatformOS } from "@/hooks/use-platform-os";

type Props = {
  projectId: string | null | undefined;
  /** só o ícone, com o nome ao passar o mouse */
  iconOnly?: boolean;
  className?: string;
};

// Pespo: nas visualizações do espaço os itens são de vários projetos; isto diz de qual é cada um
export const IssueProjectTag = observer(function IssueProjectTag(props: Props) {
  const { projectId, iconOnly = false, className } = props;
  // store hooks
  const storeType = useIssueStoreType();
  const { getProjectById } = useProject();
  const { isMobile } = usePlatformOS();
  // derived values
  const project = storeType === EIssuesStoreType.GLOBAL ? getProjectById(projectId) : undefined;

  if (!project) return null;

  return (
    <Tooltip tooltipContent={project.name} isMobile={isMobile} renderByDefault={false}>
      <span className={cn("flex min-w-0 flex-shrink-0 items-center gap-1 text-11 text-tertiary", className)}>
        <span className="grid size-4 flex-shrink-0 place-items-center">
          <Logo logo={project.logo_props} size={12} />
        </span>
        <span className={cn("truncate", { "sr-only": iconOnly })}>{project.name}</span>
      </span>
    </Tooltip>
  );
});
