import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const profileSchema = z
  .object({
    id: z.string(),
    first_name: z.string().nullable(),
    last_name: z.string().nullable(),
    avatar_url: z.string().nullable(),
    company_id: z.string().nullable(),
  })
  .passthrough();

const scheduleSchema = z
  .object({
    id: z.string(),
    company_id: z.string().nullable(),
    title: z.string().nullable(),
    role: z.string().nullable(),
    start_time: z.string().nullable(),
    end_time: z.string().nullable(),
  })
  .passthrough();

const shiftSwapSchema = z
  .object({
    id: z.string(),
    company_id: z.string().nullable().optional(),
    schedule_id: z.string().nullable(),
    requesting_user_id: z.string().nullable(),
    target_user_id: z.string().nullable(),
    swap_type: z.string(),
    status: z.string().nullable(),
    reason: z.string().nullable(),
    approved_by: z.string().nullable(),
    approved_at: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string().nullable(),
    requesting_user: profileSchema.nullable().optional(),
    target_user: profileSchema.nullable().optional(),
    schedule: scheduleSchema.nullable().optional(),
  })
  .passthrough();

const timeOffRequestSchema = z
  .object({
    id: z.string(),
    user_id: z.string().nullable(),
    start_date: z.string(),
    end_date: z.string(),
    type: z.string(),
    status: z.string().nullable(),
    reason: z.string().nullable(),
    approved_by: z.string().nullable(),
    approved_at: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string().nullable(),
    user: profileSchema.nullable().optional(),
  })
  .passthrough();

export type ShiftSwapRecord = z.infer<typeof shiftSwapSchema>;
export type TimeOffRequestRecord = z.infer<typeof timeOffRequestSchema>;

function normalizeShiftSwapRow(row: ShiftSwapRecord) {
  return {
    ...row,
    requestinguser_id: row.requesting_user_id,
    targetuser_id: row.target_user_id,
    requestinguser: row.requesting_user,
    targetuser: row.target_user,
  };
}

export async function fetchShiftSwaps(params: {
  companyId: string;
  limit?: number;
  offset?: number;
}): Promise<ShiftSwapRecord[]> {
  const { companyId, limit = 50, offset = 0 } = params;
  const { data, error } = await supabase
    .from("shift_swaps")
    .select(
      `
        *,
        requesting_user:profiles!shift_swaps_requesting_user_id_fkey(id, first_name, last_name, avatar_url, company_id),
        target_user:profiles!shift_swaps_target_user_id_fkey(id, first_name, last_name, avatar_url, company_id),
        schedule:schedules!shift_swaps_schedule_id_fkey(id, company_id, title, start_time, end_time, role)
      `,
    )
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return z
    .array(shiftSwapSchema)
    .parse(data ?? [])
    .map(normalizeShiftSwapRow);
}

export async function fetchTimeOffRequests(params: {
  companyId: string;
  limit?: number;
  offset?: number;
}): Promise<TimeOffRequestRecord[]> {
  const { companyId, limit = 50, offset = 0 } = params;
  const { data, error } = await supabase
    .from("time_off_requests")
    .select(
      `
        *,
        user:profiles!time_off_requests_user_id_fkey(id, first_name, last_name, avatar_url, company_id)
      `,
    )
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return z.array(timeOffRequestSchema).parse(data ?? []);
}

export async function createShiftSwap(params: {
  scheduleId: string;
  requestingUserId: string;
  reason?: string | null;
}): Promise<void> {
  const { error } = await supabase.from("shift_swaps").insert({
    schedule_id: params.scheduleId,
    requesting_user_id: params.requestingUserId,
    swap_type: "swap",
    status: "pending",
    reason: params.reason ?? null,
  });
  if (error) throw error;
}

export async function updateShiftSwapStatus(params: {
  swapId: string;
  status: "approved" | "rejected";
  actorId?: string | null;
}): Promise<void> {
  const { swapId, status, actorId } = params;
  const { error } = await supabase
    .from("shift_swaps")
    .update({
      status,
      approved_at: new Date().toISOString(),
      approved_by: actorId ?? null,
    })
    .eq("id", swapId);
  if (error) throw error;
}

export async function updateTimeOffStatus(params: {
  requestId: string;
  action: "approve" | "reject";
  actorId?: string | null;
}): Promise<void> {
  const { requestId, action, actorId } = params;
  const isApprove = action === "approve";
  const { error } = await supabase
    .from("time_off_requests")
    .update({
      status: isApprove ? "approved" : "denied",
      approved_at: isApprove ? new Date().toISOString() : null,
      approved_by: isApprove ? (actorId ?? null) : null,
    })
    .eq("id", requestId);
  if (error) throw error;
}
