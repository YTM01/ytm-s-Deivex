import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeArchiveWatchlist,
  safeUpdateWatchlist,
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
      await safeUpdateWatchlist({ userId: user.id, watchlistId: id, body: await safeJson(request) })
    );
  } catch (error) {
    return errorJson("[watchlists] PATCH failed", error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    return resultJson(await safeArchiveWatchlist({ userId: user.id, watchlistId: id }));
  } catch (error) {
    return errorJson("[watchlists] DELETE failed", error);
  }
}
