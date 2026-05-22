import "server-only";

export const EVENT_NAMES = [
  "source.scraped",
  "raw_item.captured",
  "raw_item.duplicate_detected",
  "raw_item.rejected",
  "signal.created",
  "signal.clustered",
  "signal.duplicate_detected",
  "signal.rejected",
  "signal.scored",
  "trend.created",
  "trend.scored",
  "trend.saved",
  "trend.archived",
  "opportunity.created",
  "opportunity.scored",
  "alert.triggered",
  "notification.sent",
  "newsletter.created",
  "newsletter.sent",
  "newsletter.failed",
  "content.generated",
  "project.created",
  "report.exported",
  "agent.run.started",
  "agent.run.completed",
  "agent.run.failed",
  "audit.log.recorded",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];
