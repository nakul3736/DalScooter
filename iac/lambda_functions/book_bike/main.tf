data "archive_file" "book_bike_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/book_bike/book_bike.py"
  output_path = "${path.module}/../../functions/book_bike/book_bike.zip"
}

data "aws_caller_identity" "current" {}

resource "aws_lambda_function" "book_bike" {
  function_name = "DALScooter-BookBike-${var.suffix}"
  handler       = "book_bike.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.book_bike_zip.output_path

  environment {
    variables = {
      BIKES_TABLE = var.bikes_table_name
      BOOKINGS_TABLE = var.bookings_table_name
      BOOKING_REQUEST_QUEUE_URL = var.booking_request_queue_url
      USER_NOTIFICATIONS_TABLE_NAME = var.user_notifications_table_name
    }
  }

  tags = {
    Name = "DALScooter-BookBike-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_book_bike_exec_role-${var.suffix}"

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
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:Scan",
        "dynamodb:DescribeTable"
      ]
      Resource = [
        var.bikes_table_arn,
        var.bookings_table_arn,
        var.user_notifications_table_arn
      ]
    }]
  })
}

resource "aws_iam_role_policy" "sqs_access" {
  name   = "sqs_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [{
      Effect = "Allow",
      Action = ["sqs:SendMessage"],
      Resource = var.booking_request_queue_arn
    }]
  })
}

resource "aws_iam_role_policy" "sns_access" {
  name   = "sns_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [{
      Effect = "Allow",
      Action = [
        "sns:Publish"
      ],
      Resource = "*"
    }]
  })
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "bikes_table_name" {
  description = "DynamoDB bikes table name"
  type        = string
}

variable "bookings_table_name" {
  description = "DynamoDB bookings table name"
  type        = string
}

variable "bikes_table_arn" {
  description = "DynamoDB bikes table ARN"
  type        = string
}

variable "bookings_table_arn" {
  description = "DynamoDB bookings table ARN"
  type        = string
}

variable "booking_request_queue_url" {
  description = "SQS queue URL for booking requests"
  type        = string
}

variable "booking_request_queue_arn" {
  description = "SQS queue ARN for booking requests"
  type        = string
}

variable "user_notifications_table_name" {
  description = "DynamoDB user notifications table name"
  type        = string
}

variable "user_notifications_table_arn" {
  description = "DynamoDB user notifications table ARN"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.book_bike.arn
} 