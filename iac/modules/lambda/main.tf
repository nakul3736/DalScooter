data "archive_file" "dialogflow_webhook_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/dialogflow_webhook/lambda_function.py"
  output_path = "${path.module}/../../functions/dialogflow_webhook/lambda_function.zip"
}

resource "aws_lambda_function" "dialogflow_webhook" {
  function_name = "DALScooterDialogflowWebhook-${var.suffix}"
  handler       = "lambda_function.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.dialogflow_webhook_zip.output_path

  environment {
    variables = {
      SECRETS_MANAGER_ARN = var.secrets_manager_arn
      SUFFIX             = var.suffix
      GCP_PROJECT_ID     = var.gcp_project_id
      BOOKING_TABLE = var.dynamodb_table_name
    }
  }

  tags = {
    Name = "DALScooterDialogflowWebhook-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_exec_role-${var.suffix}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "lambda.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "lambda_policy" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "dynamodb_access" {
  name   = "dynamodb_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "dynamodb:GetItem",
        "dynamodb:Scan",
        "dynamodb:DescribeTable"
      ]
      Resource = "arn:aws:dynamodb:*:${data.aws_caller_identity.current.account_id}:table/${var.dynamodb_table_name}"
    }]
  })
}

resource "aws_iam_role_policy" "sns_access" {
  name   = "sns_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "sns:Publish"
      ]
      Resource = "arn:aws:sns:${var.aws_region}:${data.aws_caller_identity.current.account_id}:FranchiseSupportTopic"
    }]
  })
}

data "aws_caller_identity" "current" {}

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
  default     = "Bookings"
}

output "lambda_arn" {
  value = aws_lambda_function.dialogflow_webhook.arn
}