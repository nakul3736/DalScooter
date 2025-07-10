provider "aws" {
  region = var.aws_region
  profile = "default"
}

provider "google" {
  project = var.gcp_project_id
  region  = var.gcp_region
  credentials = file("../gcp-service-account-key.json")
}

data "aws_secretsmanager_secret" "gcp_credentials" {
  name = var.secrets_manager_name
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
    dalscooter-user-security = { hash_key = "user_id", attribute_type = "S" }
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

module "lambda_dialogflow_webhook" {
  source              = "./lambda_functions/dialogflow_webhook"
  suffix              = var.resource_suffix
  secrets_manager_arn = data.aws_secretsmanager_secret.gcp_credentials.arn
  gcp_project_id      = var.gcp_project_id
  aws_region          = var.aws_region
  dynamodb_table_name = module.dynamodb.table_arns["bookings"]
}

module "api_gateway" {
  source     = "./modules/api_gateway"
  suffix     = var.resource_suffix
  lambda_arn = module.lambda_dialogflow_webhook.lambda_arn
  stage_name = "dev"
  aws_region = var.aws_region
  depends_on = [module.lambda_dialogflow_webhook]
}

module "cognito" {
  source          = "./modules/cognito"
  user_pool_name  = "dalscooter-user-pool-basic"
  dalscooter_user_security_table_arn = module.dynamodb.table_arns["dalscooter-user-security"]
}

output "agent_id" {
  value = module.dialogflow.agent_id
}

output "invoke_url" {
  value = module.api_gateway.invoke_url
}

output "lambda_arn" {
  value = module.lambda_dialogflow_webhook.lambda_arn
}

