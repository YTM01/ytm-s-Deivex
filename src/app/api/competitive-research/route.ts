import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeListCompetitiveResearchReports } from "@/server/domains/watchlists";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    return resultJson(await safeListCompetitiveResearchReports({ userId: user.id }));
  } catch (error) {
    return errorJson("[competitive-research] GET failed", error);
  }
}
