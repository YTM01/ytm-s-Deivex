import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeCreateStrategyProject,
  safeListStrategyProjects,
} from "@/server/domains/strategy-workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const result = await safeListStrategyProjects({ userId: user.id });
    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/projects] GET failed", error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const result = await safeCreateStrategyProject({
      userId: user.id,
      body: await safeJson(request),
    });

    return resultJson(result, 201);
  } catch (error) {
    return errorJson("[strategy/projects] POST failed", error);
  }
}
