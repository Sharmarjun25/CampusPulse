# CampusPulse

**Serverless Student Feedback & Analytics Platform with Canary Releases**

CampusPulse is a production-style AWS serverless application built for end-semester DevOps Engineering evaluation. Students can submit feedback on subjects, faculty, and campus facilities without mandatory registration, while authenticated administrators can manage feedback and view analytics through a secure dashboard.

## Documentation

- [Architecture & Data Flow Diagrams](docs/architecture.md)
- [Canary Deployment & Evaluation Demo](docs/canary-deployment.md)
- [CI/CD Pipeline Guide](docs/ci-cd-guide.md)
- [Deployment, Cognito Admin & Cleanup Guide](docs/deployment-guide.md)
- [30 Technical Viva Questions & Answers](docs/viva-questions.md)

## Quick Start (Local)

### Frontend
```powershell
cd frontend
npm install
npm run dev
```

### Backend Unit Tests
```powershell
cd backend
npm install
npm test
```

## Implementation Status

- [x] Phase 1: Project initialization and folder structure
- [x] Phase 2: React + Vite + Tailwind CSS + Recharts + Amplify Auth frontend
- [x] Phase 3–4: Node.js 22.x Lambda backend & DynamoDB integration + unit tests (9/9 passing)
- [x] Phase 5–9 & 13–15: AWS SAM infrastructure (`template.yaml`, `samconfig.toml`) with API Gateway, Cognito, Canary10Percent5Minutes, CloudWatch Alarms/Dashboard, SNS, and S3 Static Website Hosting (HTTP)
- [x] Phase 10–12: CI/CD (`buildspec.yml`, `infrastructure/pipeline.yaml`)
- [x] Phase 17: Complete documentation & 30 viva Q&As
