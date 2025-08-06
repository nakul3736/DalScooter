data "archive_file" "notification_service_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/notification_service/lambda_function.py"
  output_path = "${path.module}/../../functions/notification_service/lambda_function.zip"
}

resource "aws_lambda_function" "notification_service" {
  function_name = "DALScooter-NotificationService-${var.suffix}"
  handler       = "lambda_function.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.notification_service_zip.output_path

  environment {
    variables = {
      USER_NOTIFICATIONS_TABLE_NAME = var.user_notifications_table_name
    }
  }

  tags = {
    Name = "DALScooter-NotificationService-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_notification_service_exec_role-${var.suffix}"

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

resource "aws_iam_role_policy" "dynamodb_sns_access" {
  name   = "notification_service_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem"
        ],
        Resource = var.user_notifications_table_arn
      },
      {
        Effect = "Allow",
        Action = [
          "sns:Publish"
        ],
        Resource = "*"
      }
    ]
  })
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "user_notifications_table_name" {
  description = "Name of the user notifications DynamoDB table"
  type        = string
}

variable "user_notifications_table_arn" {
  description = "ARN of the user notifications DynamoDB table"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.notification_service.arn
}

output "lambda_role_id" {
  value = aws_iam_role.lambda_exec.id
} 