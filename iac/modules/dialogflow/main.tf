resource "google_dialogflow_agent" "agent" {
  display_name          = "DALScooterChatbot-${var.suffix}"
  default_language_code = "en-US"
  time_zone             = "America/Halifax"
  description           = "Chatbot for DALScooter project"
  project               = var.gcp_project_id
}

resource "google_dialogflow_fulfillment" "fulfillment" {
  display_name = "WebhookFulfillment-${var.suffix}"
  project      = var.gcp_project_id
  enabled      = true

  generic_web_service {
    uri = var.webhook_url
  }
  depends_on = [google_dialogflow_agent.agent]
}

variable "gcp_project_id" {
  description = "GCP project ID"
  type        = string
}

variable "suffix" {
  description = "Suffix for resource names"
  type        = string
}

variable "webhook_url" {
  description = "Webhook URL for fulfillment"
  type        = string
}

output "agent_id" {
  value = google_dialogflow_agent.agent.id
}
