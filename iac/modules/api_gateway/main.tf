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
    "get_user_bookings" = {
      path        = "bookings"
      method      = "GET"
      lambda_key  = "get_user_bookings"
      resource_id = aws_api_gateway_resource.bookings.id
    }
    "cancel_booking" = {
      path        = "bookings/{bookingId}"
      method      = "DELETE"
      lambda_key  = "cancel_booking"
      resource_id = aws_api_gateway_resource.booking_id.id
    }
    "frontend_chatbot" = {
      path        = "chatbot"
      method      = "POST"
      lambda_key  = "frontend_chatbot"
      resource_id = aws_api_gateway_resource.chatbot.id
    }
    "dialogflow_webhook" = {
      path        = "chat"
      method      = "POST"
      lambda_key  = "dialogflow_webhook"
      resource_id = aws_api_gateway_resource.chat.id
    }
    "reply_to_customer" = {
      path        = "reply"
      method      = "POST"
      lambda_key  = "reply_to_customer"
      resource_id = aws_api_gateway_resource.reply.id
    }
    "get_conversations" = {
      path        = "conversations"
      method      = "GET"
      lambda_key  = "get_conversations"
      resource_id = aws_api_gateway_resource.conversations.id
    }
    "get_messages" = {
      path        = "messages"
      method      = "GET"
      lambda_key  = "get_messages"
      resource_id = aws_api_gateway_resource.messages.id
    }
    "close_conversation" = {
      path        = "conversations/close"
      method      = "POST"
      lambda_key  = "close_conversation"
      resource_id = aws_api_gateway_resource.conversations_close.id
    }
    "notification_service" = {
      path        = "notifications"
      method      = "POST"
      lambda_key  = "notification_service"
      resource_id = aws_api_gateway_resource.notifications.id
    }
    "get_all_bookings" = {
      path        = "bookings/all"
      method      = "GET"
      lambda_key  = "get_all_bookings"
      resource_id = aws_api_gateway_resource.bookings_all.id
    }
    "get_bike_reviews" = {
      path        = "feedback/{bikeId}"
      method      = "GET"
      lambda_key  = "get_bike_reviews"
      resource_id = aws_api_gateway_resource.feedback_bike_id.id
    }
    "post_bike_review" = {
      path        = "feedback"
      method      = "POST"
      lambda_key  = "post_bike_review"
      resource_id = aws_api_gateway_resource.feedback.id
    }
  }

  # Define unique resources for OPTIONS methods
  unique_resources = {
    "chat" = {
      resource_id = aws_api_gateway_resource.chat.id
      methods     = ["POST"]
    }
    "chatbot" = {
      resource_id = aws_api_gateway_resource.chatbot.id
      methods     = ["POST"]
    }
    "bikes" = {
      resource_id = aws_api_gateway_resource.bikes.id
      methods     = ["GET", "POST"]
    }
    "bike_id" = {
      resource_id = aws_api_gateway_resource.bike_id.id
      methods     = ["PUT", "DELETE"]
    }
    "bookings" = {
      resource_id = aws_api_gateway_resource.bookings.id
      methods     = ["GET", "POST"]
    }
    "booking_id" = {
      resource_id = aws_api_gateway_resource.booking_id.id
      methods     = ["DELETE"]
    }
    "reply" = {
      resource_id = aws_api_gateway_resource.reply.id
      methods     = ["POST"]
    }
    "conversations" = {
      resource_id = aws_api_gateway_resource.conversations.id
      methods     = ["GET", "POST"]
    }
    "messages" = {
      resource_id = aws_api_gateway_resource.messages.id
      methods     = ["GET"]
    }
    "conversations_close" = {
      resource_id = aws_api_gateway_resource.conversations_close.id
      methods     = ["POST"]
    }
    "notifications" = {
      resource_id = aws_api_gateway_resource.notifications.id
      methods     = ["POST"]
    }
    "bookings_all" = {
      resource_id = aws_api_gateway_resource.bookings_all.id
      methods     = ["GET", "OPTIONS"]
    }
    "feedback" = {
      resource_id = aws_api_gateway_resource.feedback.id
      methods     = ["POST"]
    }
    "feedback_bike_id" = {
      resource_id = aws_api_gateway_resource.feedback_bike_id.id
      methods     = ["GET"]
    }
  }
}

resource "aws_api_gateway_resource" "chat" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "chat"
}

# Create chatbot resource for frontend API
resource "aws_api_gateway_resource" "chatbot" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "chatbot"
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

# Create reply resource
resource "aws_api_gateway_resource" "reply" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "reply"
}

# Create conversations resource
resource "aws_api_gateway_resource" "conversations" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "conversations"
}

# Create messages resource
resource "aws_api_gateway_resource" "messages" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "messages"
}

# Create conversations_close resource
resource "aws_api_gateway_resource" "conversations_close" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_resource.conversations.id
  path_part   = "close"
}

resource "aws_api_gateway_resource" "notifications" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "notifications"
}

resource "aws_api_gateway_resource" "bookings_all" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_resource.bookings.id
  path_part   = "all"
}

# Create feedback resource
resource "aws_api_gateway_resource" "feedback" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "feedback"
}

# Create feedback bike ID resource for specific bike reviews
resource "aws_api_gateway_resource" "feedback_bike_id" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_resource.feedback.id
  path_part   = "{bikeId}"
}

# Dynamic API Gateway methods and integrations
resource "aws_api_gateway_method" "methods" {
  for_each = local.api_routes

  rest_api_id   = aws_api_gateway_rest_api.api.id
  resource_id   = each.value.resource_id
  http_method   = each.value.method
  authorization = contains(["get_bikes", "frontend_chatbot", "dialogflow_webhook", "get_bike_reviews"], each.key) ? "NONE" : "COGNITO_USER_POOLS"
  authorizer_id = contains(["get_bikes", "frontend_chatbot", "dialogflow_webhook", "get_bike_reviews"], each.key) ? null : aws_api_gateway_authorizer.cognito.id
}

# Add CORS method responses for actual methods
resource "aws_api_gateway_method_response" "method_responses" {
  for_each = local.api_routes

  rest_api_id = aws_api_gateway_rest_api.api.id
  resource_id = each.value.resource_id
  http_method = aws_api_gateway_method.methods[each.key].http_method
  status_code = "200"

  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = true
    "method.response.header.Access-Control-Allow-Headers" = true
    "method.response.header.Access-Control-Allow-Methods" = true
  }
}

# Add CORS integration responses for actual methods
resource "aws_api_gateway_integration_response" "integration_responses" {
  for_each = local.api_routes

  rest_api_id = aws_api_gateway_rest_api.api.id
  resource_id = each.value.resource_id
  http_method = aws_api_gateway_method.methods[each.key].http_method
  status_code = aws_api_gateway_method_response.method_responses[each.key].status_code

  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = "'*'"
    "method.response.header.Access-Control-Allow-Headers" = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent'"
    "method.response.header.Access-Control-Allow-Methods" = "'GET,POST,PUT,DELETE,OPTIONS'"
  }

  depends_on = [
    aws_api_gateway_integration.integrations
  ]
}

# Create OPTIONS methods for CORS preflight requests
resource "aws_api_gateway_method" "options_methods" {
  for_each = local.unique_resources

  rest_api_id   = aws_api_gateway_rest_api.api.id
  resource_id   = each.value.resource_id
  http_method   = "OPTIONS"
  authorization = "NONE"
}

# Mock integration for OPTIONS methods (no Lambda needed)
resource "aws_api_gateway_integration" "options_integrations" {
  for_each = local.unique_resources

  rest_api_id = aws_api_gateway_rest_api.api.id
  resource_id = each.value.resource_id
  http_method = aws_api_gateway_method.options_methods[each.key].http_method
  type        = "MOCK"

  request_templates = {
    "application/json" = "{\"statusCode\": 200}"
  }
}

# Method responses for OPTIONS
resource "aws_api_gateway_method_response" "options_responses" {
  for_each = local.unique_resources

  rest_api_id = aws_api_gateway_rest_api.api.id
  resource_id = each.value.resource_id
  http_method = aws_api_gateway_method.options_methods[each.key].http_method
  status_code = "200"

  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = true
    "method.response.header.Access-Control-Allow-Headers" = true
    "method.response.header.Access-Control-Allow-Methods" = true
  }
}

# Integration responses for OPTIONS
resource "aws_api_gateway_integration_response" "options_integration_responses" {
  for_each = local.unique_resources

  rest_api_id = aws_api_gateway_rest_api.api.id
  resource_id = each.value.resource_id
  http_method = aws_api_gateway_method.options_methods[each.key].http_method
  status_code = aws_api_gateway_method_response.options_responses[each.key].status_code

  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = "'*'"
    "method.response.header.Access-Control-Allow-Headers" = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent'"
    "method.response.header.Access-Control-Allow-Methods" = "'${join(",", each.value.methods)},OPTIONS'"
  }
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
    aws_api_gateway_integration.integrations,
    aws_api_gateway_integration.options_integrations,
    aws_api_gateway_integration_response.integration_responses,
    aws_api_gateway_integration_response.options_integration_responses
  ]
  rest_api_id = aws_api_gateway_rest_api.api.id

  # Force redeployment when CORS configuration changes
  triggers = {
    redeployment = sha1(jsonencode([
      aws_api_gateway_method.methods,
      aws_api_gateway_method.options_methods,
      aws_api_gateway_integration.integrations,
      aws_api_gateway_integration.options_integrations,
    ]))
  }

  lifecycle {
    create_before_destroy = true
  }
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

resource "aws_api_gateway_authorizer" "cognito" {
  name                    = "CognitoAuthorizer"
  rest_api_id             = aws_api_gateway_rest_api.api.id
  identity_source         = "method.request.header.Authorization"
  type                    = "COGNITO_USER_POOLS"
  provider_arns           = [var.cognito_user_pool_arn]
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

variable "cognito_user_pool_arn" {
  description = "ARN of the Cognito User Pool"
  type        = string
}

output "invoke_url" {
  value = aws_api_gateway_stage.dev.invoke_url
}