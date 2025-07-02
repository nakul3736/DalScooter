# DALScooter IaC Setup

This directory contains the Infrastructure as Code (IaC) setup for the DALScooter project using Terraform. Follow these steps to set up your development environment in your individual AWS account.

## Prerequisites
- AWS CLI configured with your AWS credentials.
- Terraform installed (version 1.0 or later).
- Git cloned repo: `git clone <repo-url>`

## Setup Instructions

1. **Manually Create S3 Bucket**
   - In your AWS account, create an S3 bucket with a unique name using your student ID (e.g., `dalscooter-terraform-state-b01025608`).
   - Enable versioning and default encryption (AES-256) in the bucket settings.
   - Note the bucket name for later use.

2. **Navigate to the IaC Directory**
   - Change to the `/iac/` directory:
   
3. **Configure Variables**
- Open `/iac/environments/dev/terraform.tfvars` and set your student ID:
- Replace `your-student-id` with your unique student ID.

4. **Update Backend Configuration**
- Open `/iac/backend.tf` and replace the bucket name with the one you created (e.g., `dalscooter-terraform-state-b01025608`) before proceeding. Use the following code:
```hcl
terraform {
  backend "s3" {
    bucket         = "dalscooter-terraform-state-your-student-id"  # Replace with your pre-created bucket name
    key            = "dev/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    use_lockfile   = false  # Disable locking for individual dev work
  }
}
```

5. **Run below commands to initialize Terraform**
- terraform init
- terraform apply -var-file="environments/dev/terraform.tfvars"
