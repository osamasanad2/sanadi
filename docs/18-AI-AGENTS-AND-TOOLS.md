# AI agents and tools

Agents are bounded task runners, not unrestricted system operators. Each needs an owner, goal, allowed data/tools, budget, timeout, stop conditions, review, and audit. Role docs describe a planned operating model; they do not imply agents ran.

Tool requests include actor, tenant, resources, action, reason, idempotency, and approval. Server resolves permissions and state. Typed results distinguish success, validation, authorization, conflict, unavailable, and retryable failure.

Read tier retrieves permitted data. Draft tier creates non-posting proposals. Execute tier needs explicit approval, reauthorization, deterministic validation, irreversible-action confirmation, and audit.

No arbitrary SQL, unrestricted network, raw credentials, or unscoped tenant IDs. Tools are versioned, least-privileged, rate-limited, observable, and replay-tested.
