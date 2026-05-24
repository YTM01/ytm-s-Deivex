import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeCreateCompetitor,
  safeListCompetitors,
} from "@/server/domains/watchlists";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    return resultJson(await safeListCompetitors({ userId: user.id }));
  } catch (error) {
    return errorJson("[competitors] GET failed", error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    return resultJson(
      await safeCreateCompetitor({ userId: user.id, body: await safeJson(request) }),
      201
    );
  } catch (error) {
    return errorJson("[competitors] POST failed", error);
  }
}
