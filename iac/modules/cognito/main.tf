provider "aws" {
  region = "us-east-1" # adjust to your region
}

data "aws_caller_identity" "current" {}

##############################
# Archive Lambda functions
##############################

data "archive_file" "define_auth_challenge_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/define_auth_challenge/lambda_function.py"
  output_path = "${path.module}/../../functions/define_auth_challenge/lambda_function.zip"
}

data "archive_file" "create_auth_challenge_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/create_auth_challenge/lambda_function.py"
  output_path = "${path.module}/../../functions/create_auth_challenge/lambda_function.zip"
}

data "archive_file" "verify_auth_challenge_response_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/verify_auth_challenge_response/lambda_function.py"
  output_path = "${path.module}/../../functions/verify_auth_challenge_response/lambda_function.zip"
}

data "archive_file" "post_confirmation_auth_challenge_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/post_confirmation_auth_challenge/lambda_function.py"
  output_path = "${path.module}/../../functions/post_confirmation_auth_challenge/lambda_function.zip"
}

##############################
# IAM Role for Lambda execution
##############################

resource "aws_iam_role" "lambda_exec_role" {
  name = "cognito_lambda_exec_role"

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

##############################
# Lambda Functions
##############################

resource "aws_lambda_function" "define_auth_challenge" {
  function_name    = "define_auth_challenge"
  runtime          = "python3.9"
  handler          = "lambda_function.lambda_handler"
  filename         = data.archive_file.define_auth_challenge_zip.output_path
  source_code_hash = data.archive_file.define_auth_challenge_zip.output_base64sha256
  role             = aws_iam_role.lambda_exec_role.arn

  environment {
    variables = {
      USER_SECURITY_TABLE = var.dalscooter_user_security_table_arn
      USER_NOTIFICATIONS_TABLE_NAME = var.user_notifications_table_name
    }
  }
}

resource "aws_lambda_function" "create_auth_challenge" {
  function_name    = "create_auth_challenge"
  runtime          = "python3.9"
  handler          = "lambda_function.lambda_handler"
  filename         = data.archive_file.create_auth_challenge_zip.output_path
  source_code_hash = data.archive_file.create_auth_challenge_zip.output_base64sha256
  role             = aws_iam_role.lambda_exec_role.arn
  environment {
    variables = {
      USER_SECURITY_TABLE = var.dalscooter_user_security_table_arn
    }
  }
}

resource "aws_lambda_function" "verify_auth_challenge_response" {
  function_name    = "verify_auth_challenge_response"
  runtime          = "python3.9"
  handler          = "lambda_function.lambda_handler"
  filename         = data.archive_file.verify_auth_challenge_response_zip.output_path
  source_code_hash = data.archive_file.verify_auth_challenge_response_zip.output_base64sha256
  role             = aws_iam_role.lambda_exec_role.arn
  environment {
    variables = {
      USER_SECURITY_TABLE = var.dalscooter_user_security_table_arn
    }
  }
}

resource "aws_lambda_function" "post_confirmation_auth_challenge" {
  function_name    = "post_confirmation_auth_challenge"
  runtime          = "python3.9"
  handler          = "lambda_function.lambda_handler"
  filename         = data.archive_file.post_confirmation_auth_challenge_zip.output_path
  source_code_hash = data.archive_file.post_confirmation_auth_challenge_zip.output_base64sha256
  role             = aws_iam_role.lambda_exec_role.arn
  environment {
    variables = {
      USER_SECURITY_TABLE = var.dalscooter_user_security_table_arn
      USER_NOTIFICATIONS_TABLE_NAME = var.user_notifications_table_name
      USERS_TABLE = var.users_table_name
    }
  }
}

##############################
# Cognito User Pool
##############################

resource "aws_cognito_user_pool" "this" {
  name = "dalscooter-user-pool-basic"

  password_policy {
    minimum_length    = 8
    require_numbers   = true
    require_symbols   = true
    require_uppercase = true
    require_lowercase = true
  }

  auto_verified_attributes = ["email"]

  # Custom attributes for security questions and user type
  schema {
    name                = "security_question"
    attribute_data_type = "String"
    mutable             = true
    required            = false
    
    string_attribute_constraints {
      min_length = 10
      max_length = 500
    }
  }

  schema {
    name                = "security_answer"
    attribute_data_type = "String"
    mutable             = true
    required            = false
    
    string_attribute_constraints {
      min_length = 1
      max_length = 100
    }
  }

  schema {
    name                = "user_type"
    attribute_data_type = "String"
    mutable             = true
    required            = false
    
    string_attribute_constraints {
      min_length = 4
      max_length = 20
    }
  }

  lambda_config {
    define_auth_challenge          = aws_lambda_function.define_auth_challenge.arn
    create_auth_challenge          = aws_lambda_function.create_auth_challenge.arn
    verify_auth_challenge_response = aws_lambda_function.verify_auth_challenge_response.arn
    post_confirmation              = aws_lambda_function.post_confirmation_auth_challenge.arn
  }
}

resource "aws_cognito_user_pool_client" "dalscooter_client" {
  name         = "dalscooter-client"
  user_pool_id = aws_cognito_user_pool.this.id

  explicit_auth_flows = [
    "ALLOW_USER_PASSWORD_AUTH",
    "ALLOW_CUSTOM_AUTH",
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH"
  ]
  generate_secret     = false

  access_token_validity  = 60
  id_token_validity      = 60
  refresh_token_validity = 30

  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "days"
  }
}

resource "aws_lambda_permission" "allow_cognito_invoke_define" {
  statement_id  = "AllowExecutionFromCognitoDefine"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.define_auth_challenge.function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.this.arn
}
resource "aws_lambda_permission" "allow_cognito_invoke_create" {
  statement_id  = "AllowExecutionFromCognitoCreate"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.create_auth_challenge.function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.this.arn
}
resource "aws_lambda_permission" "allow_cognito_invoke_verify" {
  statement_id  = "AllowExecutionFromCognitoVerify"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.verify_auth_challenge_response.function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.this.arn
}
resource "aws_lambda_permission" "allow_cognito_invoke_post_confirmation" {
  statement_id  = "AllowExecutionFromCognitoPostConfirmation"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.post_confirmation_auth_challenge.function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.this.arn
}
resource "aws_iam_role_policy" "lambda_dynamodb_policy" {
  name = "lambda-dynamodb-full-access-policy"
  role = aws_iam_role.lambda_exec_role.id

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Query",
          "dynamodb:Scan",
          "dynamodb:BatchGetItem",
          "dynamodb:BatchWriteItem"
        ],
        Resource = [
          var.dalscooter_user_security_table_arn,
          var.user_notifications_table_arn,
          var.users_table_arn
        ]
      }
    ]
  })
}

resource "aws_iam_role_policy" "lambda_cognito_policy" {
  name = "lambda-cognito-auth-policy"
  role = aws_iam_role.lambda_exec_role.id

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "cognito-idp:AdminInitiateAuth",
          "cognito-idp:AdminGetUser",
          "cognito-idp:AdminSetUserPassword"
        ],
        Resource = aws_cognito_user_pool.this.arn
      }
    ]
  })
}

resource "aws_iam_role_policy" "lambda_sns_policy" {
  name = "lambda-sns-policy"
  role = aws_iam_role.lambda_exec_role.id

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "sns:Publish",
          "sns:CreateTopic",
          "sns:Subscribe",
          "sns:TagResource"
        ],
        Resource = "*"
      }
    ]
  })
}

variable "user_notifications_table_name" {
  description = "Name of the DynamoDB table for user notifications"
  type        = string
  default     = "user_notifications"
}

variable "user_notifications_table_arn" {
  description = "ARN of the DynamoDB table for user notifications"
  type        = string
}

variable "users_table_arn" {
  description = "ARN of the DynamoDB table for user data"
  type = string
}

variable "users_table_name" {
  description = "Name of the DynamoDB table for user data table"
  type = string
  default = "user_table"
}