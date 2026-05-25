import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeGetUsageSummary } from "@/server/domains/usage-billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const url = new URL(request.url);
    const result = await safeGetUsageSummary({
      user_id: user.id,
      period: url.searchParams.get("period") ?? "month",
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[usage.summary] GET failed", error);
  }
}

