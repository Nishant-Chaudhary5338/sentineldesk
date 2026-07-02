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
