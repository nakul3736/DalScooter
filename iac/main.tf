provider "aws" {
  region = var.aws_region
}

provider "google" {
  project = var.gcp_project_id
  region  = var.gcp_region
  credentials = file("../gcp-service-account-key.json")
}

module "secrets_manager" {
  source    = "./modules/secrets_manager"
  secret_name = "dalscooter-gcp-credentials-${var.resource_suffix}"
  secret_value = file("../gcp-service-account-key.json")  # Replace with your key path for initial setup
  suffix    = var.resource_suffix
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

module "dialogflow" {
  source         = "./modules/dialogflow"
  gcp_project_id = var.gcp_project_id
  suffix         = var.resource_suffix
  webhook_url    = module.api_gateway.invoke_url
}

module "lambda_chatbot" {
  source              = "./lambda_functions/chatbot"
  suffix              = var.resource_suffix
  secrets_manager_arn = module.secrets_manager.secret_arn
  gcp_project_id      = var.gcp_project_id
}

module "api_gateway" {
  source     = "./modules/api_gateway"
  suffix     = var.resource_suffix
  lambda_arn = module.lambda_chatbot.lambda_arn
  stage_name = "dev"
  aws_region = var.aws_region
  depends_on = [module.lambda_chatbot]
}