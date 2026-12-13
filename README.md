<div align="center">

# CampusPulse

**Serverless Student Feedback & Analytics Platform with Canary Releases**

![AWS](https://img.shields.io/badge/AWS-Serverless-FF9900?logo=amazonaws&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![SAM](https://img.shields.io/badge/IaC-AWS%20SAM%20%2B%20CloudFormation-orange)
![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions%20%2B%20CodePipeline-2088FF?logo=githubactions&logoColor=white)
![Region](https://img.shields.io/badge/Region-ap--south--1-blue)


</div>

---

##  Table of Contents

1. [Summary](#-summary)
2. [Key Features](#-key-features)
3. [Architecture](#-architecture)
4. [Tech Stack](#-tech-stack)
5. [Project Structure](#-project-structure)
6. [API Reference](#-api-reference)
7. [Data Model](#-data-model)
8. [CI/CD Pipeline](#-cicd-pipeline)
9. [Canary Deployment & Auto-Rollback](#-canary-deployment--auto-rollback)
10. [Monitoring & Notifications](#-monitoring--notifications)
11. [Getting Started – Run Locally](#-getting-started--run-locally)
12. [Deployment – Execution Steps](#-deployment--execution-steps)
13. [Create the Admin User](#-create-the-admin-user)
14. [Testing](#-testing)
15. [Security](#-security)
16. [Well-Architected Mapping](#-well-architected-mapping)
17. [Cost & Cleanup](#-cost--cleanup)
18. [Troubleshooting](#-troubleshooting)
19. [Documentation Index](#-documentation-index)

---

## Summary

**CampusPulse** is a production-style, fully serverless web application on AWS where:

-  **Students** submit feedback on subjects, faculty and campus facilities – **no registration or login needed**.
-  **Administrators** sign in (Amazon Cognito) to view, edit and delete feedback and to explore an **analytics dashboard** (average rating, rating distribution, per-subject and per-faculty stats).

The real focus of the project is **DevOps**: everything is **Infrastructure as Code**, deployed through an **automated CI/CD pipeline** (GitHub Actions → AWS CodePipeline → CloudFormation), and production releases use **AWS CodeDeploy canary deployments** (`Canary10Percent5Minutes`) that **automatically roll back** when CloudWatch alarms fire.

### UC06 requirements → where they are met

| Requirement | Implementation |
|---|---|
| CRUD REST API | API Gateway + 5 Lambda functions + DynamoDB (`backend/`) |
| Infrastructure as Code | `infrastructure/template.yaml` (SAM) and `infrastructure/pipeline.yaml` (CloudFormation) |
| Lambda versions & aliases | `AutoPublishAlias: live` on every function |
| Canary deployment | CodeDeploy `Canary10Percent5Minutes` (enabled in **prod**), rollback via CloudWatch alarms |
| Automated pipeline | GitHub Actions → CodePipeline: Source → DeployDev → ProductionApproval → DeployProd |
| Monitoring | CloudWatch dashboard, 11 alarms per environment, SNS + EventBridge e-mail notifications |
| Documentation | This README and `docs/` |

---

##  Key Features

| Area | Highlights |
|---|---|
| **Public** | Anonymous feedback form (subject, faculty, 1–5 rating, comments, optional student ID) |
| **Admin** | Cognito login, dashboard stats, feedback list with filter/pagination, edit & delete with confirm dialog, analytics charts (Recharts), profile page |
| **Backend** | 5 single-purpose Lambdas, Zod input validation, text sanitisation, cursor-based pagination, JSON envelope `{ success, data / message }` |
| **Security** | Cognito JWT authorizer + in-Lambda `Admin` group check, restricted CORS in prod, API throttling, HTTPS-only bucket policy, no AWS keys (GitHub OIDC) |
| **DevOps** | IaC, two environments (`dev`, `prod`), manual approval gate, canary releases, automatic rollback, alarms & dashboard, e-mail notifications |

---

## Architecture

### 1. Runtime architecture

```mermaid
flowchart TB
    Student["👩‍🎓 Student Browser"] -->|HTTPS| S3["Amazon S3<br/>React SPA (dist/)"]
    Admin["🛡️ Admin Browser"] -->|HTTPS| S3
    Admin -->|"Sign in (SRP)"| Cognito["Amazon Cognito<br/>User Pool + Admin group"]

    Student -->|"POST /feedback (public)"| APIGW["Amazon API Gateway<br/>REST API · throttling 50 rps / burst 100"]
    Admin -->|"GET / PUT / DELETE /feedback<br/>GET /analytics · Bearer JWT"| APIGW
    APIGW -.->|"Cognito Authorizer<br/>validates JWT"| Cognito

    APIGW --> L1["λ CreateFeedback"]
    APIGW --> L2["λ GetFeedback"]
    APIGW --> L3["λ UpdateFeedback"]
    APIGW --> L4["λ DeleteFeedback"]
    APIGW --> L5["λ GetAnalytics"]

    L1 --> DDB[("Amazon DynamoDB<br/>FeedbackTable + 2 GSIs")]
    L2 --> DDB
    L3 --> DDB
    L4 --> DDB
    L5 --> DDB

    L1 & L2 & L3 & L4 & L5 -.->|"metrics & logs"| CW["Amazon CloudWatch<br/>Alarms + Dashboard"]
    CW -->|"alarm"| SNS["Amazon SNS<br/>AlertsTopic → e-mail"]
    CW -->|"rollback signal"| CD["AWS CodeDeploy<br/>Canary10Percent5Minutes"]
    CD -->|"shifts traffic on alias 'live'"| L1
    EB["Amazon EventBridge<br/>CodeDeploy state changes"] --> SNS
```

> A pre-rendered PNG of the architecture is also available at `docs/diagrams/architecture.png`.

![Architecture](docs/diagrams/architecture.png)

### 2. Request / data flow

```mermaid
sequenceDiagram
    actor S as Student
    actor A as Admin
    participant UI as React SPA (S3)
    participant Cog as Amazon Cognito
    participant API as API Gateway
    participant Lam as Lambda (alias: live)
    participant DB as DynamoDB

    S->>UI: Fill in feedback form & submit
    UI->>API: POST /feedback (public)
    API->>Lam: Invoke CreateFeedback
    Lam->>Lam: Zod validation + sanitise
    Lam->>DB: PutItem
    DB-->>Lam: OK
    Lam-->>UI: 201 Created

    A->>UI: Sign in at #/admin/login
    UI->>Cog: Authenticate (SRP)
    Cog-->>UI: ID token (cognito:groups = Admin)
    UI->>API: GET /analytics  (Authorization: Bearer token)
    API->>Cog: Validate JWT (Cognito Authorizer)
    API->>Lam: Invoke GetAnalytics
    Lam->>Lam: requireAdmin() – check Admin group
    Lam->>DB: Query EntityTypeCreatedAtIndex
    DB-->>Lam: Feedback items
    Lam-->>UI: 200 OK (aggregated metrics)
```

### 3. AWS services used

| Service | Purpose |
|---|---|
| **Amazon S3** | Hosts the built React app (HTTPS via S3 REST endpoint; bucket policy denies plain HTTP) and stores pipeline artifacts |
| **Amazon API Gateway** | REST API, Cognito authorizer, throttling, CORS |
| **AWS Lambda (Node.js 22.x)** | Business logic – one function per operation |
| **Amazon DynamoDB** | On-demand NoSQL storage with two GSIs; PITR + deletion protection in prod |
| **Amazon Cognito** | Admin user pool, `Admin` group, JWT issuing |
| **AWS SAM / CloudFormation** | Infrastructure as Code |
| **AWS CodePipeline** | Orchestrates Source → DeployDev → Approval → DeployProd |
| **AWS CodeDeploy** | Canary traffic shifting on Lambda aliases |
| **Amazon CloudWatch** | Dashboard + alarms (rollback triggers) |
| **Amazon SNS / EventBridge** | E-mail alerts, approvals, deployment state notifications |
| **AWS IAM** | Least-privilege roles, GitHub OIDC federation |
| **GitHub Actions** | Build, lint, test, validate, package and trigger the pipeline |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 6, Tailwind CSS 4, React Router 7 (HashRouter), Recharts, Axios, AWS Amplify Auth, Lucide icons |
| Backend | Node.js 22 (ES modules), AWS SDK v3 (`lib-dynamodb`), Zod |
| Database | Amazon DynamoDB (PAY_PER_REQUEST) |
| Auth | Amazon Cognito User Pool + `Admin` group |
| IaC | AWS SAM (`template.yaml`) + CloudFormation (`pipeline.yaml`) |
| CI/CD | GitHub Actions (OIDC) + AWS CodePipeline + CodeDeploy |
| Tests | Node.js built-in test runner (`node --test`) |

---

## Project Structure

```text
CampusPulse/
├── .github/
│   └── workflows/
│       └── cicd.yml                 # GitHub Actions: build → test → package → trigger pipeline → deploy frontend
├── backend/
│   ├── functions/
│   │   ├── createFeedback/index.mjs # POST   /feedback          (public)
│   │   ├── getFeedback/index.mjs    # GET    /feedback, /feedback/{id}   (admin)
│   │   ├── updateFeedback/index.mjs # PUT    /feedback/{id}     (admin)
│   │   ├── deleteFeedback/index.mjs # DELETE /feedback/{id}     (admin)
│   │   └── getAnalytics/index.mjs   # GET    /analytics         (admin)
│   ├── shared/
│   │   ├── auth.js                  # requireAdmin() – Cognito group check
│   │   ├── validation.js            # Zod schemas + sanitizeText()
│   │   ├── dynamodb.js              # DynamoDB document client + table name
│   │   └── response.js              # success() / error() JSON helpers with CORS headers
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/                   # Landing, FeedbackForm, AdminLogin, AdminDashboard,
│   │   │                            # FeedbackManagement, AnalyticsDashboard, Profile
│   │   ├── layouts/                 # PublicLayout, AdminLayout
│   │   ├── components/              # ProtectedRoute, StatCard, ConfirmDialog
│   │   ├── context/                 # AuthContext (Cognito), ToastContext
│   │   ├── services/api.js          # Axios client (attaches Cognito ID token)
│   │   └── App.jsx                  # Routes (HashRouter)
│   ├── .env.example                 # Frontend environment variable template
│   ├── vite.config.js
│   └── package.json
├── infrastructure/
│   ├── template.yaml                # App stack: DynamoDB, Cognito, API GW, Lambdas, CodeDeploy, alarms, dashboard, SNS, S3
│   ├── pipeline.yaml                # Pipeline stack: artifact bucket, CodePipeline, approval SNS, IAM roles
│   ├── samconfig.toml               # SAM deploy profiles (dev / prod)
│   └── policies/                    # IAM policies (GitHub OIDC)
├── tests/
│   ├── unit/                        # auth, validation and analytics unit tests
│   └── integration/
├── docs/                            # architecture, canary guide, CI/CD guide, deployment guide, viva Q&A
├── buildspec.yml                    # (reference) CodeBuild-style build spec
└── README.md
```

---

##  API Reference

Base URL: `https://<api-id>.execute-api.ap-south-1.amazonaws.com/<env>` (`env` = `dev` or `prod`; see the `ApiBaseUrl` stack output).

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/feedback` |  Public | Submit new feedback |
| `GET` | `/feedback` |  Admin | List feedback (newest first). Query: `limit` (1–100, default 20), `nextToken`, `subject` |
| `GET` | `/feedback/{id}` |  Admin | Get one feedback item |
| `PUT` | `/feedback/{id}` | Admin | Update `subject`, `faculty`, `rating`, `comments` |
| `DELETE` | `/feedback/{id}` |  Admin | Delete feedback |
| `GET` | `/analytics` |  Admin | Total, average rating, rating distribution, stats per subject and per faculty |

 = header `Authorization: Bearer <Cognito ID token>` **and** membership in the Cognito `Admin` group.

**Example – create feedback**

```bash
curl -X POST "$API_URL/feedback" \
  -H "Content-Type: application/json" \
  -d '{
        "subject": "Cloud Computing",
        "faculty": "Dr. Sharma",
        "rating": 5,
        "comments": "Excellent labs and very clear explanations.",
        "studentId": "S12345"
      }'
```

**Response envelope**

```json
{ "success": true, "data": { "feedbackId": "…", "rating": 5, "createdAt": "…" } }
{ "success": false, "message": "Validation failed", "details": { "rating": ["Rating must be between 1 and 5"] } }
```

**Validation rules (Zod)** – `subject` 2–120 chars · `faculty` 2–120 chars · `rating` integer 1–5 · `comments` 10–1000 chars · `studentId` optional, ≤ 64 chars.

**Status codes** – `200` OK · `201` Created · `400` Validation error · `401` Missing/invalid token · `403` Not an Admin · `404` Not found · `500` Internal error.

### Frontend routes (hash routing)

| Route | Access | Page |
|---|---|---|
| `#/` | Public | Landing page |
| `#/feedback` | Public | Feedback form |
| `#/admin/login` | Public | Admin sign-in |
| `#/admin/dashboard` |  Admin | Overview stats |
| `#/admin/feedback` |  Admin | Manage (view / edit / delete) feedback |
| `#/admin/analytics` |  Admin | Charts & analytics |
| `#/admin/profile` |  Admin | Admin profile |

---

##  Data Model

**Table:** `CampusPulseFeedback-<env>` · billing: `PAY_PER_REQUEST`

| Attribute | Type | Notes |
|---|---|---|
| `feedbackId` | String | **Partition key** (UUID) |
| `entityType` | String | Constant `FEEDBACK` – GSI partition key |
| `subject` | String | GSI partition key |
| `faculty` | String | |
| `rating` | Number | 1–5 |
| `comments` | String | Sanitised (`<` `>` stripped) |
| `studentId` | String | Optional |
| `createdAt` / `updatedAt` | String | ISO-8601 timestamps |

| Index | Keys | Used for |
|---|---|---|
| `EntityTypeCreatedAtIndex` | `entityType` + `createdAt` | Newest-first listing & analytics |
| `SubjectCreatedAtIndex` | `subject` + `createdAt` | Filter by subject |

Production table additionally has **point-in-time recovery** and **deletion protection** enabled.

---

##  CI/CD Pipeline

```mermaid
flowchart LR
    Dev[" git push to main"] --> GHA

    subgraph GHA["GitHub Actions  (OIDC → IAM role, no stored keys)"]
        direction TB
        A1["Install deps"] --> A2["Backend unit tests"]
        A2 --> A3["Frontend lint"]
        A3 --> A4["sam validate"]
        A4 --> A5["sam build + sam package"]
        A5 --> A6["Upload release zip to S3"]
    end

    GHA -->|"start-pipeline-execution"| CP

    subgraph CP["AWS CodePipeline"]
        direction TB
        P1["Source<br/>(S3 release zip)"] --> P2["DeployDev<br/>(CloudFormation: campuspulse-dev)"]
        P2 --> P3{{"ProductionApproval<br/>(manual · SNS e-mail)"}}
        P3 --> P4["DeployProd<br/>(CloudFormation: campuspulse-prod)<br/>+ CodeDeploy canary"]
    end

    CP -->|"pipeline Succeeded"| FE["GitHub Actions: build React<br/>with stack outputs → s3 sync<br/>(dev + prod buckets)"]
```

**Stage-by-stage**

| # | Where | Step | What happens |
|---|---|---|---|
| 1 | GitHub Actions | Checkout, Node 22, SAM CLI | Prepares the runner |
| 2 | GitHub Actions | Configure AWS credentials | Assumes IAM role via **OIDC** (`AWS_ROLE_ARN` secret) – no access keys |
| 3 | GitHub Actions | `npm ci` + `npm test` (backend) | Unit tests must pass |
| 4 | GitHub Actions | `npm ci` + `npm run lint` (frontend) | ESLint must pass |
| 5 | GitHub Actions | `sam validate` → `sam build` → `sam package` | Produces `packaged.yaml` |
| 6 | GitHub Actions | Upload `releases/campuspulse-release.zip` | Artifact bucket is read from the `campuspulse-pipeline` stack output |
| 7 | CodePipeline | **Source** | Picks up the release zip from S3 |
| 8 | CodePipeline | **DeployDev** | CloudFormation `CREATE_UPDATE` of `campuspulse-dev` |
| 9 | CodePipeline | **ProductionApproval** | Manual approval; SNS e-mail with approve link |
| 10 | CodePipeline | **DeployProd** | CloudFormation `CREATE_UPDATE` of `campuspulse-prod` → CodeDeploy **canary** |
| 11 | GitHub Actions | **Deploy Frontend** | Reads stack outputs, writes `.env.production`, builds Vite app, `aws s3 sync` to the dev and prod buckets |

The workflow runs on every push to `main` and can also be started manually (`workflow_dispatch`).

---

##  Canary Deployment & Auto-Rollback

Every Lambda uses:

```yaml
AutoPublishAlias: live
DeploymentPreference:
  Enabled: !If [IsProd, true, false]     # canary only in prod
  Type: Canary10Percent5Minutes
  Alarms:
    - <Function>ErrorAlarm                # errors on the 'live' alias
    - <Function>NewVersionErrorAlarm      # errors of the NEW version only
```

```mermaid
sequenceDiagram
    participant CP as CodePipeline / CloudFormation
    participant CD as AWS CodeDeploy
    participant Alias as Lambda alias "live"
    participant CW as CloudWatch Alarms
    participant SNS as Amazon SNS

    CP->>CD: Deploy new Lambda version (v2)
    CD->>Alias: Shift 10% traffic → v2 (90% stays on v1)
    Note over CD,CW: Monitor for 5 minutes
    alt Healthy (0 errors)
        CW-->>CD: OK
        CD->>Alias: Shift remaining 90% → v2 (100%)
        CD-->>SNS: Deployment SUCCESS e-mail
    else Unhealthy (errors ≥ 1)
        CW-->>CD: ALARM
        CW->>SNS: Alarm e-mail
        CD->>Alias: Roll back 100% → v1
        CD-->>SNS: Deployment FAILURE / STOP e-mail
    end
```

### Quick demo script

1. **Baseline** – open the website, submit a feedback entry, see it in the admin dashboard.
2. **Healthy canary** – change something small (e.g. bump `RELEASE_VERSION` in `template.yaml` or add a log line), push to `main`, approve in CodePipeline. In **CodeDeploy → Deployments** watch `10% → 100%`.
3. **Failed canary (rollback)** – deliberately `throw new Error('demo')` in `createFeedback/index.mjs`, push, approve, then call `POST /feedback` during the 5-minute window. The alarm fires, CodeDeploy rolls traffic back to the previous version and an SNS e-mail is sent.
4. **Evidence** – CodeDeploy deployment page, CloudWatch dashboard (per-version invocation widget), received e-mails.

Details: [`docs/canary-deployment.md`](docs/canary-deployment.md)

---

##  Monitoring & Notifications

- **CloudWatch dashboard** `CampusPulse-<env>` – Lambda invocations & errors, per-version canary traffic, API requests / 4XX / 5XX, API latency, DynamoDB capacity & throttles, rollback-alarm states.
- **11 alarms per environment** – 5 functions × 2 (alias errors + newest-version errors) + API Gateway 5XX.
- **SNS** – alarms, CodeDeploy state changes (via EventBridge, prod) and pipeline approval / stage-change e-mails.
-  E-mails are only sent if you pass `AlertEmail` **and** click *Confirm subscription* in the first AWS e-mail.

---

## Getting Started – Run Locally

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | 22.x |
| npm | 10+ |
| AWS CLI | v2 (for deployment) |
| AWS SAM CLI | latest (for deployment) |
| Git | any |

### 1. Clone

```bash
git clone https://github.com/Sharmarjun25/CampusPulse.git
cd CampusPulse
```

### 2. Backend – install & run unit tests

```bash
cd backend
npm ci
npm test
cd ..
```

### 3. Frontend – configure & start

```bash
cd frontend
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Edit `frontend/.env` with the values from your deployed stack outputs:

```env
VITE_API_BASE_URL=https://<api-id>.execute-api.ap-south-1.amazonaws.com/dev
VITE_AWS_REGION=ap-south-1
VITE_COGNITO_USER_POOL_ID=ap-south-1_XXXXXXXXX
VITE_COGNITO_CLIENT_ID=XXXXXXXXXXXXXXXXXXXXXXXXXX
```

```bash
npm ci
npm run dev                 # http://localhost:5173
```

> The dev stack allows `ALLOWED_ORIGIN = *`, so the local app can call the deployed dev API.

Other frontend scripts: `npm run build` (production build), `npm run lint`, `npm run preview`.

---

## ☁️ Deployment – Execution Steps

You can deploy in two ways. **Option A (recommended)** uses the full CI/CD pipeline; **Option B** is a quick manual SAM deployment.

### Option A – Full CI/CD (GitHub Actions + CodePipeline)

**Step 1 – Set up GitHub → AWS trust (OIDC), once**

1. In IAM, add an **OIDC identity provider**: URL `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`.
2. Create an IAM **role** for GitHub Actions whose trust policy is restricted to this repo and the `main` branch (`repo:Sharmarjun25/CampusPulse:ref:refs/heads/main`).
3. Give the role permission to: read the `campuspulse-pipeline` stack outputs (`cloudformation:DescribeStacks`), read/write the pipeline artifact bucket, start & read the pipeline (`codepipeline:StartPipelineExecution`, `ListPipelineExecutions`, `GetPipelineExecution`), read the `campuspulse-dev/prod` stacks, and sync to the two frontend buckets.
4. Copy the role ARN.

**Step 2 – Deploy the pipeline stack** (replace the e-mail)

```bash
aws cloudformation deploy \
  --template-file infrastructure/pipeline.yaml \
  --stack-name campuspulse-pipeline \
  --capabilities CAPABILITY_IAM CAPABILITY_NAMED_IAM \
  --parameter-overrides AlertEmail=you@example.com \
  --region ap-south-1
```

**Step 3 – Add the GitHub secret**

Repository → *Settings → Secrets and variables → Actions → New repository secret*
Name: `AWS_ROLE_ARN` · Value: the role ARN from Step 1.

**Step 4 – Push to `main`**

```bash
git add .
git commit -m "Deploy CampusPulse"
git push origin main
```

GitHub Actions builds/tests/packages and starts CodePipeline.

**Step 5 – Approve production**

AWS Console → **CodePipeline → CampusPulse-CICD-Pipeline → ProductionApproval → Review → Approve** (or use the link in the SNS e-mail).

**Step 6 – Confirm the SNS subscription** e-mails (alerts + approvals).

**Step 7 – Open the app**

CloudFormation → stack `campuspulse-prod` → **Outputs**:

| Output | Meaning |
|---|---|
| `FrontendHttpsUrl` | 🌐 Website URL |
| `ApiBaseUrl` | REST API base URL |
| `UserPoolId` / `UserPoolClientId` | Cognito IDs |
| `DashboardUrl` | CloudWatch dashboard |
| `AlertsTopicArn` | SNS topic |

**Step 8 – Create the admin user** → see [next section](#-create-the-admin-user).

### Option B – Manual deployment with SAM

```bash
# Build
sam build --template infrastructure/template.yaml

# Deploy DEV
sam deploy --config-file infrastructure/samconfig.toml --config-env dev

# Deploy PROD (canary enabled) with e-mail alerts
sam deploy --config-file infrastructure/samconfig.toml --config-env prod \
  --parameter-overrides Environment=prod AlertEmail=you@example.com
```

Then build and upload the frontend:

```bash
cd frontend
# create .env.production with the stack outputs (see "Frontend – configure & start")
npm ci
npm run build
aws s3 sync dist/ s3://<FrontendBucketName>/ --delete --region ap-south-1
```

---

## 👤 Create the Admin User

Admins are never hard-coded. Create the first one with the AWS CLI (replace the placeholders):

```bash
# 1. Create the user
aws cognito-idp admin-create-user \
  --user-pool-id <USER_POOL_ID> \
  --username admin@university.edu \
  --user-attributes Name=email,Value=admin@university.edu Name=email_verified,Value=true \
  --region ap-south-1

# 2. Set a permanent password
aws cognito-idp admin-set-user-password \
  --user-pool-id <USER_POOL_ID> \
  --username admin@university.edu \
  --password "<STRONG_PASSWORD>" \
  --permanent \
  --region ap-south-1

# 3. Add the user to the Admin group
aws cognito-idp admin-add-user-to-group \
  --user-pool-id <USER_POOL_ID> \
  --username admin@university.edu \
  --group-name Admin \
  --region ap-south-1
```

Password policy: min 8 characters, upper + lower case, number. Then sign in at `<FrontendHttpsUrl>#/admin/login`.

---

## 🧪 Testing

| Type | Command | Covers |
|---|---|---|
| Unit | `cd backend && npm test` | `requireAdmin` auth logic, Zod validation / sanitisation, analytics aggregation |
| Integration | `cd backend && npm run test:integration` | (folder reserved for API tests) |
| Lint | `cd frontend && npm run lint` | ESLint (runs in CI) |
| Template | `sam validate --template-file infrastructure/template.yaml` | SAM / CloudFormation syntax (runs in CI) |

Manual smoke test:

```bash
# public – should return 201
curl -i -X POST "$API_URL/feedback" -H "Content-Type: application/json" \
  -d '{"subject":"DevOps","faculty":"Prof. Rao","rating":4,"comments":"Great practical sessions!"}'

# admin route without token – should return 401
curl -i "$API_URL/feedback"
```

---

## 🔐 Security

- **No long-lived AWS keys** – GitHub Actions authenticates through OIDC with a role pinned to this repo/branch.
- **Two-layer admin authorisation** – API Gateway Cognito authorizer + `requireAdmin()` check of the `Admin` group inside each admin Lambda.
- **Least-privilege Lambda roles** – SAM policy templates (`DynamoDBReadPolicy`, `DynamoDBWritePolicy`, `DynamoDBCrudPolicy`) scoped to the single table.
- **Input validation & sanitisation** – Zod schemas reject bad input with `400`; `<` and `>` are stripped from text fields.
- **Abuse protection** – API Gateway throttling: 50 req/s, burst 100.
- **Restricted CORS** – prod accepts only the website origin; dev allows `*` for local development.
- **Encryption** – TLS everywhere (bucket policy denies `aws:SecureTransport = false`), DynamoDB encryption at rest, S3 SSE-S3.
- **Secrets** – none in the repo; `.env` files are git-ignored.

**Known limitations** – the frontend bucket is public-read because CloudFront/OAC was not used; there is no custom domain, WAF or CDN cache; the CloudFormation execution role uses service-level wildcards; single-region deployment.

---

## 🏛️ Well-Architected Mapping

| Pillar | How CampusPulse addresses it |
|---|---|
| **Operational Excellence** | 100 % IaC, automated pipeline, small reversible canary releases, dashboards, runbooks in `docs/` |
| **Security** | Cognito + group check, OIDC, least privilege, validation, HTTPS-only, throttling |
| **Reliability** | Managed multi-AZ services, canary + automatic rollback, DynamoDB PITR & deletion protection (prod) |
| **Performance Efficiency** | Serverless auto-scaling, on-demand DynamoDB, GSIs designed for access patterns, paginated queries |
| **Cost Optimization** | Pay-per-request everywhere, no EC2 / NAT, free-tier friendly |
| **Sustainability** | No idle compute; resources scale to zero |

---

## 💰 Cost & Cleanup

The stack is built to stay within or near the AWS Free Tier (Lambda, API Gateway, DynamoDB on-demand, Cognito, S3 – no EC2, no NAT Gateway).

**Delete everything after the demo** (empty buckets first, otherwise stack deletion fails):

```bash
# Frontend buckets
aws s3 rm s3://campuspulse-frontend-dev-<ACCOUNT_ID>  --recursive
aws s3 rm s3://campuspulse-frontend-prod-<ACCOUNT_ID> --recursive

# Pipeline artifact bucket (versioned – remove all versions or use the console "Empty" button)
aws s3 rm s3://campuspulse-pipeline-artifacts-<ACCOUNT_ID>-ap-south-1 --recursive

# Stacks
aws cloudformation delete-stack --stack-name campuspulse-dev  --region ap-south-1
aws cloudformation delete-stack --stack-name campuspulse-prod --region ap-south-1
aws cloudformation delete-stack --stack-name campuspulse-pipeline --region ap-south-1
```

> The prod DynamoDB table has **deletion protection** on – disable it (console or `aws dynamodb update-table --table-name CampusPulseFeedback-prod --no-deletion-protection-enabled`) before deleting `campuspulse-prod`.

---

## 🛠️ Troubleshooting

| Problem | Likely cause / fix |
|---|---|
| Admin API returns `401` | Missing/expired token – sign in again; the web app sends `Authorization: Bearer <idToken>` |
| Admin API returns `403` | User is not in the Cognito `Admin` group – run `admin-add-user-to-group` |
| CORS error in browser (prod) | Calling prod API from an origin other than the prod website URL |
| No alarm / approval e-mails | `AlertEmail` was empty, or the SNS subscription was not confirmed |
| Workflow fails at "Get Artifact Bucket" | Pipeline stack `campuspulse-pipeline` not deployed yet |
| Workflow fails at "Configure AWS Credentials" | Wrong `AWS_ROLE_ARN` secret or OIDC trust policy does not match repo/branch |
| Blank page / 404 on refresh | Use hash URLs (`#/admin/login`); the SPA uses `HashRouter` for plain S3 hosting |
| Stack delete fails | S3 buckets not empty, or prod table deletion protection still enabled |

---

## 📚 Documentation Index

- [Architecture & data-flow diagrams](docs/architecture.md)
- [Canary deployment & evaluation demo](docs/canary-deployment.md)
- [CI/CD pipeline guide](docs/ci-cd-guide.md)
- [Deployment, Cognito admin & cleanup guide](docs/deployment-guide.md)
- [Technical viva questions & answers](docs/viva-questions.md)

---

<div align="center">

Made with ☁️ and ❤️ for DevOps Engineering · **CampusPulse – UC06**

</div>
