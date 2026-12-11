# CampusPulse — 30 Technical Viva Questions & Answers

1. **What is CampusPulse?**
   A serverless student feedback and analytics platform built on AWS using React, API Gateway, Lambda (Node.js 22.x), DynamoDB, Cognito, S3 Static Website Hosting, and CodeDeploy Canary releases.
2. **Why did you choose a serverless architecture?**
   Zero server management, automatic scaling, pay-per-use pricing (ideal for a student project), and built-in high availability.
3. **What is a Canary deployment?**
   A progressive rollout strategy where a small percentage of traffic (e.g., 10%) is routed to the new version while 90% remains on the stable version, monitored by alarms before shifting 100%.
4. **How does `Canary10Percent5Minutes` work in AWS SAM?**
   SAM configures CodeDeploy to shift 10% of traffic to the new Lambda version on the `live` alias, monitor CloudWatch alarms for 5 minutes, and then shift the remaining 90% (or roll back on alarm).
5. **What triggers an automatic rollback?**
   A CloudWatch Alarm (e.g., `Lambda Errors >= 1` within 1 minute) linked to the Lambda `DeploymentPreference.Alarms` list.
6. **Why use Lambda aliases and versions?**
   Lambda versions are immutable snapshots of code/config; aliases (like `live`) are mutable pointers that support weighted traffic shifting between two versions.
7. **How is `POST /feedback` public while `GET /feedback` is protected?**
   In `template.yaml`, `POST /feedback` has no `Authorizer`, whereas admin routes attach `CognitoAuthorizer`.
8. **Why do you check `cognito:groups` in the backend if API Gateway already validates the JWT?**
   Defense in depth: API Gateway verifies *authentication* (valid user), while `requireAdmin()` verifies *authorization* (user belongs to the `Admin` group).
9. **Why DynamoDB instead of RDS?**
   DynamoDB is serverless, scales automatically, requires no VPC/NAT Gateway, and supports `PAY_PER_REQUEST` billing.
10. **Why did you create GSIs (`EntityTypeCreatedAtIndex`, `SubjectCreatedAtIndex`)?**
    To query feedback sorted by `createdAt` or filtered by `subject` efficiently without full table scans.
11. **How does pagination work in `GetFeedback`?**
    DynamoDB `Limit` + `ExclusiveStartKey` encoded as a base64url `nextToken`.
12. **How is the React frontend hosted on S3?**
    Using Amazon S3 Static Website Hosting (`WebsiteConfiguration` with `IndexDocument: index.html` and `ErrorDocument: index.html` for React Router SPA fallback), served over HTTP.
13. **Does S3 Static Website Hosting provide HTTPS directly?**
    No, S3 static website endpoints use HTTP. For HTTPS in production, a CDN like CloudFront or a custom domain with ACM would be placed in front of S3.
14. **How does the React app attach the Cognito token to API calls?**
    An Axios request interceptor calls Amplify's `fetchAuthSession()` and sets `Authorization: Bearer <idToken>`.
15. **What is Zod used for?**
    Runtime schema validation of request bodies in `CreateFeedback` and `UpdateFeedback` to reject invalid ratings or short comments.
16. **How do you prevent XSS in feedback comments?**
    `sanitizeText()` strips `<` and `>` characters and trims whitespace before storing in DynamoDB.
17. **What is AWS SAM?**
    Serverless Application Model—an extension of CloudFormation that simplifies defining Lambdas, API Gateway, DynamoDB, and CodeDeploy Canary preferences.
18. **How do you separate `dev` and `prod` environments?**
    Using the `Environment` parameter (`dev` vs `prod`) in `template.yaml` and separate `samconfig.toml` profiles (`campuspulse-dev`, `campuspulse-prod`).
19. **Why is `DeletionProtectionEnabled` only `true` in `prod`?**
    To protect production data from accidental deletion while allowing easy cleanup of `dev` stacks.
20. **What is AWS CodeConnections?**
    A managed service that securely connects GitHub repositories to AWS CodePipeline without storing personal access tokens in code.
21. **What happens in `buildspec.yml`?**
    Installs dependencies, runs `npm test`, validates and builds the SAM template, packages artifacts to S3, and builds the React `dist/` bundle.
22. **Why is there a Manual Approval stage before `DeployProd`?**
    To ensure a human reviews `dev` test results before triggering a production Canary release.
23. **How does Amazon SNS notify admins?**
    CloudWatch Alarms publish to `AlertsTopic`, which delivers emails to subscribed and confirmed admin addresses.
24. **What CloudWatch metrics are on your dashboard?**
    Lambda `Invocations` & `Errors`, and API Gateway `Count`, `4XXError`, & `5XXError`.
25. **How do you handle CORS in API Gateway and Lambda?**
    Configured in `CampusPulseApi.Cors` in `template.yaml` and returned in `response.js` headers.
26. **What is least-privilege IAM in your template?**
    `GetFeedback` and `GetAnalytics` only get `DynamoDBReadPolicy`; `CreateFeedback` gets `DynamoDBWritePolicy`.
27. **How do you run backend tests locally?**
    `cd backend && npm test` using Node.js's built-in `node:test` runner.
28. **What happens if a student submits a rating of 6?**
    Frontend validation blocks it, and backend Zod validation returns HTTP `400 Bad Request`.
29. **What happens if a non-admin user calls `DELETE /feedback/{id}`?**
    API Gateway / `requireAdmin()` rejects it with HTTP `401` or `403`.
30. **How do you clean up AWS resources to avoid charges?**
    Empty the S3 bucket (`aws s3 rm ... --recursive`) and run `sam delete --stack-name campuspulse-dev`.

