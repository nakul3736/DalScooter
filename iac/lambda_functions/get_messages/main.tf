data "archive_file" "get_messages_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/get_messages/lambda_function.py"
  output_path = "${path.module}/../../functions/get_messages/lambda_function.zip"
}

resource "aws_lambda_function" "get_messages" {
  function_name = "DALScooter-GetMessages-${var.suffix}"
  handler       = "lambda_function.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.get_messages_zip.output_path

  environment {
    variables = {
      CHAT_LOG_TABLE_NAME = var.chat_log_table_name
    }
  }

  tags = {
    Name = "DALScooter-GetMessages-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_get_messages_exec_role-${var.suffix}"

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
  name   = "get_messages_dynamodb_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "dynamodb:Scan",
          "dynamodb:GetItem"
        ],
        Resource = var.chat_log_table_arn
      }
    ]
  })
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "chat_log_table_name" {
  description = "DynamoDB chat log table name"
  type        = string
}

variable "chat_log_table_arn" {
  description = "DynamoDB chat log table ARN"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.get_messages.arn
} 