---
topic: archetypes/services-infra
reviewed: 2026-12-26
---

# Services and infrastructure

Use enforced environment boundaries. An agent's production-database deletion despite a code freeze illustrates why prose is insufficient (https://www.theregister.com/2025/07/21/replit_saastr_vibe_coding_incident/, 2025-07-21).

Local work is allowed within scope; staging needs the approved PR/pipeline; production gets read-only diagnosis, with remediation through reviewed changes [policy]. Choose native permissions/service roles/sandbox before contextual custom hooks. Custom meta-harness hook failure allows execution, so it cannot enforce the production boundary.

## Migrations and IaC

Protect secrets/state and migration writes through native controls. Scope DB/infra access to development or read-only roles; anticipate wrappers rather than assuming command-prefix matches catch them. Use migration lint plus throwaway/shadow replay, explicit approval for destructive changes and expand/contract patterns. Isolate run databases using snapshots/branches where supported.

IaC agents validate and plan; apply only through a policy-gated, human-approved pipeline. Test IAM against a realistic local environment, not mocks that return whatever the agent expects. Scan overbroad policies and public resources (https://blog.localstack.cloud/give-your-coding-agent-a-real-cloud-to-break/, 2026-08-11). Platform AI capabilities do not authorize direct infrastructure mutations.

Fetch current official pages before choosing exact configuration:

- https://developer.hashicorp.com/terraform/language/state/sensitive-data and https://github.com/hashicorp/terraform-mcp-server — state secrecy, scope and actual mutation capabilities?
- https://supabase.com/docs/guides/getting-started/mcp — development/read-only controls?
- https://atlasgo.io/docs, https://github.com/ankane/strong_migrations and https://www.prisma.io/docs/orm/prisma-migrate/understanding-prisma-migrate/shadow-database — lint/replay semantics and the installed stack's safe multi-step migration path?
- https://atlasgo.io/blog/2026/04/29/policy-as-code — intentional destructive-change approval and compatibility gates?

## APIs and deployment

Use existing OpenAPI/typed contracts with breaking-change detection and preview clients. For internal-only reshapes migrate all callers then delete the legacy API; external consumers need compatibility policy (https://github.com/cursor/plugins/tree/main/pstack, 2026-08).

Make local services runnable with logs, seed/reset and real dependencies (runtime-feedback.md). Keep Kubernetes validation inside the PR. GitOps is the mutation boundary: agents propose manifests, controllers apply. Read-only observability can diagnose and propose commands; humans/pipelines execute. Staged metric-based rollback is useful where it already exists, not automatic scaffolding [heuristic].

Read https://github.com/oasdiff/oasdiff and https://fluxcd.io/blog/2026/07/flux-schema-validation/ for current API/schema checks; read the selected cluster/observability provider's docs for read-only service roles and tool restrictions. No copied destructive-disable flags or feature inventories. Only add a migration-lock custom hook when native policy cannot express the required context.
