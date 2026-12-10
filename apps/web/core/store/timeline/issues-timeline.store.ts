/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { action, autorun, makeObservable, observable } from "mobx";
import type { RootStore } from "@/store/root.store";
import type { IBaseTimelineStore } from "@/store/timeline/base-timeline.store";
import { BaseTimeLineStore } from "@/store/timeline/base-timeline.store";

export interface IIssuesTimeLineStore extends IBaseTimelineStore {
  isDependencyEnabled: boolean;
  extraBlockData: Record<string, any>;
  setExtraBlockData: (data: Record<string, any>) => void;
}

export class IssuesTimeLineStore extends BaseTimeLineStore implements IIssuesTimeLineStore {
  // Pespo: linhas que não são itens de trabalho (marcadores de checklist com data), por id "cl:<id>".
  extraBlockData: Record<string, any> = {};

  constructor(_rootStore: RootStore) {
    super(_rootStore);

    makeObservable(this, {
      extraBlockData: observable.ref,
      setExtraBlockData: action.bound,
    });

    autorun(() => {
      const getIssueById = this.rootStore.issue.issues.getIssueById;
      const extra = this.extraBlockData;
      this.updateBlocks((id: string) => extra[id] ?? getIssueById(id));
    });
  }

  setExtraBlockData(data: Record<string, any>) {
    this.extraBlockData = data;
  }
}
