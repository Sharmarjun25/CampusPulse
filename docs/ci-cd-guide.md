# CI/CD Pipeline Guide

## Pipeline Flow

```mermaid
flowchart LR
    GH[GitHub Push] --> CC[AWS CodeConnections]
    CC --> CP[AWS CodePipeline]
    CP --> CB[AWS CodeBuild: npm test + sam build + vite build]
    CB --> DEV[Deploy Dev Stack]
    DEV --> APR[Manual Approval]
    APR --> PROD[Deploy Prod Stack + CodeDeploy Canary]
```

## Setup Steps

1. Create a GitHub connection in **AWS Console → Developer Tools → Connections** and authorize your GitHub account.
2. Deploy `infrastructure/pipeline.yaml`:
   ```powershell
   aws cloudformation deploy `
     --template-file infrastructure/pipeline.yaml `
     --stack-name campuspulse-pipeline `
     --capabilities CAPABILITY_IAM `
     --parameter-overrides `
       GitHubConnectionArn=<YOUR_CONNECTION_ARN> `
       GitHubRepo=<owner/CampusPulse> `
       GitHubBranch=main
   ```
3. Push to `main` to trigger the pipeline automatically.

