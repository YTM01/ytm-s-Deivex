import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeGetCompetitiveResearchReport } from "@/server/domains/watchlists";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    return resultJson(await safeGetCompetitiveResearchReport({ userId: user.id, reportId: id }));
  } catch (error) {
    return errorJson("[competitive-research] GET detail failed", error);
  }
}
