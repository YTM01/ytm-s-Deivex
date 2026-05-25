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

    return resultJson(result);
  } catch (error) {
    return errorJson("[reports/:id] GET failed", error);
  }
}
