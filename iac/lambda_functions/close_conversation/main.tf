data "archive_file" "close_conversation_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/close_conversation/lambda_function.py"
  output_path = "${path.module}/../../functions/close_conversation/lambda_function.zip"
}

resource "aws_lambda_function" "close_conversation" {
  function_name = "DALScooter-CloseConversation-${var.suffix}"
  handler       = "lambda_function.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.close_conversation_zip.output_path

  environment {
    variables = {
      CONVERSATION_TABLE_NAME = var.conversation_table_name
    }
  }

  tags = {
    Name = "DALScooter-CloseConversation-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_close_conversation_exec_role-${var.suffix}"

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
  name   = "close_conversation_dynamodb_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "dynamodb:UpdateItem",
          "dynamodb:GetItem"
        ],
        Resource = var.conversation_table_arn
      }
    ]
  })
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "conversation_table_name" {
  description = "DynamoDB conversation table name"
  type        = string
}

variable "conversation_table_arn" {
  description = "DynamoDB conversation table ARN"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.close_conversation.arn
} 