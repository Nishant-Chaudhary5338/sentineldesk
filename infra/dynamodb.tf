resource "aws_dynamodb_table" "calls" {
  name         = "${var.project}-calls"
  billing_mode = "PAY_PER_REQUEST" # free-tier friendly, no provisioned capacity
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }
}

resource "aws_dynamodb_table" "fraud_events" {
  name         = "${var.project}-fraud-events"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  attribute {
    name = "status"
    type = "S"
  }

  # Query open events for the review queue without scanning.
  global_secondary_index {
    name            = "by-status"
    hash_key        = "status"
    projection_type = "ALL"
  }
}
