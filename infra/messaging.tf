# ------------------------------------------------------------------ #
# Event-driven fraud pipeline:                                        #
#   create-call → EventBridge (CallScored)                            #
#     → rule filters high-risk → SNS topic                            #
#       → SQS review queue (+ DLQ) → queue-writer Lambda              #
#         → fraud-events table                                        #
# ------------------------------------------------------------------ #

# --- EventBridge rule: only high-risk bands fan out ---
resource "aws_cloudwatch_event_rule" "high_risk" {
  name           = "${var.project}-high-risk-calls"
  description    = "Route high-risk CallScored events to the fraud pipeline"
  event_bus_name = "default"
  event_pattern = jsonencode({
    source        = ["sentineldesk.calls"]
    "detail-type" = ["CallScored"]
    detail = {
      risk = { band = ["danger", "critical"] }
    }
  })
}

resource "aws_cloudwatch_event_target" "to_sns" {
  rule           = aws_cloudwatch_event_rule.high_risk.name
  event_bus_name = "default"
  arn            = aws_sns_topic.fraud_alerts.arn
}

# --- SNS topic (fan-out point) ---
resource "aws_sns_topic" "fraud_alerts" {
  name = "${var.project}-fraud-alerts"
}

resource "aws_sns_topic_policy" "fraud_alerts" {
  arn = aws_sns_topic.fraud_alerts.arn
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "events.amazonaws.com" }
      Action    = "sns:Publish"
      Resource  = aws_sns_topic.fraud_alerts.arn
    }]
  })
}

# --- SQS review queue + dead-letter queue ---
resource "aws_sqs_queue" "fraud_dlq" {
  name = "${var.project}-fraud-review-dlq"
}

resource "aws_sqs_queue" "fraud_review" {
  name                       = "${var.project}-fraud-review"
  visibility_timeout_seconds = 30
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.fraud_dlq.arn
    maxReceiveCount     = 3
  })
}

resource "aws_sqs_queue_policy" "fraud_review" {
  queue_url = aws_sqs_queue.fraud_review.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "sns.amazonaws.com" }
      Action    = "sqs:SendMessage"
      Resource  = aws_sqs_queue.fraud_review.arn
      Condition = { ArnEquals = { "aws:SourceArn" = aws_sns_topic.fraud_alerts.arn } }
    }]
  })
}

resource "aws_sns_topic_subscription" "sqs" {
  topic_arn = aws_sns_topic.fraud_alerts.arn
  protocol  = "sqs"
  endpoint  = aws_sqs_queue.fraud_review.arn
}

# --- queue-writer Lambda (SQS-triggered) ---
data "archive_file" "queue_writer" {
  type        = "zip"
  source_dir  = "${var.lambda_dist}/queue-writer"
  output_path = "${path.module}/.build/queue-writer.zip"
}

resource "aws_lambda_function" "queue_writer" {
  function_name = "${var.project}-queue-writer"
  role          = aws_iam_role.lambda.arn
  handler       = "index.handler"
  runtime       = "nodejs20.x"
  timeout       = 10

  filename         = data.archive_file.queue_writer.output_path
  source_code_hash = data.archive_file.queue_writer.output_base64sha256

  environment {
    variables = {
      FRAUD_EVENTS_TABLE = aws_dynamodb_table.fraud_events.name
      AWS_ENDPOINT_URL   = local.runtime_endpoint
    }
  }
}

resource "aws_lambda_event_source_mapping" "sqs_to_writer" {
  event_source_arn                   = aws_sqs_queue.fraud_review.arn
  function_name                      = aws_lambda_function.queue_writer.arn
  batch_size                         = 5
  function_response_types            = ["ReportBatchItemFailures"]
  maximum_batching_window_in_seconds = 2
}
