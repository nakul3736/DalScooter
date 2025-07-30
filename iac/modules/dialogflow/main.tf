# DialogFlow CX Agent
resource "google_dialogflow_cx_agent" "agent" {
  display_name               = "DALScooterChatbot"
  location                   = "us-central1"
  default_language_code      = "en"
  time_zone                  = "America/Halifax"
  description                = "Chatbot for DALScooter project - supports guests, customers, and franchise operators"
  avatar_uri                 = "https://cloud.google.com/_static/images/cloud/icons/favicons/onecloud/super_cloud.png"
  project                    = var.gcp_project_id
}

# Webhook Configuration
resource "google_dialogflow_cx_webhook" "webhook" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "DALScooterWebhook"
  
  generic_web_service {
    uri = "${var.webhook_url}/chat"
  }
}

# Entity Types
resource "google_dialogflow_cx_entity_type" "booking_reference" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "BookingReference"
  kind         = "KIND_REGEXP"
  entities {
    value = "([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})"
    synonyms = ["([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})"]
  }
}

resource "google_dialogflow_cx_entity_type" "user_concern" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "UserConcern"
  kind         = "KIND_MAP"
  entities {
    value = "bike_issue"
    synonyms = ["bike_issue", "bike problem", "bike not working", "bike malfunction", "bike broken"]
  }
  entities {
    value = "payment_issue"
    synonyms = ["payment_issue", "payment problem", "billing issue", "charge error", "payment failed"]
  }
  entities {
    value = "booking_issue"
    synonyms = ["booking_issue", "booking problem", "can't book", "booking error", "reservation issue"]
  }
  entities {
    value = "general_help"
    synonyms = ["general_help", "need help", "assistance", "support", "help"]
  }
}

resource "google_dialogflow_cx_entity_type" "navigation_pages" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "NavigationPages"
  kind         = "KIND_MAP"
  entities {
    value = "register"
    synonyms = ["register", "sign up", "create account", "register account", "new user"]
  }
  entities {
    value = "login"
    synonyms = ["login", "sign in", "log in", "authenticate"]
  }
  entities {
    value = "catalog"
    synonyms = ["catalog", "bikes", "scooters", "available bikes", "bike list"]
  }
  entities {
    value = "profile"
    synonyms = ["profile", "my profile", "account", "user profile", "my account"]
  }
  entities {
    value = "contact"
    synonyms = ["contact", "contact us", "get in touch", "support"]
  }
}

# Add user_id entity for UUID
resource "google_dialogflow_cx_entity_type" "user_id" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "user_id"
  kind         = "KIND_REGEXP"
  entities {
    value    = "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}"
    synonyms = ["[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}"]
  }
}

# Intents
resource "google_dialogflow_cx_intent" "navigation_intent" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "NavigationIntent"
  description  = "Handle navigation requests for all user types"
  priority     = 500000
  
  training_phrases {
    parts {
      text = "How do I register? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "Where is the sign up button? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "How do I login? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "Where can I find bikes? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "How do I navigate to my profile? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "Show me the catalog [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  parameters {
    id          = "page"
    entity_type = google_dialogflow_cx_entity_type.navigation_pages.id
  }
  parameters {
    id          = "user_id"
    entity_type = google_dialogflow_cx_entity_type.user_id.id
  }
}

resource "google_dialogflow_cx_intent" "get_bike_access_code_intent" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "GetBikeAccessCodeIntent"
  description  = "Get bike access code and duration for customers"
  priority     = 500000
  
  training_phrases {
    parts {
      text = "What is my bike access code for booking b749f7b6-aefd-46c7-841f-5e525e197656? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "I need the access code for b749f7b6-aefd-46c7-841f-5e525e197656 [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "How do I unlock my bike? My booking reference is b749f7b6-aefd-46c7-841f-5e525e197656 [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "Access code for booking reference b749f7b6-aefd-46c7-841f-5e525e197656 [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  parameters {
    id          = "booking_ref"
    entity_type = google_dialogflow_cx_entity_type.booking_reference.id
  }
  parameters {
    id          = "user_id"
    entity_type = google_dialogflow_cx_entity_type.user_id.id
  }
}

resource "google_dialogflow_cx_intent" "franchise_bike_details_intent" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "FranchiseBikeDetailsIntent"
  description  = "Get bike number and duration for franchise operators"
  priority     = 500000
  
  training_phrases {
    parts {
      text = "What bike number is booked for b749f7b6-aefd-46c7-841f-5e525e197656? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "Show me bike details for booking b749f7b6-aefd-46c7-841f-5e525e197656 [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "Which bike is reserved for reference b749f7b6-aefd-46c7-841f-5e525e197656? [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  training_phrases {
    parts {
      text = "Get bike info for b749f7b6-aefd-46c7-841f-5e525e197656 [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  
  parameters {
    id          = "booking_ref"
    entity_type = google_dialogflow_cx_entity_type.booking_reference.id
  }
  parameters {
    id          = "user_id"
    entity_type = google_dialogflow_cx_entity_type.user_id.id
  }
}

resource "google_dialogflow_cx_intent" "customer_support_intent" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "CustomerSupportIntent"
  description  = "Handle customer support requests and communicate with franchise"
  priority     = 500000
  
  training_phrases {
    parts {
      text = "I have a bike issue for booking "
    }
    parts {
      text = "b749f7b6-aefd-46c7-841f-5e525e197656"
      parameter_id = "booking_ref"
    }
    parts {
      text = " [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  training_phrases {
    parts {
      text = "I need help with payment problem for booking "
    }
    parts {
      text = "b749f7b6-aefd-46c7-841f-5e525e197656"
      parameter_id = "booking_ref"
    }
    parts {
      text = " [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  training_phrases {
    parts {
      text = "Can you help me with booking issue for booking "
    }
    parts {
      text = "b749f7b6-aefd-46c7-841f-5e525e197656"
      parameter_id = "booking_ref"
    }
    parts {
      text = " [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  training_phrases {
    parts {
      text = "I need support for booking "
    }
    parts {
      text = "b749f7b6-aefd-46c7-841f-5e525e197656"
      parameter_id = "booking_ref"
    }
    parts {
      text = " [USERID:14e87418-4061-703b-3598-c39392c660b1]"
    }
    repeat_count = 1
  }
  parameters {
    id          = "concern"
    entity_type = google_dialogflow_cx_entity_type.user_concern.id
  }
  parameters {
    id          = "booking_ref"
    entity_type = google_dialogflow_cx_entity_type.booking_reference.id
  }
  parameters {
    id          = "user_id"
    entity_type = google_dialogflow_cx_entity_type.user_id.id
  }
}

# Create our main flow with all transition routes
resource "google_dialogflow_cx_flow" "start_flow" {
  parent       = google_dialogflow_cx_agent.agent.id
  display_name = "Main Flow"
  description  = "Main flow for handling DALScooter user interactions"
  
  nlu_settings {
    classification_threshold = 0.3
    model_type = "MODEL_TYPE_STANDARD"
  }
  
  # Add ALL transition routes directly to the flow
  transition_routes {
    intent = google_dialogflow_cx_intent.navigation_intent.id
    trigger_fulfillment {
      webhook = google_dialogflow_cx_webhook.webhook.id
      tag = "navigation_tag"
    }
  }
  
  transition_routes {
    intent = google_dialogflow_cx_intent.get_bike_access_code_intent.id
    trigger_fulfillment {
      webhook = google_dialogflow_cx_webhook.webhook.id
      tag = "bike_access_code_tag"
    }
  }
  
  transition_routes {
    intent = google_dialogflow_cx_intent.franchise_bike_details_intent.id
    trigger_fulfillment {
      webhook = google_dialogflow_cx_webhook.webhook.id
      tag = "franchise_bike_details_tag"
    }
  }
  
  transition_routes {
    intent = google_dialogflow_cx_intent.customer_support_intent.id
    trigger_fulfillment {
      webhook = google_dialogflow_cx_webhook.webhook.id
      tag = "customer_support_tag"
    }
  }
  
  # Event handlers
  event_handlers {
    event = "sys.no-match-default"
    trigger_fulfillment {
      messages {
        text {
          text = ["I didn't understand that. I can help you with navigation, bike access codes, booking details, or customer support. How can I assist you?"]
        }
      }
    }
  }
  
  event_handlers {
    event = "sys.no-input-default"
    trigger_fulfillment {
      messages {
        text {
          text = ["I'm here to help! You can ask me about navigation, bike access codes, booking information, or customer support."]
        }
      }
    }
  }
}

# Add a welcome page to the start flow
resource "google_dialogflow_cx_page" "welcome_page" {
  parent       = google_dialogflow_cx_flow.start_flow.id
  display_name = "Welcome Page"
  
  entry_fulfillment {
    messages {
      text {
        text = ["Welcome to DALScooter! I can help you with navigation, bike access codes, booking details, and customer support. How can I assist you?"]
      }
    }
  }
}

# Variables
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

# Outputs
output "agent_id" {
  value = google_dialogflow_cx_agent.agent.id
}

output "agent_name" {
  value = google_dialogflow_cx_agent.agent.name
}

output "start_flow_id" {
  value = google_dialogflow_cx_flow.start_flow.id
}

output "webhook_id" {
  value = google_dialogflow_cx_webhook.webhook.id
}

output "webhook_url" {
  value = google_dialogflow_cx_webhook.webhook.generic_web_service[0].uri
}
