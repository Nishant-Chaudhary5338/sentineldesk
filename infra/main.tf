provider "aws" {
  region = var.region

  # LocalStack wiring — dummy creds + local endpoints, skip real validations.
  access_key                  = var.use_localstack ? "test" : null
  secret_key                  = var.use_localstack ? "test" : null
  skip_credentials_validation = var.use_localstack
  skip_metadata_api_check     = var.use_localstack
  skip_requesting_account_id  = var.use_localstack
  s3_use_path_style           = var.use_localstack

  dynamic "endpoints" {
    for_each = var.use_localstack ? [1] : []
    content {
      dynamodb   = var.localstack_endpoint
      lambda     = var.localstack_endpoint
      apigatewayv2 = var.localstack_endpoint
      iam        = var.localstack_endpoint
      sts        = var.localstack_endpoint
      cloudwatch = var.localstack_endpoint
      logs       = var.localstack_endpoint
    }
  }
}

locals {
  # Lambdas need the LocalStack endpoint at runtime to reach DynamoDB.
  runtime_endpoint = var.use_localstack ? var.localstack_endpoint : ""
  handlers         = ["pindrop-score", "create-call", "list-calls"]
}
