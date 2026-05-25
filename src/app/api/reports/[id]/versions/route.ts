import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeGetReport } from "@/server/domains/reports";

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
    const result = await safeGetReport({
      userId: user.id,
      reportId: id,
    });

    if (!result.ok) return resultJson(result);

    return resultJson({
      ok: true,
      data: result.data.latest_version ? [result.data.latest_version] : [],
    });
  } catch (error) {
    return errorJson("[reports/:id/versions] GET failed", error);
  }
}
