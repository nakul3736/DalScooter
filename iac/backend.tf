terraform {
  backend "s3" {
    bucket         = "dalscooter-terraform-state-b01025608"  # Replace with your pre-created bucket name
    key            = "dev/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    use_lockfile   = false  # Disable locking for individual dev work
  }
}