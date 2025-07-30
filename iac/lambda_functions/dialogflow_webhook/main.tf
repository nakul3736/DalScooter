module "lambda_dialogflow_webhook" {
  source              = "../../modules/lambda"
  suffix              = var.suffix
  secrets_manager_arn = var.secrets_manager_arn
  gcp_project_id      = var.gcp_project_id
  aws_region          = var.aws_region
  dynamodb_table_name = var.dynamodb_table_name
  incoming_messages_queue_url = var.incoming_messages_queue_url
  incoming_messages_queue_arn = var.incoming_messages_queue_arn
  user_notifications_table_name = var.user_notifications_table_name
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

variable "aws_region" {
  description = "AWS region"
  type        = string
}

variable "dynamodb_table_name" {
  description = "Name of the DynamoDB table"
  type        = string
}

variable "incoming_messages_queue_url" {
  description = "URL of the SQS queue for incoming customer support messages"
  type        = string
}

variable "incoming_messages_queue_arn" {
  description = "ARN of the SQS queue for incoming customer support messages"
  type        = string
}

variable "user_notifications_table_name" {
  description = "Name of the DynamoDB table for user notifications"
  type        = string
}

output "lambda_arn" {
  value = module.lambda_dialogflow_webhook.lambda_arn
}