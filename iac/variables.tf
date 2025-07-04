variable "aws_region" {
  description = "AWS region for resources"
  default     = "us-east-1"
}

variable "bucket_name_suffix" {
  description = "Suffix for S3 bucket (e.g., student ID)"
  type        = string
}

variable "resource_suffix" {
  description = "Suffix for resource names (e.g., student ID)"
  type        = string
  default     = ""
}

variable "gcp_project_id" {
  description = "GCP project ID"
  type        = string
}

variable "gcp_region" {
  description = "GCP region for resources"
  default     = "us-central1"
}