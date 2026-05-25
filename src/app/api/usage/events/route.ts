import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeListUsageEvents,
  safeRecordUsage,
} from "@/server/domains/usage-billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const url = new URL(request.url);
    const result = await safeListUsageEvents({
      user_id: user.id,
      limit: url.searchParams.get("limit") ?? "50",
      feature_key: url.searchParams.get("feature_key") ?? undefined,
      meter_key: url.searchParams.get("meter_key") ?? undefined,
      event_origin: url.searchParams.get("event_origin") ?? undefined,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[usage.events] GET failed", error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const body = await safeJson(request);
    const result = await safeRecordUsage({
      ...body,
      user_id: user.id,
      source: "api.usage.events",
    });

    return resultJson(result, 201);
  } catch (error) {
    return errorJson("[usage.events] POST failed", error);
  }
}

