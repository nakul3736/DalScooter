data "archive_file" "assign_franchise_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/assign_franchise/lambda_function.py"
  output_path = "${path.module}/../../functions/assign_franchise/lambda_function.zip"
}

resource "aws_lambda_function" "assign_franchise" {
  function_name = "DALScooter-AssignFranchise-${var.suffix}"
  handler       = "lambda_function.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.assign_franchise_zip.output_path

  environment {
    variables = {
      CONVERSATION_TABLE_NAME = var.conversation_table_name
      USER_POOL_ID            = var.user_pool_id
    }
  }

  tags = {
    Name = "DALScooter-AssignFranchise-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_assign_franchise_exec_role-${var.suffix}"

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

resource "aws_iam_role_policy" "dynamodb_cognito_sqs_access" {
  name   = "assign_franchise_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:GetItem",
          "dynamodb:Scan"
        ],
        Resource = var.conversation_table_arn
      },
      {
        Effect = "Allow",
        Action = [
          "cognito-idp:ListUsers"
        ],
        Resource = "*"
      },
      {
        Effect = "Allow",
        Action = [
          "sqs:ReceiveMessage",
          "sqs:DeleteMessage",
          "sqs:GetQueueAttributes",
          "sqs:GetQueueUrl"
        ],
        Resource = var.incoming_messages_queue_arn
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

variable "user_pool_id" {
  description = "Cognito user pool id"
  type        = string
}

variable "incoming_messages_queue_arn" {
  description = "SQS queue ARN"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.assign_franchise.arn
}
output "lambda_role_id" {
  value = aws_iam_role.lambda_exec.id
} 