resource "aws_api_gateway_rest_api" "api" {
  name        = "DALScooterAPI-${var.suffix}"
  description = "API for DALScooter bike management"
}

# Dynamic API endpoints configuration
locals {
  api_routes = {
    "get_bikes" = {
      path        = "bikes"
      method      = "GET"
      lambda_key  = "get_bikes"
      resource_id = aws_api_gateway_resource.bikes.id
    }
    "create_bike" = {
      path        = "bikes"
      method      = "POST"
      lambda_key  = "create_bike"
      resource_id = aws_api_gateway_resource.bikes.id
    }
    "edit_bike" = {
      path        = "bikes/{bikeId}"
      method      = "PUT"
      lambda_key  = "edit_bike"
      resource_id = aws_api_gateway_resource.bike_id.id
    }
    "delete_bike" = {
      path        = "bikes/{bikeId}"
      method      = "DELETE"
      lambda_key  = "delete_bike"
      resource_id = aws_api_gateway_resource.bike_id.id
    }
    "book_bike" = {
      path        = "bookings"
      method      = "POST"
      lambda_key  = "book_bike"
      resource_id = aws_api_gateway_resource.bookings.id
    }
    "cancel_booking" = {
      path        = "bookings/{bookingId}"
      method      = "DELETE"
      lambda_key  = "cancel_booking"
      resource_id = aws_api_gateway_resource.booking_id.id
    }
    "dialogflow_webhook" = {
      path        = "chat"
      method      = "POST"
      lambda_key  = "dialogflow_webhook"
      resource_id = aws_api_gateway_resource.chat.id
    }
  }
}

resource "aws_api_gateway_resource" "chat" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "chat"
}

# Create bikes resource
resource "aws_api_gateway_resource" "bikes" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "bikes"
}

# Create bike ID resource for specific bike operations
resource "aws_api_gateway_resource" "bike_id" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_resource.bikes.id
  path_part   = "{bikeId}"
}

# Create bookings resource
resource "aws_api_gateway_resource" "bookings" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "bookings"
}

# Create booking ID resource for specific booking operations
resource "aws_api_gateway_resource" "booking_id" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_resource.bookings.id
  path_part   = "{bookingId}"
}

# Dynamic API Gateway methods and integrations
resource "aws_api_gateway_method" "methods" {
  for_each = local.api_routes

  rest_api_id   = aws_api_gateway_rest_api.api.id
  resource_id   = each.value.resource_id
  http_method   = each.value.method
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "integrations" {
  for_each = local.api_routes

  rest_api_id = aws_api_gateway_rest_api.api.id
  resource_id = each.value.resource_id
  http_method = aws_api_gateway_method.methods[each.key].http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = "arn:aws:apigateway:${var.aws_region}:lambda:path/2015-03-31/functions/${var.lambda_arns[each.value.lambda_key]}/invocations"
}

resource "aws_api_gateway_deployment" "deployment" {
  depends_on = [
    aws_api_gateway_integration.integrations
  ]
  rest_api_id = aws_api_gateway_rest_api.api.id
}

resource "aws_api_gateway_stage" "dev" {
  deployment_id = aws_api_gateway_deployment.deployment.id
  rest_api_id   = aws_api_gateway_rest_api.api.id
  stage_name    = var.stage_name
}

# Dynamic Lambda permissions for each function
resource "aws_lambda_permission" "lambda_permissions" {
  for_each = local.api_routes

  statement_id  = "AllowAPIGatewayInvoke-${each.key}"
  action        = "lambda:InvokeFunction"
  function_name = replace(var.lambda_arns[each.value.lambda_key], "arn:aws:lambda:${var.aws_region}:${data.aws_caller_identity.current.account_id}:function:", "")
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.api.execution_arn}/*/*"
}

data "aws_caller_identity" "current" {}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "lambda_arns" {
  description = "Map of Lambda function ARNs"
  type        = map(string)
}

variable "stage_name" {
  description = "API Gateway stage name"
  type        = string
}

variable "aws_region" {
  description = "AWS region"
  type        = string
}

output "invoke_url" {
  value = aws_api_gateway_stage.dev.invoke_url
}