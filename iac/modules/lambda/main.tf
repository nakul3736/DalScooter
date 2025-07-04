resource "aws_lambda_function" "lambda" {
  function_name = "${var.function_name}-${var.suffix}"
  handler       = var.handler
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = abspath("${path.module}/../../lambda_code/${basename(var.filename)}")

  environment {
    variables = {
      SECRETS_MANAGER_ARN = var.secrets_manager_arn
      SUFFIX             = var.suffix
      GCP_PROJECT_ID     = var.gcp_project_id
    }
  }

  tags = {
    Name = "${var.function_name}-${var.suffix}"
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

resource "aws_iam_role_policy" "secrets_access" {
  name   = "secrets_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "secretsmanager:GetSecretValue"
      ]
      Resource = var.secrets_manager_arn
    }]
  })
}

variable "function_name" {
  description = "Name of the Lambda function"
  type        = string
}

variable "handler" {
  description = "Handler for the Lambda function"
  type        = string
}

variable "filename" {
  description = "Path to the Lambda zip file"
  type        = string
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
  value = aws_lambda_function.lambda.arn
}