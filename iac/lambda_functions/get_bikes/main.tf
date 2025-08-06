data "archive_file" "get_bikes_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/get_bikes/get_bikes.py"
  output_path = "${path.module}/../../functions/get_bikes/get_bikes.zip"
}

resource "aws_lambda_function" "get_bikes" {
  function_name = "DALScooter-GetBikes-${var.suffix}"
  handler       = "get_bikes.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.get_bikes_zip.output_path

  environment {
    variables = {
      BIKES_TABLE = var.bikes_table_name
      BOOKINGS_TABLE = var.bookings_table_name
    }
  }

  tags = {
    Name = "DALScooter-GetBikes-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_get_bikes_exec_role-${var.suffix}"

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
        var.bookings_table_arn
      ]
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

output "lambda_arn" {
  value = aws_lambda_function.get_bikes.arn
} 