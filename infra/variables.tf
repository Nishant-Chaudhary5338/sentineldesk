variable "project" {
  type    = string
  default = "sentineldesk"
}

variable "region" {
  type    = string
  default = "us-east-1"
}

# When true, all AWS calls target LocalStack on localhost:4566 (free, local).
# Flip to false (and use real creds) to deploy to real AWS free tier in Phase 8.
variable "use_localstack" {
  type    = bool
  default = true
}

variable "localstack_endpoint" {
  type    = string
  default = "http://localhost:4566"
}

# Path to the built Lambda bundles (services/dist/<name>).
variable "lambda_dist" {
  type    = string
  default = "../services/dist"
}
