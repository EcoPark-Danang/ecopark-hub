# Ecopark Hub Git Flow

This document details the branching strategy, release lifecycle, and contribution workflow (Git Flow) for the **Ecopark Hub** monorepo.

---

## 1. Git Flow Overview

```mermaid
gitGraph
   commit id: "Initial"
   branch develop
   checkout develop
   commit id: "Init staging"
   branch feat/auth-service
   checkout feat/auth-service
   commit id: "feat(api): auth baseline"
   commit id: "test(api): auth smoke test"
   checkout develop
   merge feat/auth-service id: "PR #1 (Squash)"
   checkout main
   merge develop id: "Deploy Prod (v1.0.0)"
   branch hotfix/fix-cors
   checkout hotfix/fix-cors
   commit id: "fix(api): allow cors origin"
   checkout main
   merge hotfix/fix-cors id: "PR #2 (Hotfix Prod)"
   checkout develop
   merge hotfix/fix-cors id: "Sync Hotfix to Staging"
```

---

## 2. Core Branches & Environments

| Branch        | Environment      | Purpose & Status                                                                    | Branch Protection Rules                                                                                                               |
| :------------ | :--------------- | :---------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **`main`**    | **Production**   | Production-ready source code. Always stable, deployable, and tagged on releases.    | 🔒 **Protected**:<br>- Direct pushes prohibited.<br>- Pull request required with at least 1 approval.<br>- Mandatory green CI checks. |
| **`develop`** | **Staging / QA** | Primary integration branch for upcoming releases. Deployed continuously to Staging. | 🔒 **Protected**:<br>- Direct pushes prohibited.<br>- Changes merged exclusively via Pull Requests from feature/bugfix branches.      |

---

## 3. Supporting Branches

### 3.1. Feature Branches (`feat/<topic>`)

- **Branched from:** `develop`
- **Merged into:** `develop` (via Pull Request)
- **Naming Convention:** `feat/<short-description>` (e.g., `feat/landing-hero`, `feat/auth-guard`, `feat/health-check`)
- **Lifecycle:** Temporary; deleted immediately after the PR is merged.

### 3.2. Bugfix Branches (`fix/<topic>`)

- **Branched from:** `develop`
- **Merged into:** `develop` (via Pull Request)
- **Naming Convention:** `fix/<short-description>` (e.g., `fix/api-cors-headers`, `fix/navbar-mobile-toggle`)
- **Purpose:** Resolve bugs and issues identified during staging or integration testing.

### 3.3. Hotfix Branches (`hotfix/<topic>`)

- **Branched from:** `main`
- **Merged into:** Both **`main`** (to patch Production immediately) AND **`develop`** (to keep Staging in sync)
- **Naming Convention:** `hotfix/<short-description>` (e.g., `hotfix/security-jwt-leak`, `hotfix/db-pool-exhaustion`)
- **Purpose:** Address critical, high-severity production incidents that cannot wait for the next standard staging release cycle.

### 3.4. Release Branches (`release/<version>`) _(Optional)_

- **Branched from:** `develop`
- **Merged into:** Both `main` (tagged with version `vX.Y.Z`) and `develop`
- **Purpose:** Code freeze window for final regression testing, version bumping, and changelog preparation before pushing to Production.

---

## 4. Standard Development Workflow

### Step 1: Start a New Feature

Always pull the latest changes from `develop` before branching:

```bash
git checkout develop
git pull origin develop
git checkout -b feat/<topic>
```

### Step 2: Implement Changes & Commit

Follow the **Conventional Commits** specification:

- `feat(...)`: New user-facing or runtime feature
- `fix(...)`: Bug fix
- `docs(...)`: Documentation updates
- `refactor(...)`: Code refactoring without behavioral changes
- `test(...)`: Adding or updating test cases
- `chore(...)`: Tooling, dependency, or configuration updates

Example valid commit messages:

```bash
git commit -m "feat(api): add auth token guard"
git commit -m "test(api): add smoke tests for auth endpoint"
```

> **Note:** The repository enforces commits via `husky` and `commitlint`. Non-conventional messages will be rejected automatically.

### Step 3: Local Quality Verification

Before pushing changes or opening a PR, ensure all quality gates pass locally:

```bash
pnpm check      # Runs ESLint, TypeScript typecheck, and Prettier checks
pnpm test       # Executes all unit and smoke tests
pnpm build      # Verifies Turborepo build pipeline
```

_(The repository's `pre-push` hook enforces `pnpm check && pnpm test && pnpm build` automatically)._

### Step 4: Open a Pull Request (PR)

1. Push your branch to the remote repository:
   ```bash
   git push -u origin feat/<topic>
   ```
2. Open a Pull Request on GitHub targeting **Base branch: `develop`**.
3. Complete all sections in the [pull_request_template.md](pull_request_template.md):
   - **Summary:** Why this change is needed and what it accomplishes.
   - **Changes:** Concrete list of modifications.
   - **Verification:** Commands executed and test results.
   - Complete the pre-merge checklist.

### Step 5: Review, CI & Merge

1. Ensure all GitHub Actions CI checks (`Lint`, `Typecheck`, `Test`, `Format`, `Build`) pass.
2. Secure at least one peer code review approval.
3. Perform a **Squash and Merge** to maintain a clean, linear commit history on `develop`.
4. Delete the remote feature branch.

---

## 5. Production Release Flow (`develop` ➔ `main`)

1. Once features on `develop` pass QA on the Staging environment:
   - Open a PR from `develop` into `main`.
   - Title the PR: `chore(release): release v1.x.x`.
2. Confirm all CI checks pass on `main`.
3. After merging into `main`, tag the release commit:
   ```bash
   git checkout main
   git pull origin main
   git tag -a v1.0.0 -m "Release version 1.0.0"
   git push origin v1.0.0
   ```
4. Production CD workflows deploy the tagged commit.

---

## 6. Non-Negotiable Rules

1. **Never push directly to `main` or `develop`:** All changes must arrive via reviewed Pull Requests.
2. **Never commit secrets:** Do not commit `.env` files, production credentials, API tokens, or build artifacts (`dist/`, `.turbo/`).
3. **Keep branches short-lived:** Frequently rebase or merge `develop` into your feature branch to prevent divergent history and complex merge conflicts.
4. **Never bypass Git hooks:** Do not use `--no-verify` on commits or pushes unless explicitly instructed by a Tech Lead.
