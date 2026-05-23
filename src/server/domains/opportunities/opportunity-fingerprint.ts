import "server-only";

import { createHash } from "node:crypto";

export function buildOpportunityInputHash(version: string, input: unknown) {
  return createHash("sha256")
    .update(JSON.stringify({ version, input }))
    .digest("hex");
}
