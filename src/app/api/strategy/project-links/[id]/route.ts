import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeArchiveProjectSourceLink } from "@/server/domains/strategy-workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    const result = await safeArchiveProjectSourceLink({
      userId: user.id,
      linkId: id,
    });

    return resultJson(result);
  } catch (error) {
    return errorJson("[strategy/project-links/:id] DELETE failed", error);
  }
}
