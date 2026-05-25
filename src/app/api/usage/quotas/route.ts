import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { ok } from "@/server/core/result";
import {
  safeCheckQuota,
  safeGetUsageSummary,
} from "@/server/domains/usage-billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const result = await safeGetUsageSummary({
      user_id: user.id,
      period: "month",
    });

    if (!result.ok) return resultJson(result);
    return resultJson(ok({ quotas: result.data.quotas }));
  } catch (error) {
    return errorJson("[usage.quotas] GET failed", error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const body = await safeJson(request);
    const result = await safeCheckQuota({
      ...body,
      user_id: user.id,
      source: "api.usage.quotas",
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[usage.quotas] POST failed", error);
  }
}
