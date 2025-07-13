resource "aws_secretsmanager_secret" "gcp_credentials" {
  name = var.secret_name
  tags = {
    Name = "GCP-Credentials-${var.suffix}"
  }
}

resource "aws_secretsmanager_secret_version" "gcp_credentials" {
  secret_id     = aws_secretsmanager_secret.gcp_credentials.id
  secret_string = var.secret_value
}

variable "secret_name" {
  description = "Name of the Secrets Manager secret"
  type        = string
}

variable "secret_value" {
  description = "Value of the secret (GCP service account key)"
  type        = string
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

output "secret_arn" {
  value = aws_secretsmanager_secret.gcp_credentials.arn
}