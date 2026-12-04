export const formsReadinessQueryKey = (
  companyId: string | null,
  formIds: string[],
) => ["forms-readiness", companyId, formIds.join(",")] as const;