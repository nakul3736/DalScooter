provider "aws" {
  region = var.aws_region
  profile = "default"
}

provider "google" {
  project = var.gcp_project_id
  region  = var.gcp_region
  credentials = file("../gcp-service-account-key.json")
}
data "aws_secretsmanager_secret" "gcp_credentials" {
  name = var.secrets_manager_name
}

data "aws_caller_identity" "current" {}

module "vpc" {
  source    = "./modules/vpc"
  cidr_block = "10.0.0.0/16"
  az_count  = 2
  suffix    = var.resource_suffix
}

module "dynamodb" {
  source    = "./modules/dynamodb"
  tables = {
    users    = { hash_key = "user_id", attribute_type = "S" }
    bikes    = { hash_key = "bikeId", attribute_type = "S" }
    bookings = { hash_key = "bookingId", attribute_type = "S" }
    feedback = { hash_key = "bikeId", attribute_type = "S", range_key = "reviewId", range_key_type = "S" }
    dalscooter-user-security = { hash_key = "user_id", attribute_type = "S" }
    chat_log = { hash_key = "messageId", attribute_type = "S" }
    conversation_table = { hash_key = "conversationId", attribute_type = "S" }
    user_notifications = { hash_key = "userId", attribute_type = "S" }
  }
  suffix    = var.resource_suffix
  depends_on = [module.vpc]
}

module "dialogflow" {
  source         = "./modules/dialogflow"
  gcp_project_id = var.gcp_project_id
  suffix         = var.resource_suffix
  webhook_url    = "https://dummy-webhook-url.com"
}
module "lambda_dialogflow_webhook" {
  source              = "./lambda_functions/dialogflow_webhook"
  suffix              = var.resource_suffix
  secrets_manager_arn = data.aws_secretsmanager_secret.gcp_credentials.arn
  gcp_project_id      = var.gcp_project_id
  aws_region          = var.aws_region
  dynamodb_table_name = module.dynamodb.table_arns["bookings"]
  incoming_messages_queue_url = aws_sqs_queue.incoming_messages_queue.url
  incoming_messages_queue_arn = aws_sqs_queue.incoming_messages_queue.arn
  user_notifications_table_name = module.dynamodb.table_names["user_notifications"]
  depends_on = [
    aws_sqs_queue.incoming_messages_queue
  ]
}

module "lambda_create_bike" {
  source              = "./lambda_functions/create_bike"
  suffix              = var.resource_suffix
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

module "lambda_edit_bike" {
  source              = "./lambda_functions/edit_bike"
  suffix              = var.resource_suffix
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

module "lambda_get_bikes" {
  source              = "./lambda_functions/get_bikes"
  suffix              = var.resource_suffix
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

module "lambda_delete_bike" {
  source              = "./lambda_functions/delete_bike"
  suffix              = var.resource_suffix
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

module "lambda_book_bike" {
  source              = "./lambda_functions/book_bike"
  suffix              = var.resource_suffix
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
  booking_request_queue_url = aws_sqs_queue.booking_request_queue.id
  booking_request_queue_arn = aws_sqs_queue.booking_request_queue.arn
  user_notifications_table_name = module.dynamodb.table_names["user_notifications"]
  user_notifications_table_arn = module.dynamodb.table_arns["user_notifications"]
}

module "lambda_book_bike_approval" {
  source                    = "./lambda_functions/book_bike_approval"
  suffix                    = var.resource_suffix
  bikes_table_name          = module.dynamodb.table_names["bikes"]
  bookings_table_name       = module.dynamodb.table_names["bookings"]
  booking_request_queue_arn = aws_sqs_queue.booking_request_queue.arn
  user_notifications_table_name = module.dynamodb.table_names["user_notifications"]
  user_notifications_table_arn = module.dynamodb.table_arns["user_notifications"]
}

module "lambda_cancel_booking" {
  source              = "./lambda_functions/cancel_booking"
  suffix              = var.resource_suffix
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

module "lambda_get_user_bookings" {
  source              = "./lambda_functions/get_user_bookings"
  suffix              = var.resource_suffix
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

module "lambda_frontend_chatbot" {
  source              = "./lambda_functions/frontend_chatbot"
  suffix              = var.resource_suffix
  booking_table_name  = module.dynamodb.table_names["bookings"]
  booking_table_arn   = module.dynamodb.table_arns["bookings"]
  aws_account_id      = data.aws_caller_identity.current.account_id
  secrets_manager_arn = data.aws_secretsmanager_secret.gcp_credentials.arn
  gcp_project_id      = var.gcp_project_id
  dialogflow_location = "us-central1"
  dialogflow_agent_id = module.dialogflow.agent_id
  dialogflow_flow_id  = module.dialogflow.start_flow_id
}

module "api_gateway" {
  source              = "./modules/api_gateway"
  suffix              = var.resource_suffix
  lambda_arns = {
    get_bikes = module.lambda_get_bikes.lambda_arn
    create_bike = module.lambda_create_bike.lambda_arn
    edit_bike = module.lambda_edit_bike.lambda_arn
    delete_bike = module.lambda_delete_bike.lambda_arn
    book_bike = module.lambda_book_bike.lambda_arn
    get_user_bookings = module.lambda_get_user_bookings.lambda_arn
    cancel_booking = module.lambda_cancel_booking.lambda_arn
    frontend_chatbot = module.lambda_frontend_chatbot.lambda_arn
    dialogflow_webhook = module.lambda_dialogflow_webhook.lambda_arn
    reply_to_customer = module.lambda_reply_to_customer.lambda_arn
    get_conversations = module.lambda_get_conversations.lambda_arn
    get_messages = module.lambda_get_messages.lambda_arn
    close_conversation = module.lambda_close_conversation.lambda_arn
    notification_service = module.lambda_notification_service.lambda_arn
    get_all_bookings = module.lambda_get_all_bookings.lambda_arn
    get_bike_reviews = module.lambda_get_bike_reviews.lambda_arn
    post_bike_review = module.lambda_post_bike_review.lambda_arn
  }
  depends_on = [
    module.lambda_get_bikes,
    module.lambda_create_bike,
    module.lambda_edit_bike,
    module.lambda_delete_bike,
    module.lambda_book_bike,
    module.lambda_get_user_bookings,
    module.lambda_cancel_booking,
    module.lambda_frontend_chatbot,
    module.lambda_dialogflow_webhook,
    module.lambda_reply_to_customer,
    module.lambda_get_conversations,
    module.lambda_get_messages,
    module.lambda_close_conversation,
    module.lambda_notification_service,
    module.lambda_get_all_bookings
  ]
  stage_name = "dev"
  aws_region = var.aws_region
  cognito_user_pool_arn = module.cognito.user_pool_arn
}

module "cognito" {
  source                           = "./modules/cognito"
  user_pool_name                   = "dalscooter-user-pool"
  dalscooter_user_security_table_arn = module.dynamodb.table_arns["dalscooter-user-security"]
  user_notifications_table_name    = module.dynamodb.table_names["user_notifications"]
  user_notifications_table_arn     = module.dynamodb.table_arns["user_notifications"]
  users_table_name                 = module.dynamodb.table_names["users"]
  users_table_arn                  = module.dynamodb.table_arns["users"]
}

resource "aws_sqs_queue" "booking_request_queue" {
  name = "booking-request-queue-${var.resource_suffix}"
}

resource "aws_sqs_queue_policy" "allow_lambda_poll" {
  queue_url = aws_sqs_queue.booking_request_queue.id

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Sid = "AllowLambdaPoll",
        Effect = "Allow",
        Principal = "*",
        Action = [
          "sqs:ReceiveMessage",
          "sqs:DeleteMessage",
          "sqs:GetQueueAttributes",
          "sqs:GetQueueUrl"
        ],
        Resource = aws_sqs_queue.booking_request_queue.arn
      }
    ]
  })
}

resource "aws_sqs_queue" "incoming_messages_queue" {
  name = "incoming-messages-queue-${var.resource_suffix}"
}

output "booking_request_queue_url" {
  value = aws_sqs_queue.booking_request_queue.id
}

output "booking_request_queue_arn" {
  value = aws_sqs_queue.booking_request_queue.arn
}

output "agent_id" {
  value = module.dialogflow.agent_id
}

output "invoke_url" {
  value = module.api_gateway.invoke_url
}

output "cognito_config" {
  value = {
    user_pool_id = module.cognito.user_pool_id
    user_pool_client_id = module.cognito.user_pool_client_id
    region = var.aws_region
  }
  description = "Cognito configuration for frontend"
}

output "lambda_functions" {
  value = {
    create_bike = module.lambda_create_bike.lambda_arn
    edit_bike = module.lambda_edit_bike.lambda_arn
    get_bikes = module.lambda_get_bikes.lambda_arn
    delete_bike = module.lambda_delete_bike.lambda_arn
    book_bike = module.lambda_book_bike.lambda_arn
    get_user_bookings = module.lambda_get_user_bookings.lambda_arn
    cancel_booking = module.lambda_cancel_booking.lambda_arn
    frontend_chatbot = module.lambda_frontend_chatbot.lambda_arn
    dialogflow_webhook = module.lambda_dialogflow_webhook.lambda_arn
    reply_to_customer = module.lambda_reply_to_customer.lambda_arn
    get_conversations = module.lambda_get_conversations.lambda_arn
    get_messages = module.lambda_get_messages.lambda_arn
    close_conversation = module.lambda_close_conversation.lambda_arn
    notification_service = module.lambda_notification_service.lambda_arn
    get_all_bookings = module.lambda_get_all_bookings.lambda_arn
    get_bike_reviews = module.lambda_get_bike_reviews.lambda_arn
    post_bike_review = module.lambda_post_bike_review.lambda_arn
  }
}

output "dialogflow_cx_agent" {
  value = {
    agent_id = module.dialogflow.agent_id
    agent_name = module.dialogflow.agent_name
    start_flow_id = module.dialogflow.start_flow_id
    webhook_url = "${module.api_gateway.invoke_url}/chat"
  }
  description = "DialogFlow CX Agent information for frontend integration"
}
output "gcp_project_id" {
  value = var.gcp_project_id
  description = "GCP Project ID for DialogFlow CX integration"
}

module "lambda_assign_franchise" {
  source              = "./lambda_functions/assign_franchise"
  suffix              = var.resource_suffix
  conversation_table_name = module.dynamodb.table_names["conversation_table"]
  conversation_table_arn  = module.dynamodb.table_arns["conversation_table"]
  user_pool_id        = module.cognito.user_pool_id
  incoming_messages_queue_arn = aws_sqs_queue.incoming_messages_queue.arn
}

resource "aws_lambda_event_source_mapping" "assign_franchise_sqs_trigger" {
  event_source_arn = aws_sqs_queue.incoming_messages_queue.arn
  function_name    = module.lambda_assign_franchise.lambda_arn
  enabled          = true
  batch_size       = 1
}

resource "aws_iam_role_policy" "assign_franchise_sqs_policy" {
  name   = "assign_franchise_sqs_policy-${var.resource_suffix}"
  role   = module.lambda_assign_franchise.lambda_role_id
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "sqs:ReceiveMessage",
          "sqs:DeleteMessage",
          "sqs:GetQueueAttributes",
          "sqs:GetQueueUrl"
        ],
        Resource = aws_sqs_queue.incoming_messages_queue.arn
      },
      {
        Effect = "Allow",
        Action = [
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:GetItem"
        ],
        Resource = module.dynamodb.table_arns["conversation_table"]
      },
      {
        Effect = "Allow",
        Action = [
          "cognito-idp:ListUsers"
        ],
        Resource = module.cognito.user_pool_arn
      }
    ]
  })
}

module "lambda_reply_to_customer" {
  source              = "./lambda_functions/reply_to_customer"
  suffix              = var.resource_suffix
  chat_log_table_name = module.dynamodb.table_names["chat_log"]
  chat_log_table_arn  = module.dynamodb.table_arns["chat_log"]
  conversation_table_name = module.dynamodb.table_names["conversation_table"]
  conversation_table_arn  = module.dynamodb.table_arns["conversation_table"]
}

module "lambda_get_conversations" {
  source              = "./lambda_functions/get_conversations"
  suffix              = var.resource_suffix
  conversation_table_name = module.dynamodb.table_names["conversation_table"]
  conversation_table_arn  = module.dynamodb.table_arns["conversation_table"]
}

module "lambda_get_messages" {
  source              = "./lambda_functions/get_messages"
  suffix              = var.resource_suffix
  chat_log_table_name = module.dynamodb.table_names["chat_log"]
  chat_log_table_arn  = module.dynamodb.table_arns["chat_log"]
}

module "lambda_close_conversation" {
  source              = "./lambda_functions/close_conversation"
  suffix              = var.resource_suffix
  conversation_table_name = module.dynamodb.table_names["conversation_table"]
  conversation_table_arn  = module.dynamodb.table_arns["conversation_table"]
}

module "lambda_notification_service" {
  source              = "./lambda_functions/notification_service"
  suffix              = var.resource_suffix
  user_notifications_table_name = module.dynamodb.table_names["user_notifications"]
  user_notifications_table_arn  = module.dynamodb.table_arns["user_notifications"]
}

module "lambda_get_all_bookings" {
  source              = "./lambda_functions/get_all_bookings"
  bookings_table_name = module.dynamodb.table_names["bookings"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

# Analytics Infrastructure
module "analytics" {
  source              = "./modules/analytics"
  suffix              = var.resource_suffix
  gcp_project_id      = var.gcp_project_id
  gcp_region          = var.gcp_region
  users_table_name    = module.dynamodb.table_names["users"]
  bikes_table_name    = module.dynamodb.table_names["bikes"]
  bookings_table_name = module.dynamodb.table_names["bookings"]
  users_table_arn     = module.dynamodb.table_arns["users"]
  bikes_table_arn     = module.dynamodb.table_arns["bikes"]
  bookings_table_arn  = module.dynamodb.table_arns["bookings"]
}

module "lambda_get_bike_reviews" {
  source              = "./lambda_functions/get_bike_reviews"
  suffix              = var.resource_suffix
  feedback_table_name = module.dynamodb.table_names["feedback"]
  feedback_table_arn  = module.dynamodb.table_arns["feedback"]
}

module "lambda_post_bike_review" {
  source              = "./lambda_functions/post_bike_review"
  suffix              = var.resource_suffix
  feedback_table_name = module.dynamodb.table_names["feedback"]
  feedback_table_arn  = module.dynamodb.table_arns["feedback"]
  user_pool_arn       = module.cognito.user_pool_arn
  user_pool_id        = module.cognito.user_pool_id
}

