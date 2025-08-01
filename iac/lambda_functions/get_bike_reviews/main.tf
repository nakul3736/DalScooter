data "archive_file" "get_bike_reviews_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/get_bike_reviews/get_bike_reviews.py"
  output_path = "${path.module}/../../functions/get_bike_reviews/get_bike_reviews.zip"
}

resource "aws_lambda_function" "get_bike_reviews" {
  function_name = "DALScooter-GetBikeReviews-${var.suffix}"
  handler       = "get_bike_reviews.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.get_bike_reviews_zip.output_path

  environment {
    variables = {
      FEEDBACK_TABLE = var.feedback_table_name
    }
  }

  tags = {
    Name = "DALScooter-GetBikeReviews-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_get_bike_reviews_exec_role-${var.suffix}"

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
        "dynamodb:Query",
        "dynamodb:Scan",
        "dynamodb:DescribeTable"
      ]
      Resource = [
        var.feedback_table_arn
      ]
    }]
  })
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "feedback_table_name" {
  description = "DynamoDB feedback table name"
  type        = string
}

variable "feedback_table_arn" {
  description = "DynamoDB feedback table ARN"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.get_bike_reviews.arn
}

output "lambda_role_id" {
  value = aws_iam_role.lambda_exec.id
}