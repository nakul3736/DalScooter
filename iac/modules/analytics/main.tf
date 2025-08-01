# S3 Bucket for CSV exports
resource "aws_s3_bucket" "analytics_bucket" {
  bucket = "dalscooter-analytics-${var.suffix}"
  
  tags = {
    Name = "DALScooter-Analytics-${var.suffix}"
  }
}

resource "aws_s3_bucket_versioning" "analytics_bucket_versioning" {
  bucket = aws_s3_bucket.analytics_bucket.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "analytics_bucket_lifecycle" {
  bucket = aws_s3_bucket.analytics_bucket.id

  rule {
    id     = "delete_old_csv_files"
    status = "Enabled"

    expiration {
      days = 30
    }
  }
}

# GCS Bucket for BigQuery data
resource "google_storage_bucket" "analytics_bucket" {
  name          = "dalscooter-analytics-${var.suffix}"
  location      = var.gcp_region
  force_destroy = true

  uniform_bucket_level_access = true

  lifecycle_rule {
    condition {
      age = 30
    }
    action {
      type = "Delete"
    }
  }

  labels = {
    project = var.gcp_project_id
    purpose = "analytics"
  }
}

# BigQuery Dataset
resource "google_bigquery_dataset" "analytics_dataset" {
  dataset_id  = "dalscooter_analytics_${replace(var.suffix, "-", "_")}"
  description = "DALScooter analytics data"
  location    = var.gcp_region
  project     = var.gcp_project_id

  labels = {
    project = var.gcp_project_id
    purpose = "analytics"
  }
}

# BigQuery Tables
resource "google_bigquery_table" "users_table" {
  dataset_id = google_bigquery_dataset.analytics_dataset.dataset_id
  table_id   = "users"
  project    = var.gcp_project_id

  schema = file("${path.module}/schemas/users_schema.json")

  labels = {
    project = var.gcp_project_id
    purpose = "analytics"
  }
}

resource "google_bigquery_table" "bikes_table" {
  dataset_id = google_bigquery_dataset.analytics_dataset.dataset_id
  table_id   = "bikes"
  project    = var.gcp_project_id

  schema = file("${path.module}/schemas/bikes_schema.json")

  labels = {
    project = var.gcp_project_id
    purpose = "analytics"
  }
}

resource "google_bigquery_table" "bookings_table" {
  dataset_id = google_bigquery_dataset.analytics_dataset.dataset_id
  table_id   = "bookings"
  project    = var.gcp_project_id

  schema = file("${path.module}/schemas/bookings_schema.json")

  labels = {
    project = var.gcp_project_id
    purpose = "analytics"
  }
}

# Data Export Lambda Function
data "archive_file" "analytics_export_zip" {
  type        = "zip"
  source_file = "${path.module}/../../functions/analytics_export/analytics_export.py"
  output_path = "${path.module}/../../functions/analytics_export/analytics_export.zip"
}

resource "aws_lambda_function" "analytics_export" {
  function_name = "DALScooter-AnalyticsExport-${var.suffix}"
  handler       = "analytics_export.lambda_handler"
  runtime       = "python3.9"
  role          = aws_iam_role.analytics_lambda_exec.arn
  filename      = data.archive_file.analytics_export_zip.output_path
  timeout       = 300

  environment {
    variables = {
      USERS_TABLE    = var.users_table_name
      BIKES_TABLE    = var.bikes_table_name
      BOOKINGS_TABLE = var.bookings_table_name
      S3_BUCKET      = aws_s3_bucket.analytics_bucket.bucket
      GCS_BUCKET     = google_storage_bucket.analytics_bucket.name
      BIGQUERY_DATASET = google_bigquery_dataset.analytics_dataset.dataset_id
      GCP_PROJECT_ID = var.gcp_project_id
    }
  }

  tags = {
    Name = "DALScooter-AnalyticsExport-${var.suffix}"
  }
}

# CloudWatch Event Rule to trigger Lambda every 10 minutes
resource "aws_cloudwatch_event_rule" "analytics_export_schedule" {
  name                = "analytics-export-schedule-${var.suffix}"
  description         = "Trigger analytics export every 10 minutes"
  schedule_expression = "rate(10 minutes)"
}

resource "aws_cloudwatch_event_target" "analytics_export_target" {
  rule      = aws_cloudwatch_event_rule.analytics_export_schedule.name
  target_id = "AnalyticsExportLambda"
  arn       = aws_lambda_function.analytics_export.arn
}

resource "aws_lambda_permission" "allow_cloudwatch_analytics" {
  statement_id  = "AllowExecutionFromCloudWatch"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.analytics_export.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.analytics_export_schedule.arn
}

# IAM Role for Analytics Lambda
resource "aws_iam_role" "analytics_lambda_exec" {
  name = "analytics_lambda_exec_role-${var.suffix}"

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

resource "aws_iam_role_policy_attachment" "analytics_lambda_policy" {
  role       = aws_iam_role.analytics_lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "analytics_dynamodb_access" {
  name   = "analytics_dynamodb_access_policy-${var.suffix}"
  role   = aws_iam_role.analytics_lambda_exec.id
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
        var.users_table_arn,
        var.bikes_table_arn,
        var.bookings_table_arn
      ]
    }]
  })
}

resource "aws_iam_role_policy" "analytics_s3_access" {
  name   = "analytics_s3_access_policy-${var.suffix}"
  role   = aws_iam_role.analytics_lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ]
      Resource = [
        aws_s3_bucket.analytics_bucket.arn,
        "${aws_s3_bucket.analytics_bucket.arn}/*"
      ]
    }]
  })
}

# Outputs
output "s3_bucket_name" {
  value = aws_s3_bucket.analytics_bucket.bucket
}

output "gcs_bucket_name" {
  value = google_storage_bucket.analytics_bucket.name
}

output "bigquery_dataset_id" {
  value = google_bigquery_dataset.analytics_dataset.dataset_id
}

output "bigquery_project_id" {
  value = var.gcp_project_id
} 