# Workflow automation

A workflow is a versioned graph of trigger, condition, action, schedule, approval, and terminal steps. Runs carry tenant/resource scope, correlation ID, attempts, and immutable events. Actions call domain services or approved adapters.

Example: registration expiry → check status/scope → create assigned staff task → notify staff → await acknowledgment → escalate after configured interval. Other candidates include overdue invoice reminder, missing documents, rejected invoice follow-up, stock alerts, and scheduled reports.

Use Redis/BullMQ when needed, transactional outbox, idempotency, bounded retries, dead-letter review, rate limits, quiet hours, consent checks, and cancellation. Approval pauses with reviewer and expiry. Retry is not inherently safe for external sends.

Every run must be inspectable, safely retryable, cancelable, and audited.
