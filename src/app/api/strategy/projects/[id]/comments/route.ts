import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeCreateProjectComment,
  safeListProjectComments,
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
    const result = await safeListProjectComments({
      userId: user.id,
      projectId: id,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/projects/:id/comments] GET failed", error);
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
    const result = await safeCreateProjectComment({
      userId: user.id,
      projectId: id,
      body: await safeJson(request),
    });

    return resultJson(result, 201);
  } catch (error) {
    return errorJson("[strategy/projects/:id/comments] POST failed", error);
  }
}
