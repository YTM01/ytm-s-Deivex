import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeArchiveCompetitor,
  safeUpdateCompetitor,
} from "@/server/domains/watchlists";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    return resultJson(
      await safeUpdateCompetitor({ userId: user.id, competitorId: id, body: await safeJson(request) })
    );
  } catch (error) {
    return errorJson("[competitors] PATCH failed", error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    return resultJson(await safeArchiveCompetitor({ userId: user.id, competitorId: id }));
  } catch (error) {
    return errorJson("[competitors] DELETE failed", error);
  }
}
