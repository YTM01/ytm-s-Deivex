import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeListReports } from "@/server/domains/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const url = new URL(request.url);
    const result = await safeListReports({
      userId: user.id,
      searchParams: url.searchParams,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[reports] GET failed", error);
  }
}
