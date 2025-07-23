# Create DialogFlow Layer from pre-built zip
resource "aws_lambda_layer_version" "dialogflow_layer" {
  filename            = "${path.module}/../../functions/frontend_chatbot/dialogflow_layer.zip"
  layer_name          = "dialogflow-layer-${var.suffix}"
  compatible_runtimes = ["python3.11"]
  source_code_hash    = filebase64sha256("${path.module}/../../functions/frontend_chatbot/dialogflow_layer.zip")
  description         = "Google Cloud DialogFlow CX and Auth dependencies layer"
}

# Create the Lambda deployment package (just the code, no dependencies)
data "archive_file" "frontend_chatbot_zip" {
  type        = "zip"
  source_dir  = "${path.module}/../../functions/frontend_chatbot/"
  output_path = "${path.module}/../../functions/frontend_chatbot/lambda_function.zip"
  excludes    = ["*.pyc", "__pycache__", "*.zip", "*.tf", "*.md", "requirements.txt", "google*", "grpc*", "proto*"]
}

resource "aws_lambda_function" "frontend_chatbot" {
  function_name    = "DALScooter-FrontendChatbot-${var.suffix}"
  handler          = "lambda_function.lambda_handler"
  runtime          = "python3.11"
  role             = aws_iam_role.lambda_exec.arn
  filename         = data.archive_file.frontend_chatbot_zip.output_path
  source_code_hash = data.archive_file.frontend_chatbot_zip.output_base64sha256
  timeout          = 60
  memory_size      = 512
  
  # Use the DialogFlow layer only
  layers = [aws_lambda_layer_version.dialogflow_layer.arn]

  environment {
    variables = {
      BOOKING_TABLE           = var.booking_table_name
      AWS_ACCOUNT_ID         = var.aws_account_id
      SECRETS_MANAGER_ARN    = var.secrets_manager_arn
      GCP_PROJECT_ID         = var.gcp_project_id
      DIALOGFLOW_LOCATION    = var.dialogflow_location
      DIALOGFLOW_AGENT_ID    = var.dialogflow_agent_id
      DIALOGFLOW_FLOW_ID     = var.dialogflow_flow_id
    }
  }

  tags = {
    Name = "DALScooter-FrontendChatbot-${var.suffix}"
  }

  depends_on = [
    aws_iam_role_policy_attachment.lambda_logs,
    data.archive_file.frontend_chatbot_zip,
    aws_lambda_layer_version.dialogflow_layer,
  ]
}

resource "aws_cloudwatch_log_group" "frontend_chatbot" {
  name              = "/aws/lambda/DALScooter-FrontendChatbot-${var.suffix}"
  retention_in_days = 14
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_frontend_chatbot_exec_role-${var.suffix}"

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

resource "aws_iam_role_policy_attachment" "lambda_logs" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "frontend_chatbot_policy" {
  name = "frontend_chatbot_policy-${var.suffix}"
  role = aws_iam_role.lambda_exec.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:Query",
          "dynamodb:Scan"
        ]
        Resource = var.booking_table_arn
      },
      {
        Effect = "Allow"
        Action = [
          "sns:Publish"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue"
        ]
        Resource = var.secrets_manager_arn
      }
    ]
  })
}

variable "suffix" {
  description = "Suffix for resource naming"
  type        = string
}

variable "booking_table_name" {
  description = "Name of the DynamoDB booking table"
  type        = string
}

variable "booking_table_arn" {
  description = "ARN of the DynamoDB booking table"
  type        = string
}

variable "aws_account_id" {
  description = "AWS Account ID"
  type        = string
}

variable "secrets_manager_arn" {
  description = "ARN of the Secrets Manager secret containing GCP credentials"
  type        = string
}

variable "gcp_project_id" {
  description = "GCP Project ID for DialogFlow CX"
  type        = string
}

variable "dialogflow_location" {
  description = "DialogFlow CX location"
  type        = string
  default     = "us-central1"
}

variable "dialogflow_agent_id" {
  description = "DialogFlow CX Agent ID"
  type        = string
}

variable "dialogflow_flow_id" {
  description = "DialogFlow CX Flow ID"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.frontend_chatbot.arn
}

output "lambda_function_name" {
  value = aws_lambda_function.frontend_chatbot.function_name
} 