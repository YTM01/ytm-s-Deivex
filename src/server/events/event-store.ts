import "server-only";

import { createServerSupabase, type InsertDto, type TypedSupabaseClient } from "@/lib/supabase";
import { DatabaseAppError, ValidationAppError } from "@/server/core/errors";
import {
  eventEnvelopeSchema,
  emitEventInputSchema,
  type EventEnvelope,
  type EmitEventInput,
} from "@/server/events/event-schemas";

export async function persistEvent(
  input: EmitEventInput,
  options: { supabase?: TypedSupabaseClient } = {}
): Promise<EventEnvelope> {
  const parsed = emitEventInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationAppError("Invalid event payload", {
      issues: parsed.error.issues,
    });
  }

  const supabase = options.supabase ?? createServerSupabase();
  const insert: InsertDto<"events"> = parsed.data;

  const { data, error } = await supabase
    .from("events")
    .insert(insert)
    .select("*")
    .single();

  if (error || !data) {
    throw new DatabaseAppError("Failed to persist event", {
      eventName: parsed.data.name,
      correlationId: parsed.data.correlation_id,
      error: error?.message,
    });
  }

  return eventEnvelopeSchema.parse(data);
}
