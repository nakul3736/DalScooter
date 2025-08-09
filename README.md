<div align="center">

# DALScooter — Smart Scooter Rental Platform

</div>

---

## Overview

DALScooter is a cloud-native scooter rental platform built with a serverless backend on AWS and a React frontend. It enables customers to browse and book scooters, franchise owners to manage fleets and engage with customers, and includes an intelligent chatbot powered by Google Dialogflow CX.

## Architecture

![DALScooter Architecture](./architecture%20diagram.png)

### High-level components
- API and Compute: AWS API Gateway + AWS Lambda (REST endpoints for bikes, bookings, feedback, messaging)
- Data: Amazon DynamoDB tables (`users`, `bikes`, `bookings`, `feedback`, `chat_log`, `conversation_table`, `user_notifications`)
- Auth: Amazon Cognito (User Pool + custom auth challenges)
- Messaging/Async: Amazon SQS queues (`booking-request-queue`, `incoming-messages-queue`)
- Chatbot: Google Dialogflow CX integrated via webhook Lambdas
- Frontend: React app, containerized and deployed to AWS ECS Fargate behind an Application Load Balancer
- IaC: Terraform (AWS + GCP resources)

## Repository structure

```
.
├─ frontend/                 # React app (Create React App), Amplify Auth, Nginx container
├─ iac/                      # Terraform for backend, data, auth, chatbot, analytics
├─ aws-fargate-frontend/     # Terraform for ECS Fargate + ALB + ECR deployment of frontend
├─ architecture diagram.png  # Architecture diagram embedded above
└─ gcp-service-account-key.json  # GCP key (use Secrets Manager instead for production)
```

## Tech stack

- Frontend: React, React Router, AWS Amplify UI, Bootstrap (Tailwind toolchain present), Nginx
- Backend: AWS Lambda, API Gateway, DynamoDB, SQS, Cognito
- Chatbot: Google Dialogflow CX
- Deployment: Docker, ECS Fargate (frontend)
- IaC: Terraform (AWS + Google providers)

## Features

- Customer
  - Sign up/sign in with Cognito
  - Browse scooters and availability, book/cancel bookings, view access codes
  - Submit and view bike reviews
  - Conversational support via chatbot
- Franchise Owner
  - CRUD for bikes, view bookings
  - Engage with users via messaging
- Platform
  - Notifications service
  - SQS-based booking workflow
  - Analytics export scaffolding

## Prerequisites

- Node.js 18+ and npm
- Docker (for container builds)
- AWS CLI v2 with an AWS account
- Terraform >= 1.0
- GCP Project with Dialogflow CX; a service account JSON key with required permissions

## Backend infrastructure (Terraform in `iac/`)

1) Create an S3 bucket for Terraform state (unique name per developer/account) with versioning and default encryption enabled.

2) Configure backend state in `iac/backend.tf` by updating the `bucket` value to your bucket name.

3) Provide environment-specific variables in `iac/environments/dev/terraform.tfvars` (create if it does not exist). Example:

```hcl
resource_suffix     = "b01XXXXXX"        # used to suffix resource names
bucket_name_suffix  = "b01XXXXXX"        # used if any bucket names are derived
gcp_project_id      = "your-gcp-project"
gcp_region          = "us-central1"
```

4) Provide GCP credentials for Dialogflow CX:
- Recommended: Store the JSON in AWS Secrets Manager with name `dalscooter-gcp-credentials`.
  - CLI example:
    ```bash
    aws secretsmanager create-secret \
      --name dalscooter-gcp-credentials \
      --secret-string file://gcp-service-account-key.json
    ```
- Additionally, the Google provider in Terraform references `../gcp-service-account-key.json`. Ensure this file exists at the repository root for local development, or adjust the provider if exclusively using Secrets Manager.

5) Initialize and apply Terraform:

```bash
cd iac
terraform init
terraform apply -var-file="environments/dev/terraform.tfvars"
```

Important outputs:
- `invoke_url` — Base URL for the API Gateway (use as `REACT_APP_API_URL`)
- `cognito_config` — Contains `user_pool_id`, `user_pool_client_id`, and `region`

## Frontend (React app in `frontend/`)

### Environment variables
Create `frontend/.env` with the following (values from Terraform outputs):

```
REACT_APP_API_URL=https://<api-id>.execute-api.<region>.amazonaws.com/dev
REACT_APP_AWS_REGION=<cognito-config.region>
REACT_APP_USER_POOL_ID=<cognito-config.user_pool_id>
REACT_APP_USER_POOL_WEB_CLIENT_ID=<cognito-config.user_pool_client_id>
```

### Local development

```bash
cd frontend
npm ci
npm start
```

The app runs at http://localhost:3000 and talks to the API Gateway specified by `REACT_APP_API_URL`.

### Build and run with Docker (locally)

```bash
cd frontend
docker build -t dalscooter-frontend:local .
docker run --rm -p 8080:80 --env-file .env dalscooter-frontend:local
# Open http://localhost:8080
```

## Frontend deployment on AWS Fargate (`aws-fargate-frontend/`)

This module provisions: VPC (public subnets), ALB + target group + listener, ECS cluster, task definition, service, CloudWatch logs, and an ECR repository.

1) Build and push the frontend image to ECR

```bash
AWS_REGION=us-east-1
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_REPO=dalscooter-frontend-repo    # or set to match aws-fargate-frontend/variables.tf
IMAGE_TAG=latest                      # or a version tag

aws ecr get-login-password --region $AWS_REGION | \
  docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

cd frontend
docker build -t $ECR_REPO:$IMAGE_TAG .
docker tag $ECR_REPO:$IMAGE_TAG $ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO:$IMAGE_TAG
aws ecr create-repository --repository-name $ECR_REPO || true
docker push $ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO:$IMAGE_TAG
```

2) Deploy or update the Fargate stack with Terraform

```bash
cd aws-fargate-frontend
terraform init
terraform apply \
  -var "aws_region=$AWS_REGION" \
  -var "ecr_repository_name=$ECR_REPO" \
  -var "image_tag=$IMAGE_TAG"
```

On success, the ALB DNS name serves the React app.

## API surface (selected routes)

Base URL: `${REACT_APP_API_URL}`

- Bikes: `GET /bikes`, `POST /bikes`, `PUT /bikes/{bikeId}`, `DELETE /bikes/{bikeId}`, `GET /bikes/{bikeId}`
- Bookings: `POST /bookings`, `GET /bookings`, `DELETE /bookings/{bookingId}`, `GET /bookings/reference/{reference}`
- Access codes: `GET /bookings/{bookingId}/access-code`
- Feedback: `GET /feedback/{bikeId}`, `POST /feedback`
- Messaging: `GET /conversations`, `GET /messages?conversationId=...`, `POST /reply`, `POST /conversations/close`
- Chatbot (frontend): `POST /chatbot`

Most routes require a valid Cognito ID token in the `Authorization: Bearer <token>` header. The frontend obtains tokens through AWS Amplify Auth.

## Security notes

- Do not commit secrets. Use AWS Secrets Manager for the Dialogflow CX service account JSON (`dalscooter-gcp-credentials`).
- The included `gcp-service-account-key.json` is for local development only; avoid storing production keys in the repo.

## Troubleshooting

- 401/403 Unauthorized: Verify Cognito environment variables and that you are signed in.
- 404 from API: Ensure the `REACT_APP_API_URL` points to the correct stage (e.g., `/dev`).
- CORS errors: Confirm API Gateway CORS and CloudFront/ALB settings if applicable.
- Terraform state errors: Confirm the S3 backend bucket exists and your AWS CLI profile has access.

## Contributing

Pull requests are welcome. For substantial changes, open an issue first to discuss the proposed updates. Please ensure CI passes and include relevant tests where applicable.

## Authors and acknowledgments

Team 14 — CSCI5410, Summer 2025. Thanks to course staff and contributors. Google Dialogflow CX and AWS services are used under their respective terms.