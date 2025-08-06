data "archive_file" "get_all_bookings_zip" {
  type        = "zip"
  source_dir  = "${path.module}/../../functions/get_all_bookings"
  output_path = "${path.module}/../../functions/get_all_bookings/lambda_function.zip"
  excludes    = ["*.pyc", "__pycache__", "*.zip", "*.tf", "*.md", "requirements.txt", "google*", "grpc*", "proto*"]
}

resource "aws_lambda_function" "get_all_bookings" {
  function_name    = "get_all_bookings"
  runtime          = "python3.9"
  handler          = "lambda_function.lambda_handler"
  filename         = data.archive_file.get_all_bookings_zip.output_path
  source_code_hash = data.archive_file.get_all_bookings_zip.output_base64sha256
  role             = aws_iam_role.lambda_exec_role.arn
  timeout = 60
  environment {
    variables = {
      BOOKINGS_TABLE = var.bookings_table_name
    }
  }
}

resource "aws_iam_role" "lambda_exec_role" {
  name = "get_all_bookings_lambda_exec_role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17",
    Statement = [{
      Effect = "Allow",
      Principal = { Service = "lambda.amazonaws.com" },
      Action = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "lambda_basic_execution" {
  role       = aws_iam_role.lambda_exec_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "dynamodb_access" {
  name = "get_all_bookings_dynamodb_access"
  role = aws_iam_role.lambda_exec_role.id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "dynamodb:Scan",
          "dynamodb:GetItem"
        ],
        Resource = var.bookings_table_arn
      }
    ]
  })
}

output "lambda_arn" {
  value = aws_lambda_function.get_all_bookings.arn
}

variable "bookings_table_name" {
  description = "Name of the DynamoDB bookings table"
  type        = string
}

variable "bookings_table_arn" {
  description = "ARN of the DynamoDB bookings table"
  type        = string
}