terraform {
  backend "s3" {
    bucket         = "dalscooter-terraform-state-b01024958"  # Replace with your pre-created bucket name
    key            = "dev/terraform.tfstate"
    region         = "us-east-2"
    encrypt        = true
    use_lockfile   = false  # Disable locking for individual dev work
  }
}