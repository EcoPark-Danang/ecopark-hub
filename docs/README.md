# Documentation Hub (`docs/`)

This directory contains technical documentation, architectural decisions, operational guides, and engineering standards for the Ecopark Hub monorepo.

## Recommended Reading Order

For engineers joining the project or setting up their local workspace, follow this sequence:

1. **[getting-started.md](getting-started.md)** — Node.js/pnpm prerequisites, repository cloning, dependency installation, and local verification.
2. **[architecture.md](architecture.md)** — Workspace anatomy, internal dependency boundaries (`apps/` vs. `packages/`), and Turborepo pipeline orchestration.
3. **[../apps/web/README.md](../apps/web/README.md)** — Next.js dashboard commands, mock users, architecture, and testing.
4. **[conventions.md](conventions.md)** — Coding style, strict TypeScript guidelines, naming conventions, and Git commit formats.
5. **[code-quality.md](code-quality.md)** — Tooling enforcement: ESLint flat configs, Prettier, Husky pre-commit hooks, and CI quality gates.
6. **[api/architecture.md](api/architecture.md)** — API module layout, boundary
   rules, and shared HTTP conventions.
7. **[api/pagination.md](api/pagination.md)** — Mandatory pagination contract.
8. **[api/endpoints.md](api/endpoints.md)** — REST endpoint inventory, roles,
   response contract, and pagination entry points.
9. **[api/email-delivery.md](api/email-delivery.md)** — Explicit mail transport,
   Resend adapter, outbox, retry, idempotency, and observability.

## Documentation Index

| Document                                                       | Purpose                                                    | Target Audience              |
| :------------------------------------------------------------- | :--------------------------------------------------------- | :--------------------------- |
| [getting-started.md](getting-started.md)                       | Local environment bootstrap and first-run commands         | All Developers               |
| [architecture.md](architecture.md)                             | Monorepo structure, dependency rules, and package creation | Developers, Architects       |
| [../apps/web/README.md](../apps/web/README.md)                 | Web dashboard commands, mock users, and architecture       | Web Developers               |
| [conventions.md](conventions.md)                               | Coding style, TypeScript standards, and commit rules       | All Contributors             |
| [code-quality.md](code-quality.md)                             | Linters, formatters, test gates, and CI automation         | All Contributors, DevOps     |
| [api/architecture.md](api/architecture.md)                     | API module structure, boundaries, and HTTP fundamentals    | API Developers               |
| [api/module-template.md](api/module-template.md)               | Copy-paste template for a new API feature module           | API Developers               |
| [api/pagination.md](api/pagination.md)                         | Mandatory pagination contract and reviewer checklist       | API Developers, Reviewers    |
| [api/endpoints.md](api/endpoints.md)                           | REST endpoints, auth matrix, response and pagination rules | API Developers, Frontend, QA |
| [api/transactions-and-audit.md](api/transactions-and-audit.md) | Atomic mutation and audit contract                         | API Developers, Reviewers    |
| [api/email-delivery.md](api/email-delivery.md)                 | Email transport and delivery reliability contract          | API Developers, DevOps       |

## Contributing Documentation

When adding or updating documentation:

- **Naming Convention:** Use `kebab-case.md` for general guides, or `UPPERCASE.md` for standalone agent/operational manuals.
- **Language & Style:** Write in clear, concise English with GitHub-flavored Markdown. Keep lines readable and prefer tables/diagrams for complex structures.
- **Keep Indexes Updated:** Whenever creating a new document, add an entry to this file (`docs/README.md`) and, if relevant to root onboarding, to the root [README.md](../README.md).
