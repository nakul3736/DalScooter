variable "user_pool_name" {
  type        = string
  description = "Name of the Cognito user pool"
}

variable "dalscooter_user_security_table_arn" {
  description = "ARN of the dalscooter-user-security DynamoDB table"
  type        = string
}
