import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeArchiveProjectAssignment,
  safeUpdateProjectAssignment,
} from "@/server/domains/strategy-workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    const result = await safeUpdateProjectAssignment({
      userId: user.id,
      assignmentId: id,
      body: await safeJson(request),
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/assignments/:id] PATCH failed", error);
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
    const result = await safeArchiveProjectAssignment({
      userId: user.id,
      assignmentId: id,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/assignments/:id] DELETE failed", error);
  }
}
