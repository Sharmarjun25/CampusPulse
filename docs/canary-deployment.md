# Canary Deployment Guide (`Canary10Percent5Minutes`)

## How It Works

Each Lambda function in `infrastructure/template.yaml` uses:
- `AutoPublishAlias: live`
- `DeploymentPreference: Type: Canary10Percent5Minutes`
- `Alarms:` linked to CloudWatch Error Alarms

```mermaid
sequenceDiagram
    participant CP as CodePipeline / SAM
    participant CD as AWS CodeDeploy
    participant Alias as Lambda Alias (live)
    participant CW as CloudWatch Alarm
    participant SNS as Amazon SNS

    CP->>CD: Deploy Lambda Version 2
    CD->>Alias: Shift 10% traffic to V2 (90% stays on V1)
    Note over CD,CW: Monitor for 5 minutes
    alt Healthy (0 Errors)
        CW-->>CD: OK
        CD->>Alias: Shift 100% traffic to V2
    else Unhealthy (Errors >= 1)
        CW-->>CD: ALARM
        CW->>SNS: Send Rollback Notification
        CD->>Alias: Roll back 100% traffic to V1
    end
```

## Live Evaluation Demo Script

1. **Show Baseline:** Open the S3 Static Website URL (`FrontendWebsiteUrl`), submit a student feedback entry, and show it in the Admin Dashboard.
2. **Trigger Canary Release:** Make a small code change (e.g., add a response header or log message in `createFeedback/index.mjs`), commit, and push to `main`.
3. **Observe Pipeline:** In AWS CodePipeline, show `Source` → `BuildAndTest` → `DeployDev` → `ManualApproval` → `DeployProd`.
4. **Observe Traffic Shifting:** Open **AWS CodeDeploy → Deployments** to show `10%` traffic routed to Version 2 and `90%` to Version 1 for 5 minutes.
5. **Demonstrate Automatic Rollback (Optional):** Intentionally throw an error in `createFeedback`, deploy, hit `POST /feedback` once to trip `CreateFeedbackErrorAlarm`, and show CodeDeploy automatically rolling traffic back to Version 1 and sending an SNS email.

