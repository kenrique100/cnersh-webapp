# CNERSH — National Ethics Committee for Health Research on Humans

<p align="center">
  <a href="https://www.cameroon-national-ethics-com.net/">
    <img src="public/logo.png" alt="CNERSH logo" width="220" />
  </a>
</p>

<p align="center">
  <strong>Research ethics protocol submission, review, decision and oversight platform</strong>
  <br />
  <a href="https://www.cameroon-national-ethics-com.net/">Visit the CNERSH website</a>
  ·
  <a href="https://github.com/kenrique100/cnersh-webapp">Source repository</a>
</p>

CNERSH is a secure workflow platform for submitting, reviewing, deciding, and monitoring health research ethics protocols in Cameroon. It combines applicant self-service, reviewer conflict-of-interest screening and evaluation, committee administration, appeals, adverse-event reporting, community features, notifications, and an auditable workflow.

> **Production website:** [https://www.cameroon-national-ethics-com.net/](https://www.cameroon-national-ethics-com.net/)

## Product capabilities

- **Applicants:** Create and autosave an 18-step protocol, upload supporting documents, submit, track decisions, appeal eligible decisions, and report serious adverse events.
- **Reviewers:** Declare conflicts of interest, access assigned protocols, save evaluation drafts, and submit seven-criterion evaluation reports.
- **Administrators:** Assign eligible reviewers, manage committee sessions, moderate restricted community content, review protocols, and inspect audit records.
- **Secretariat:** Manage privileged accounts under the configured role hierarchy.
- **Public users:** Read institutional information, policies, terms, resources, and approved public content.

## Screenshots and UI walkthrough

The repository currently does not contain verified screenshots of the live application. Screenshots are intentionally not fabricated or represented by unrelated marketing images. Add reviewed captures to `docs/screenshots/` and then replace this note with the corresponding Markdown image links.

Recommended screenshot set:

| Screenshot | Page or interaction to capture | Suggested file |
|---|---|---|
| Public landing page | Homepage at desktop width | `docs/screenshots/public-home.png` |
| Sign in | Login form and validation state (no personal data) | `docs/screenshots/auth-sign-in.png` |
| Applicant dashboard | Dashboard overview with synthetic/demo data | `docs/screenshots/applicant-dashboard.png` |
| Protocol wizard | Step navigation, autosave indicator and validation | `docs/screenshots/protocol-wizard.png` |
| Protocol submission | Confirmation and tracking-code state using test data | `docs/screenshots/protocol-submission.png` |
| Reviewer dashboard | Assigned protocol queue using synthetic data | `docs/screenshots/reviewer-dashboard.png` |
| COI and evaluation | Conflict-of-interest decision and evaluation workflow | `docs/screenshots/reviewer-evaluation.png` |
| Administration | Reviewer assignment and committee-session UI | `docs/screenshots/administration.png` |
| Mobile layout | Applicant or public page at a mobile viewport | `docs/screenshots/mobile-view.png` |

**Capture and privacy rules:** use a staging environment and synthetic records only; remove names, email addresses, protocol titles, tracking codes, uploaded documents, tokens, and any other identifying or confidential research information. Capture both the default state and important interaction states (validation, success, loading, and permission-denied where appropriate). Do not publish screenshots of real research submissions or reviewer deliberations.

When captures are available, embed them like this:

```md
![Applicant dashboard](docs/screenshots/applicant-dashboard.png)
```

## System architecture

CNERSH is implemented as a Next.js full-stack application. The browser renders public and authenticated experiences; server actions and API routes enforce authentication, authorization, validation and workflow rules before accessing data or external services.

```mermaid
flowchart TB
    Browser[Web browser]
    subgraph NextApp["Next.js 16 application"]
      Pages[App Router pages and UI]
      Actions[Server actions]
      Routes[API routes]
      Auth[Better Auth]
      Policy[RBAC and object-level authorization]
      Validation[Zod and file validation]
      Domain[Workflow and domain services]
      Pages --> Actions
      Pages --> Routes
      Actions --> Auth
      Routes --> Auth
      Auth --> Policy
      Policy --> Validation
      Validation --> Domain
    end
    DB[(PostgreSQL)]
    Redis[(Redis)]
    Storage[UploadThing]
    Mail[Resend]
    Monitor[Sentry]
    OAuth[Google OAuth]
    Browser --> Pages
    Domain --> DB
    Domain --> Redis
    Routes --> Storage
    Domain --> Mail
    NextApp -. errors and traces .-> Monitor
    Auth <--> OAuth
```

### External services and responsibilities

| Service | Purpose | Configuration |
|---|---|---|
| Vercel | Application hosting, deployment and scheduled route execution | Vercel project settings and `vercel.json` |
| PostgreSQL | Persistent application and workflow data | `DATABASE_URL`, `DIRECT_URL` |
| Redis | Shared rate limiting, caching and idempotency | `REDIS_URL` |
| UploadThing | File upload and object storage integration | `UPLOADTHING_TOKEN` |
| Resend | Transactional email delivery | `RESEND_API_KEY`, `EMAIL_FROM` |
| Sentry | Error and performance monitoring | `NEXT_PUBLIC_SENTRY_DSN`, Sentry project settings |
| Google OAuth | Third-party sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Google Translate | Optional website translation integration | Google Translate client script |

The PostgreSQL host and Redis vendor are determined by the deployment connection strings; they should be confirmed in the hosting account rather than inferred from variable names. Never commit production connection strings or API credentials.

## UML and workflow diagrams

### Main domain model

The diagram highlights core relationships. It is a documentation view, not a replacement for the authoritative Prisma schema.

```mermaid
classDiagram
    class User {
      +String id
      +String role
      +Boolean banned
    }
    class Project {
      +String id
      +String trackingCode
      +ProjectStatus status
      +Json formData
    }
    class File {
      +String id
      +String storageKey
      +String userId
    }
    class ReviewAssignment {
      +ReviewAssignmentStatus status
      +DateTime dueDate
    }
    class COIDeclaration {
      +Boolean hasCOI
      +String details
    }
    class EvaluationReport {
      +EvaluationStatus status
      +Float overallScore
      +EvaluationRecommendation recommendation
    }
    class ProjectStatusHistory {
      +ProjectStatus status
      +String changedBy
    }
    class Appeal {
      +AppealStatus status
    }
    class AARApplication {
      +AARStatus status
    }
    class SAEReport {
      +SAEEventType eventType
    }
    User "1" --> "*" Project : owns
    User "1" --> "*" File : owns
    Project "1" --> "*" ProjectStatusHistory : records
    Project "1" --> "*" ReviewAssignment : receives
    User "1" --> "*" ReviewAssignment : reviews
    ReviewAssignment "1" --> "0..1" COIDeclaration : screens
    ReviewAssignment "1" --> "0..1" EvaluationReport : produces
    Project "1" --> "0..1" Appeal : may have
    Project "1" --> "0..1" AARApplication : may have
    Project "1" --> "*" SAEReport : may report
```

### Applicant protocol submission sequence

```mermaid
sequenceDiagram
    actor Applicant
    participant UI as Protocol wizard
    participant Server as Server action
    participant Policy as AuthZ and validation
    participant DB as PostgreSQL
    participant Notify as Notification/email

    Applicant->>UI: Complete protocol sections
    UI->>Server: Autosave draft
    Server->>Policy: Authenticate, authorize, validate
    Policy->>DB: Persist draft
    DB-->>UI: Saved state
    Applicant->>UI: Certify and submit
    UI->>Server: Submit protocol
    Server->>Policy: Recheck ownership and completeness
    Policy->>DB: Transaction: status, history, audit
    Server->>Notify: Notify authorized workflow participants
    Server-->>UI: Submission result and tracking reference
```

### Reviewer conflict-of-interest and evaluation sequence

```mermaid
sequenceDiagram
    actor Reviewer
    participant UI as Reviewer workspace
    participant Server as Review actions
    participant DB as PostgreSQL

    Reviewer->>UI: Open assigned protocol
    UI->>Server: Request protocol
    Server->>DB: Verify active assignment and access
    DB-->>UI: Authorized protocol details
    Reviewer->>UI: Submit COI declaration
    UI->>Server: Save declaration
    Server->>DB: Transactionally persist COI decision
    alt Conflict declared
      DB-->>UI: Assignment excluded from review
    else No conflict
      DB-->>UI: Evaluation access enabled
      Reviewer->>UI: Save and submit evaluation
      UI->>Server: Submit evaluation
      Server->>DB: Transaction: report, assignment, history, audit
      DB-->>UI: Evaluation submitted
    end
```

### Protocol lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED
    SUBMITTED --> RETURNED_INCOMPLETE
    SUBMITTED --> PENDING_REVIEW
    RETURNED_INCOMPLETE --> DRAFT
    PENDING_REVIEW --> UNDER_REVIEW: reviewer clears COI
    UNDER_REVIEW --> REVIEW_COMPLETE: required reports submitted
    REVIEW_COMPLETE --> SESSION_SCHEDULED
    SESSION_SCHEDULED --> APPROVED
    SESSION_SCHEDULED --> APPROVED_WITH_CONDITIONS
    SESSION_SCHEDULED --> RESUBMIT
    APPROVED --> UNDER_APPEAL
    APPROVED_WITH_CONDITIONS --> UNDER_APPEAL
    RESUBMIT --> UNDER_APPEAL
    UNDER_APPEAL --> APPEAL_RESOLVED
    APPROVED --> ARCHIVED
    APPROVED_WITH_CONDITIONS --> ARCHIVED
    APPEAL_RESOLVED --> ARCHIVED
```

### Deployment and release sequence

```mermaid
flowchart LR
    Dev[Developer change] --> PR[Pull request]
    PR --> CI[CI: install, lint, typecheck, tests, audit]
    CI --> Review[Review and approval]
    Review --> Backup[Database backup and preflight]
    Backup --> Migration[Prisma migrations]
    Migration --> Build[Production build]
    Build --> Deploy[Vercel deployment]
    Deploy --> Smoke[Security and workflow smoke tests]
    Smoke --> Observe[Logs and Sentry monitoring]
```

## Technology stack

| Layer | Technology |
|---|---|
| Application | Next.js 16 App Router, React 19, TypeScript |
| Authentication | Better Auth, Google OAuth |
| Data | PostgreSQL, Prisma ORM, Prisma PostgreSQL adapter |
| Shared state | Redis for rate limits, caching and idempotency |
| Interface | Tailwind CSS 4, shadcn/ui, Base UI, Radix UI |
| Files | UploadThing with application-level authorization |
| Email | Resend and React Email |
| Monitoring | Sentry |
| Testing | Jest, Testing Library, Playwright |

## Local development

### Requirements

- Node.js 22.22.2 or newer
- PostgreSQL
- Redis
- UploadThing v7 server credentials

### Installation

```bash
git clone https://github.com/kenrique100/cnersh-webapp.git
cd cnersh-webapp
npm install
cp .env.example .env
```

Fill in `.env` using [.env.example](.env.example). Important settings include:

```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
BETTER_AUTH_URL="http://localhost:3000"
BETTER_AUTH_SECRET="a-random-secret-at-least-32-characters"
BETTER_AUTH_TRUSTED_ORIGINS="http://localhost:3000"
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
UPLOADTHING_TOKEN="..."
REDIS_URL="redis://..."
RESEND_API_KEY="..."
CRON_SECRET="a-random-cron-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Never commit real credentials. Production must use shared Redis. UploadThing v7 requires the server token.

### Database

For local development:

```bash
npm run db:migrate:dev
npm run db:seed
```

For production:

```bash
npm run db:migrate
```

Before applying migration `20260909223000_unique_committee_session_schedule`, resolve existing duplicate committee sessions that share a `sessionType` and `sessionDate`:

```bash
npm run db:dedupe:sessions          # read-only report and merge plan
npm run db:dedupe:sessions:apply    # merge non-conflicting duplicate groups
```

Apply mode backs up removed rows to `backups/`, runs in one transaction, and leaves groups with conflicting committee data for manual resolution. See [the deployment runbook](docs/DEPLOYMENT.md).

### Run and verify

```bash
npm run dev
npm test -- --runInBand
npm run lint
npm run build
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate Prisma Client and create a production build |
| `npm run start` | Start the production server |
| `npm test` | Run Jest tests |
| `npm run test:coverage` | Run Jest with coverage |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate:dev` | Create and apply development migrations |
| `npm run db:migrate` | Apply committed migrations |
| `npm run db:seed` | Seed administrator accounts |
| `npm run db:dedupe:sessions` | Report duplicate committee sessions |
| `npm run db:dedupe:sessions:apply` | Merge non-conflicting duplicate committee sessions |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Reset the local database and seed it |
| `npm run db:reset:push` | Force schema push without migrations; local escape hatch only |

## Security model and design improvements

- Protected server actions and routes authenticate at the execution boundary.
- Object-level policies enforce owner, assigned reviewer, administrator, and secretariat access.
- Role assignment is constrained by a strict hierarchy; administrators cannot grant elevated roles or manage peers.
- Protected file responses use `private, no-store`; storage-level privacy and short-lived access must also be enforced for confidential protocol documents.
- Outbound link previews validate public DNS addresses and defend against DNS rebinding.
- Redis-backed rate limits and idempotency are shared and atomic in production.
- Multi-record workflow changes use database transactions and conditional state transitions.
- Document responses use a per-request Content Security Policy nonce issued by `src/proxy.ts`; production scripts are restricted to the nonce plus `'strict-dynamic'`, without `'unsafe-inline'`.

### Security and production hardening checklist

- [ ] Keep confidential protocol documents private at the object-storage layer; use authenticated streaming or short-lived signed URLs.
- [ ] Separate public media uploads from private research documents and verify upload-purpose authorization.
- [ ] Test owner, assigned-reviewer, administrator and anonymous file-access cases.
- [ ] Ensure type checking, dependency auditing, linting, unit tests and E2E tests are required CI gates.
- [ ] Require a migration-safe direct database connection for production migrations.
- [ ] Never automatically mark a partially applied production migration as rolled back without inspecting database state.
- [ ] Minimize telemetry PII and tune Sentry sampling to the platform's privacy requirements.
- [ ] Add post-deployment smoke checks for authentication, uploads, cron authentication, Redis and critical protocol workflows.
- [ ] Monitor failed file cleanup, access denials, Redis availability, cron failures and background jobs.

### Content Security Policy

The script policy must name a per-request nonce. The App Router streams hydration payloads through inline script tags, so a static `script-src 'self'` can block hydration and break client-side interactions.

- `src/proxy.ts` mints the nonce and sets the document policy. `src/lib/csp.ts` builds the policy.
- Do not add a second static document CSP in `next.config.ts`; browsers enforce both policies.
- Inline scripts must receive the nonce (for example, through the `x-nonce` request header) or be moved to a file under `public/`.
- `src/lib/__tests__/csp.test.ts` guards these properties.

Report vulnerabilities privately according to [SECURITY.md](SECURITY.md). Do not open a public vulnerability issue.

## Deployment

Use the [deployment runbook](docs/DEPLOYMENT.md). Before a production release:

1. Configure Node.js 22.22.2 or newer and all required environment variables.
2. Back up the production database.
3. Resolve committee-session duplicates and apply committed migrations.
4. Run tests, lint, type checking, dependency audit and the production build.
5. Verify protected file headers, cron authentication, Redis connectivity, OAuth callbacks and upload cleanup.
6. Configure the custom domain and update `BETTER_AUTH_URL`, trusted origins, OAuth callback URLs and `NEXT_PUBLIC_APP_URL`.

## Project documentation

- [Architecture and UML](docs/ARCHITECTURE.md)
- [Deployment runbook](docs/DEPLOYMENT.md)
- [Security architecture and remediation](SECURITY_IMPROVEMENTS.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Security reporting policy](SECURITY.md)
- [Environment variable reference](.env.example)

## Repository structure

| Path | Responsibility |
|---|---|
| `src/app/(auth)` | Authentication pages |
| `src/app/(dashboard)` | Applicant, reviewer and administrator dashboards |
| `src/app/actions` | Domain reads and mutations |
| `src/app/api` | HTTP APIs and integrations |
| `src/components` | Shared and feature UI |
| `src/lib` | Authentication, policies, validation, rate limiting and infrastructure |
| `src/emails` | Transactional email templates |
| `prisma/schema.prisma` | Data model |
| `prisma/migrations` | Production database migrations |

## License

See the repository's license file, if present.
