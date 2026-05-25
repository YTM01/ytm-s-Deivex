import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import { safeGenerateReport } from "@/server/domains/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const result = await safeGenerateReport({
      userId: user.id,
      body: await safeJson(request),
    });

    return resultJson(result, 201);
  } catch (error) {
    return errorJson("[reports/generate] POST failed", error);
  }
}
