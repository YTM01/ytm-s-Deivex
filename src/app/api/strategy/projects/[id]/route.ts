import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeArchiveStrategyProject,
  safeGetStrategyProject,
  safeUpdateStrategyProject,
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
    const result = await safeGetStrategyProject({
      userId: user.id,
      projectId: id,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/projects/:id] GET failed", error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    const result = await safeUpdateStrategyProject({
      userId: user.id,
      projectId: id,
      body: await safeJson(request),
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/projects/:id] PATCH failed", error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    const result = await safeArchiveStrategyProject({
      userId: user.id,
      projectId: id,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/projects/:id] DELETE failed", error);
  }
}
