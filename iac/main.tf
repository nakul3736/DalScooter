provider "aws" {
  region = var.aws_region
  profile = "default"
}

module "vpc" {
  source    = "./modules/vpc"
  cidr_block = "10.0.0.0/16"
  az_count  = 2
  suffix    = var.resource_suffix
}

module "dynamodb" {
  source    = "./modules/dynamodb"
  tables = {
    users    = { hash_key = "user_id", attribute_type = "S" }
    bookings = { hash_key = "booking_ref", attribute_type = "S" }
    feedback = { hash_key = "feedback_id", attribute_type = "S" }
  }
  suffix    = var.resource_suffix
  depends_on = [module.vpc]
}

module "cognito" {
  source          = "./modules/cognito"
  user_pool_name  = "dalscooter-user-pool-basic"
}
