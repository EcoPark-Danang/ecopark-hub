# Documentation Hub (`docs/`)

This directory contains technical documentation, architectural decisions, operational guides, and engineering standards for the Ecopark Hub monorepo.

## Recommended Reading Order

For engineers joining the project or setting up their local workspace, follow this sequence:

1. **[getting-started.md](getting-started.md)** — Node.js/pnpm prerequisites, repository cloning, dependency installation, and local verification.
2. **[architecture.md](architecture.md)** — Workspace anatomy, internal dependency boundaries (`apps/` vs. `packages/`), and Turborepo pipeline orchestration.
3. **[conventions.md](conventions.md)** — Coding style, strict TypeScript guidelines, naming conventions, and Git commit formats.
4. **[code-quality.md](code-quality.md)** — Tooling enforcement: ESLint flat configs, Prettier, Husky pre-commit hooks, and CI quality gates.
5. **[api/architecture.md](api/architecture.md)** — API module layout, boundary
   rules, and shared HTTP conventions.
6. **[api/pagination.md](api/pagination.md)** — Mandatory pagination contract.

## Documentation Index

| Document                                         | Purpose                                                    | Target Audience           |
| :----------------------------------------------- | :--------------------------------------------------------- | :------------------------ |
| [getting-started.md](getting-started.md)         | Local environment bootstrap and first-run commands         | All Developers            |
| [architecture.md](architecture.md)               | Monorepo structure, dependency rules, and package creation | Developers, Architects    |
| [conventions.md](conventions.md)                 | Coding style, TypeScript standards, and commit rules       | All Contributors          |
| [code-quality.md](code-quality.md)               | Linters, formatters, test gates, and CI automation         | All Contributors, DevOps  |
| [api/architecture.md](api/architecture.md)       | API module structure, boundaries, and HTTP fundamentals    | API Developers            |
| [api/module-template.md](api/module-template.md) | Copy-paste template for a new API feature module           | API Developers            |
| [api/pagination.md](api/pagination.md)           | Mandatory pagination contract and reviewer checklist       | API Developers, Reviewers |

## Contributing Documentation

When adding or updating documentation:

- **Naming Convention:** Use `kebab-case.md` for general guides, or `UPPERCASE.md` for standalone agent/operational manuals.
- **Language & Style:** Write in clear, concise English with GitHub-flavored Markdown. Keep lines readable and prefer tables/diagrams for complex structures.
- **Keep Indexes Updated:** Whenever creating a new document, add an entry to this file (`docs/README.md`) and, if relevant to root onboarding, to the root [README.md](../README.md).
