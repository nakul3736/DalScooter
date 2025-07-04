module "lambda_chatbot" {
  source              = "../../modules/lambda"
  function_name       = "DALScooterChatbotLambda"
  handler             = "lambda_function.lambda_handler"
  filename            = "lambda_chatbot.zip"
  suffix              = var.suffix
  secrets_manager_arn = var.secrets_manager_arn
  gcp_project_id      = var.gcp_project_id
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "secrets_manager_arn" {
  description = "ARN of the Secrets Manager secret"
  type        = string
}

variable "gcp_project_id" {
  description = "GCP project ID"
  type        = string
}

output "lambda_arn" {
  value = module.lambda_chatbot.lambda_arn
}