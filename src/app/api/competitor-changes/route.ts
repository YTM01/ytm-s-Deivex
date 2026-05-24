import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeListCompetitorChanges } from "@/server/domains/watchlists";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { searchParams } = new URL(request.url);
    return resultJson(
      await safeListCompetitorChanges({
        userId: user.id,
        competitorId: searchParams.get("competitor_id"),
      })
    );
  } catch (error) {
    return errorJson("[competitor-changes] GET failed", error);
  }
}
