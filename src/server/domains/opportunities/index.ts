import "server-only";

export {
  safeGenerateOpportunity,
  safeListOpportunities,
  safeRecordOpportunityAction,
  safeRefreshOpportunityScore,
} from "./opportunity-service";
export {
  OPPORTUNITY_GENERATION_VERSION,
  generateOpportunityInputSchema,
  opportunityActionInputSchema,
  opportunityStatusSchema,
} from "./opportunity.schemas";
