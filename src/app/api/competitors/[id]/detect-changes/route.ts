import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeDetectCompetitorChanges } from "@/server/domains/watchlists";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    return resultJson(
      await safeDetectCompetitorChanges({
        userId: user.id,
        competitorId: id,
        body: await safeJson(request),
      })
    );
  } catch (error) {
    return errorJson("[competitors] POST detect-changes failed", error);
  }
}
