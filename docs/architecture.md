# CampusPulse Architecture

## 1. AWS Architecture Diagram

```mermaid
flowchart TB
    Student[Student Browser] -->|HTTP| S3[Amazon S3 Static Website]
    Admin[Admin Browser] -->|HTTP| S3
    Admin --> Cognito[Amazon Cognito User Pool + Admin Group]
    Student -->|POST /feedback| APIGW[Amazon API Gateway REST API]
    Admin -->|GET/PUT/DELETE /feedback, GET /analytics + JWT| APIGW
    APIGW -->|Cognito Authorizer| Cognito
    APIGW --> L1[CreateFeedback Lambda]
    APIGW --> L2[GetFeedback Lambda]
    APIGW --> L3[UpdateFeedback Lambda]
    APIGW --> L4[DeleteFeedback Lambda]
    APIGW --> L5[GetAnalytics Lambda]
    L1 --> DDB[(Amazon DynamoDB FeedbackTable)]
    L2 --> DDB
    L3 --> DDB
    L4 --> DDB
    L5 --> DDB
    L1 -.->|Metrics & Logs| CW[Amazon CloudWatch Alarms & Dashboard]
    CW -->|Alarm Triggered| SNS[Amazon SNS AlertsTopic]
    CW -->|Rollback Signal| CD[AWS CodeDeploy Canary10Percent5Minutes]
```

## 2. Application Data Flow

```mermaid
sequenceDiagram
    actor S as Student
    actor A as Admin
    participant UI as React SPA (S3 Website - HTTP)
    participant Cog as Amazon Cognito
    participant API as API Gateway
    participant Lam as AWS Lambda (live alias)
    participant DB as DynamoDB

    S->>UI: Fill feedback form & submit
    UI->>API: POST /feedback (public)
    API->>Lam: Invoke CreateFeedback
    Lam->>DB: PutItem (feedbackId, subject, faculty, rating, comments)
    DB-->>Lam: 200 OK
    Lam-->>UI: 201 Created

    A->>UI: Sign in on /admin/login
    UI->>Cog: Authenticate (SRP)
    Cog-->>UI: ID Token (cognito:groups: ["Admin"])
    UI->>API: GET /analytics (Authorization: Bearer <token>)
    API->>Cog: Validate JWT
    API->>Lam: Invoke GetAnalytics
    Lam->>Lam: Verify cognito:groups includes "Admin"
    Lam->>DB: Query EntityTypeCreatedAtIndex
    DB-->>Lam: Feedback items
    Lam-->>UI: 200 OK (aggregated metrics)
```

## 3. AWS Services Used

| Service | Purpose in CampusPulse |
|---|---|
| **Amazon S3** | Stores and serves the built React `dist/` static assets via S3 Static Website Hosting (HTTP). |
| **Amazon API Gateway** | Exposes REST endpoints and enforces Cognito JWT authorization on admin routes. |
| **AWS Lambda (Node.js 22.x)** | Runs serverless business logic for CRUD and analytics. |
| **Amazon DynamoDB** | NoSQL database storing feedback with GSIs for date-ordered and subject-ordered queries. |
| **Amazon Cognito** | Manages administrator authentication and the `Admin` user group. |
| **AWS SAM & CloudFormation** | Defines all infrastructure reproducibly as code. |
| **AWS IAM** | Enforces least-privilege permissions per Lambda function. |
| **AWS CodeConnections** | Connects GitHub repository to AWS CodePipeline securely. |
| **AWS CodePipeline** | Orchestrates Source → Build/Test → Dev → Manual Approval → Prod. |
| **AWS CodeBuild** | Runs unit tests, SAM validation/build, and React build. |
| **AWS CodeDeploy** | Executes `Canary10Percent5Minutes` traffic shifting on Lambda aliases. |
| **Amazon CloudWatch** | Collects logs, metrics, dashboard widgets, and rollback alarms. |
| **Amazon SNS** | Sends email alerts on deployment alarms or rollbacks. |

