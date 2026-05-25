import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeCreateProjectDeliverable,
  safeListProjectDeliverables,
} from "@/server/domains/strategy-workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    const result = await safeListProjectDeliverables({
      userId: user.id,
      projectId: id,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/projects/:id/deliverables] GET failed", error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    const result = await safeCreateProjectDeliverable({
      userId: user.id,
      projectId: id,
      body: await safeJson(request),
    });

    return resultJson(result, 201);
  } catch (error) {
    return errorJson("[strategy/projects/:id/deliverables] POST failed", error);
  }
}
