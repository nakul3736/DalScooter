data "archive_file" "post_bike_review_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/post_bike_review/post_bike_review.py"
  output_path = "${path.module}/../../functions/post_bike_review/post_bike_review.zip"
}

resource "aws_lambda_function" "post_bike_review" {
  function_name = "DALScooter-PostBikeReview-${var.suffix}"
  handler       = "post_bike_review.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.post_bike_review_zip.output_path

  environment {
    variables = {
      FEEDBACK_TABLE = var.feedback_table_name
      USER_POOL_ID   = var.user_pool_id
    }
  }

  tags = {
    Name = "DALScooter-PostBikeReview-${var.suffix}"
  }
}

resource "aws_iam_role" "lambda_exec" {
  name = "lambda_post_bike_review_exec_role-${var.suffix}"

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

resource "aws_iam_role_policy" "comprehend_access" {
  name   = "comprehend_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "comprehend:DetectSentiment",
        "comprehend:DetectEntities",
        "comprehend:DetectKeyPhrases",
        "comprehend:DetectLanguage"
      ]
      Resource = "*"
    }]
  })
}

resource "aws_iam_role_policy" "cognito_access" {
  name   = "cognito_access_policy-${var.suffix}"
  role   = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "cognito-idp:AdminGetUser"
      ]
      Resource = var.user_pool_arn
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

variable "user_pool_arn" {
  description = "Cognito User Pool ARN"
  type        = string
}

variable "user_pool_id" {
  description = "Cognito User Pool ID"
  type        = string
}

output "lambda_arn" {
  value = aws_lambda_function.post_bike_review.arn
}

output "lambda_role_id" {
  value = aws_iam_role.lambda_exec.id
}