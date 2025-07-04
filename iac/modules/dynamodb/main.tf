resource "aws_dynamodb_table" "tables" {
  for_each = var.tables
  name     = "${each.key}-${var.suffix}"
  hash_key = each.value.hash_key
  attribute {
    name = each.value.hash_key
    type = each.value.attribute_type
  }
  billing_mode = "PAY_PER_REQUEST"
  point_in_time_recovery {
    enabled = true
  }
  tags = {
    Name = "${each.key}-table-${var.suffix}"
  }
}

variable "tables" {
  description = "Map of table names to their hash keys and types"
  type        = map(object({
    hash_key       = string
    attribute_type = string
  }))
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

output "table_arns" {
  value = { for k, v in aws_dynamodb_table.tables : k => v.arn }
}

resource "aws_dynamodb_table" "user_security" {
  name         = "dalscooter-user-security"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "user_id"

  attribute {
    name = "user_id"
    type = "S"
  }
}