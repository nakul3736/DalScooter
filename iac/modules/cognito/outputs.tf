output "define_auth_challenge_lambda_arn" {
  value = aws_lambda_function.define_auth_challenge.arn
}

output "create_auth_challenge_lambda_arn" {
  value = aws_lambda_function.create_auth_challenge.arn
}

output "verify_auth_challenge_response_lambda_arn" {
  value = aws_lambda_function.verify_auth_challenge_response.arn
}

output "user_pool_id" {
  value = aws_cognito_user_pool.this.id
}

output "user_pool_arn" {
  value = aws_cognito_user_pool.this.arn
}

output "user_pool_client_id" {
  value = aws_cognito_user_pool_client.dalscooter_client.id
}
