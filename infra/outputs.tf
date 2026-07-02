output "api_endpoint" {
  description = "Base URL for the HTTP API. Set NEXT_PUBLIC_API_URL to this."
  value       = aws_apigatewayv2_api.http.api_endpoint
}

output "calls_table" {
  value = aws_dynamodb_table.calls.name
}

output "fraud_events_table" {
  value = aws_dynamodb_table.fraud_events.name
}

output "fraud_alerts_topic" {
  value = aws_sns_topic.fraud_alerts.arn
}

output "fraud_review_queue" {
  value = aws_sqs_queue.fraud_review.url
}
