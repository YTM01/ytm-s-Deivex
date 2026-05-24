import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeGenerateCompetitiveResearchReport } from "@/server/domains/watchlists";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    return resultJson(
      await safeGenerateCompetitiveResearchReport({
        userId: user.id,
        body: await safeJson(request),
      }),
      201
    );
  } catch (error) {
    return errorJson("[competitive-research] POST generate failed", error);
  }
}
