import type { FormSubmissionData } from "@/types/api";
import { supabase } from "@/integrations/supabase/client"; // pragma: allowlist secret
import { yes, no } from "@/lib/flag";
import { draftsForSubmission, listIssueKeyFromLinks, newListIssueDrafts } from "@/features/tasks/utils/listIssueInsert";
import type { FormFieldDataLocal } from "../types/formFill";
import { handoverTaskDraft } from "./handoverTask";

type CreateTaskFn = (input: {
  title: string;
  description?: string | null;
  status: string;
  source: string;
  priority?: string | null;
  due_date?: string | null;
  assigned_to?: string | null;
  links?: unknown;
  created_by: string;
}) => Promise<{ error: unknown }>;

export async function runFormFillPostSubmit(input: {
  shiftFillExtras: boolean;
  user: { id: string } | null;
  resolvedFormId: string;
  hydratedFormTitle?: string | null;
  orderedFields: FormFieldDataLocal[];
  flaggedAnswers: FormSubmissionData;
  makeHandoverTask: boolean;
  canMakeHandoverTask: boolean;
  handoverNote: string;
  createTask: CreateTaskFn;
}): Promise<boolean> {
  if (!input.shiftFillExtras || !input.user) return no;

  let taskFailed = no;
  try {
    const { data: existing, error: existingError } = await supabase
      .from("tasks")
      .select("links")
      .eq("source", "form")
      .filter("links->>form_id", "eq", input.resolvedFormId);
    if (existingError) throw existingError;
    const issueDrafts = newListIssueDrafts(
      draftsForSubmission({
        formId: input.resolvedFormId,
        formTitle: input.hydratedFormTitle,
        userId: input.user.id,
        fields: input.orderedFields,
        answers: input.flaggedAnswers,
      }),
      (existing ?? [])
        .map((row) => listIssueKeyFromLinks(row.links))
        .filter((key): key is string => Boolean(key)),
    );
    for (const issue of issueDrafts) {
      const created = await input.createTask({
        title: issue.title,
        description: issue.description,
        status: issue.status,
        source: issue.source,
        priority: issue.priority,
        due_date: issue.due_date,
        assigned_to: issue.assigned_to,
        links: issue.links,
        created_by: input.user.id,
      });
      if (created.error) taskFailed = yes;
    }
  } catch {
    taskFailed = yes;
  }

  const draft =
    input.makeHandoverTask && input.canMakeHandoverTask
      ? handoverTaskDraft({
          note: input.handoverNote,
          formId: input.resolvedFormId,
          userId: input.user.id,
        })
      : null;
  if (draft) {
    try {
      const created = await input.createTask({
        title: draft.title,
        description: draft.description,
        status: draft.status,
        source: draft.source,
        priority: draft.priority,
        due_date: draft.due_date,
        assigned_to: draft.assigned_to,
        links: draft.links,
        created_by: input.user.id,
      });
      taskFailed = taskFailed || Boolean(created.error);
    } catch {
      taskFailed = yes;
    }
  }
  return taskFailed;
}