data "archive_file" "book_bike_approval_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/book_bike_approval/book_bike_approval.py"
  output_path = "${path.module}/../../functions/book_bike_approval/book_bike_approval.zip"
}

resource "aws_lambda_function" "book_bike_approval" {
  function_name = "book-bike-approval-${var.suffix}"
  filename      =  data.archive_file.book_bike_approval_zip.output_path
  handler       = "book_bike_approval.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.book_bike_approval_lambda_role.arn
  timeout       = 30
  environment {
    variables = {
      BIKES_TABLE  = var.bikes_table_name
      BOOKINGS_TABLE = var.bookings_table_name
    }
  }
}

resource "aws_iam_role" "book_bike_approval_lambda_role" {
  name = "book-bike-approval-lambda-role-${var.suffix}"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume_role_policy.json
}

data "aws_iam_policy_document" "lambda_assume_role_policy" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role_policy_attachment" "dynamodb_access" {
  role       = aws_iam_role.book_bike_approval_lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess"
}

resource "aws_iam_role_policy_attachment" "sqs_access" {
  role       = aws_iam_role.book_bike_approval_lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSQSFullAccess"
}

resource "aws_iam_role_policy_attachment" "lambda_logging" {
  role       = aws_iam_role.book_bike_approval_lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_lambda_event_source_mapping" "sqs_trigger" {
  event_source_arn = var.booking_request_queue_arn
  function_name    = aws_lambda_function.book_bike_approval.arn
  batch_size       = 1
  enabled          = true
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

variable "booking_request_queue_arn" {
  description = "ARN of the SQS queue for booking requests"
  type        = string
} 