output "vpc_id" {
  value = module.vpc.vpc_id
}

output "dynamodb_table_arns" {
  value = module.dynamodb.table_arns
}