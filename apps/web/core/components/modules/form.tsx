/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect } from "react";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
// plane imports
import { ETabIndices } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { Button } from "@plane/propel/button";
import type { IModule, TModuleCycleTemplatePrefill } from "@plane/types";
// ui
import { Input, TextArea } from "@plane/ui";
import { getDate, renderFormattedPayloadDate, getTabIndex } from "@plane/utils";
// components
import { CycleDropdown } from "@/components/dropdowns/cycle";
import { DateRangeDropdown } from "@/components/dropdowns/date-range";
import { MemberDropdown } from "@/components/dropdowns/member/dropdown";
import { ProjectDropdown } from "@/components/dropdowns/project/dropdown";
import { ModuleStatusSelect } from "@/components/modules";
// hooks
import { useCycle } from "@/hooks/store/use-cycle";
import { useUser } from "@/hooks/store/user/user-user";

type Props = {
  handleFormSubmit: (values: Partial<IModule>, dirtyFields: any) => Promise<void>;
  handleClose: () => void;
  status: boolean;
  projectId: string;
  setActiveProject: React.Dispatch<React.SetStateAction<string | null>>;
  data?: IModule;
  defaultCycleId?: string;
  isMobile?: boolean;
  /** Pespo: seletor de modelo ao lado do projeto (só na criação). */
  templateSlot?: ReactNode;
  /** Pespo: campos do modelo escolhido; `duration_days` sugere o fim a partir do início já escolhido. */
  templatePrefill?: Partial<TModuleCycleTemplatePrefill> | null;
};

const plusDays = (value: string | null | undefined, days: number) => {
  const date = getDate(value);
  if (!date) return null;
  date.setDate(date.getDate() + days);
  return renderFormattedPayloadDate(date) ?? null;
};

const defaultValues: Partial<IModule> = {
  name: "",
  description: "",
  status: "backlog",
  lead_id: null,
  cycle_id: null,
  member_ids: [],
};

export function ModuleForm(props: Props) {
  const {
    handleFormSubmit,
    handleClose,
    status,
    projectId,
    setActiveProject,
    data,
    defaultCycleId,
    isMobile = false,
    templateSlot,
    templatePrefill,
  } = props;
  // store hooks
  const { projectsWithCreatePermissions } = useUser();
  // Pespo: o módulo pertence a um ciclo
  const { workspaceSlug } = useParams();
  const { getCycleById, fetchAllCycles } = useCycle();
  // form info
  const {
    formState: { errors, isSubmitting, dirtyFields },
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
  } = useForm<IModule>({
    defaultValues: {
      project_id: projectId,
      name: data?.name || "",
      description: data?.description || "",
      status: data?.status || "backlog",
      lead_id: data?.lead_id || null,
      cycle_id: data?.cycle_id || defaultCycleId || null,
      member_ids: data?.member_ids || [],
    },
  });
  const selectedCycleId = watch("cycle_id");
  const selectedCycle = selectedCycleId ? getCycleById(selectedCycleId) : null;
  // datas do módulo ficam dentro do período do ciclo
  const cycleMinDate = getDate(selectedCycle?.start_date);
  const cycleMaxDate = getDate(selectedCycle?.end_date);

  useEffect(() => {
    if (workspaceSlug && projectId) void fetchAllCycles(workspaceSlug.toString(), projectId);
  }, [workspaceSlug, projectId, fetchAllCycles]);

  const { getIndex } = getTabIndex(ETabIndices.PROJECT_MODULE, isMobile);

  const { t } = useTranslation();

  const handleCreateUpdateModule = async (formData: Partial<IModule>) => {
    await handleFormSubmit(formData, dirtyFields);

    reset({
      ...defaultValues,
    });
  };

  useEffect(() => {
    reset({
      ...defaultValues,
      cycle_id: defaultCycleId ?? null,
      ...data,
    });
  }, [data, defaultCycleId, reset]);

  useEffect(() => {
    if (!templatePrefill) return;
    reset((current) => ({
      ...current,
      name: templatePrefill.name || current.name,
      description: templatePrefill.description ?? current.description,
      ...(current.start_date && templatePrefill.duration_days != null
        ? { target_date: plusDays(current.start_date, templatePrefill.duration_days) }
        : {}),
    }));
  }, [templatePrefill, reset]);

  return (
    <form onSubmit={handleSubmit(handleCreateUpdateModule)}>
      <div className="space-y-5 p-5">
        <div className="flex items-center gap-x-3">
          {!status && (
            <Controller
              control={control}
              name="project_id"
              render={({ field: { value, onChange } }) => (
                <div className="h-7">
                  <ProjectDropdown
                    value={value}
                    onChange={(val) => {
                      if (!Array.isArray(val)) {
                        onChange(val);
                        setActiveProject(val);
                        // o ciclo é do projeto: trocar de projeto limpa a escolha
                        setValue("cycle_id", null);
                      }
                    }}
                    multiple={false}
                    buttonVariant="border-with-text"
                    renderCondition={(id) => !!projectsWithCreatePermissions?.[id]}
                    tabIndex={getIndex("cover_image")}
                  />
                </div>
              )}
            />
          )}
          {!status && templateSlot}
          <h3 className="text-18 font-medium text-secondary">
            {status ? t("common.update") : t("common.create")} {t("common.module").toLowerCase()}
          </h3>
        </div>
        <div className="space-y-3">
          <div className="space-y-1">
            <Controller
              control={control}
              name="name"
              rules={{
                required: t("title_is_required"),
                maxLength: {
                  value: 255,
                  message: t("title_should_be_less_than_255_characters"),
                },
              }}
              render={({ field: { value, onChange } }) => (
                <Input
                  id="name"
                  name="name"
                  type="text"
                  value={value}
                  onChange={onChange}
                  hasError={Boolean(errors?.name)}
                  placeholder={t("title")}
                  className="w-full text-14"
                  tabIndex={getIndex("name")}
                  // oxlint-disable-next-line jsx_a11y/no-autofocus -- o nome é o primeiro campo do modal
                  autoFocus
                />
              )}
            />
            <span className="text-11 text-danger-primary">{errors?.name?.message}</span>
          </div>
          <div>
            <Controller
              name="description"
              control={control}
              render={({ field: { value, onChange } }) => (
                <TextArea
                  id="description"
                  name="description"
                  value={value}
                  onChange={onChange}
                  placeholder={t("description")}
                  className="min-h-24 w-full resize-none text-14"
                  hasError={Boolean(errors?.description)}
                  tabIndex={getIndex("description")}
                />
              )}
            />
          </div>
          <div className="space-y-1">
            <Controller
              control={control}
              name="cycle_id"
              rules={{ required: t("ui.module_cycle_required") }}
              render={({ field: { value, onChange } }) => (
                <div className="h-7">
                  <CycleDropdown
                    value={value ?? null}
                    onChange={(cycleId) => {
                      onChange(cycleId);
                      // ao escolher o ciclo, o módulo herda o período dele (dá para ajustar dentro dele)
                      const cycle = cycleId ? getCycleById(cycleId) : null;
                      const start = getDate(cycle?.start_date);
                      const end = getDate(cycle?.end_date);
                      if (start) setValue("start_date", renderFormattedPayloadDate(start) ?? null);
                      if (end) setValue("target_date", renderFormattedPayloadDate(end) ?? null);
                    }}
                    projectId={projectId}
                    canRemoveCycle={false}
                    buttonVariant="border-with-text"
                    placeholder={t("ui.module_cycle_placeholder")}
                    tabIndex={getIndex("date_range")}
                  />
                </div>
              )}
            />
            <p className="text-11 text-tertiary">{t("ui.module_cycle_helper")}</p>
            <span className="text-11 text-danger-primary">{errors?.cycle_id?.message}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Controller
              control={control}
              name="start_date"
              render={({ field: { value: startDateValue, onChange: onChangeStartDate } }) => (
                <Controller
                  control={control}
                  name="target_date"
                  render={({ field: { value: endDateValue, onChange: onChangeEndDate } }) => (
                    <DateRangeDropdown
                      buttonVariant="border-with-text"
                      className="h-7"
                      value={{
                        from: getDate(startDateValue),
                        to: getDate(endDateValue),
                      }}
                      onSelect={(val) => {
                        onChangeStartDate(val?.from ? renderFormattedPayloadDate(val.from) : null);
                        onChangeEndDate(val?.to ? renderFormattedPayloadDate(val.to) : null);
                      }}
                      minDate={cycleMinDate}
                      maxDate={cycleMaxDate}
                      placeholder={{
                        from: t("start_date"),
                        to: t("end_date"),
                      }}
                      hideIcon={{
                        to: true,
                      }}
                      tabIndex={getIndex("date_range")}
                    />
                  )}
                />
              )}
            />
            <div className="h-7">
              <ModuleStatusSelect control={control} error={errors.status} tabIndex={getIndex("status")} />
            </div>
            <Controller
              control={control}
              name="lead_id"
              render={({ field: { value, onChange } }) => (
                <div className="h-7">
                  <MemberDropdown
                    value={value}
                    onChange={onChange}
                    projectId={projectId}
                    multiple={false}
                    buttonVariant="border-with-text"
                    placeholder={t("lead")}
                    tabIndex={getIndex("lead")}
                  />
                </div>
              )}
            />
            <Controller
              control={control}
              name="member_ids"
              render={({ field: { value, onChange } }) => (
                <div className="h-7">
                  <MemberDropdown
                    value={value}
                    onChange={onChange}
                    projectId={projectId}
                    multiple
                    buttonVariant={value && value.length > 0 ? "transparent-without-text" : "border-with-text"}
                    buttonClassName={value && value.length > 0 ? "hover:bg-transparent px-0" : ""}
                    placeholder={t("members")}
                    tabIndex={getIndex("member_ids")}
                  />
                </div>
              )}
            />
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 border-t-[0.5px] border-subtle px-5 py-4">
        <Button variant="secondary" size="lg" onClick={handleClose} tabIndex={getIndex("cancel")}>
          {t("cancel")}
        </Button>
        <Button variant="primary" size="lg" type="submit" loading={isSubmitting} tabIndex={getIndex("submit")}>
          {status
            ? isSubmitting
              ? t("updating")
              : t("project_module.update_module")
            : isSubmitting
              ? t("creating")
              : t("project_module.create_module")}
        </Button>
      </div>
    </form>
  );
}
