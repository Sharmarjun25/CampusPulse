# Deployment, Cognito Admin Setup & Cleanup Guide

## 1. Deploy Infrastructure with AWS SAM

```powershell
# Build
sam build --template infrastructure/template.yaml

# Deploy Dev
sam deploy --config-file infrastructure/samconfig.toml --config-env dev

# Deploy Prod (with optional SNS email)
sam deploy --config-file infrastructure/samconfig.toml --config-env prod --parameter-overrides Environment=prod AlertEmail=admin@example.com
```

## 2. Create First Cognito Admin User

Never hardcode admin credentials in code. Create the first admin via AWS CLI:

```powershell
# 1. Create user
aws cognito-idp admin-create-user `
  --user-pool-id <USER_POOL_ID> `
  --username admin@university.edu `
  --user-attributes Name=email,Value=admin@university.edu Name=email_verified,Value=true

# 2. Set permanent password
aws cognito-idp admin-set-user-password `
  --user-pool-id <USER_POOL_ID> `
  --username admin@university.edu `
  --password "<STRONG_PASSWORD>" `
  --permanent

# 3. Add user to Admin group
aws cognito-idp admin-add-user-to-group `
  --user-pool-id <USER_POOL_ID> `
  --username admin@university.edu `
  --group-name Admin
```

## 3. Deploy React Frontend to S3 Static Website (HTTP)

> **Note:** S3 static website endpoints serve traffic over **HTTP** (not HTTPS).

```powershell
cd frontend
npm run build
aws s3 sync dist/ s3://<FRONTEND_BUCKET_NAME> --delete --region ap-south-1
```

## 4. Confirm SNS Subscription

If `AlertEmail` was provided, check your inbox for **AWS Notification - Subscription Confirmation** and click **Confirm subscription**.

## 5. Cost Optimization & Cleanup

- **Free-Tier / Low-Cost Design:** Lambda, API Gateway, DynamoDB (`PAY_PER_REQUEST`), Cognito, and S3 have generous free tiers; no EC2 instances or NAT Gateways are used.
- **Cleanup Dev Stack:**
  ```powershell
  aws s3 rm s3://<FRONTEND_BUCKET_NAME> --recursive
  sam delete --stack-name campuspulse-dev
  ```

