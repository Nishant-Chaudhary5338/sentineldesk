.PHONY: up down build-lambdas deploy destroy api-url test test-services logs

# Start LocalStack (free local AWS)
up:
	docker compose up -d
	@echo "LocalStack starting on http://localhost:4566"

down:
	docker compose down

# Bundle the Lambda handlers into services/dist/<name>
build-lambdas:
	cd services && npm run build:lambdas

# Provision everything on LocalStack (DynamoDB + Lambda + HTTP API)
deploy: build-lambdas
	cd infra && terraform init -input=false && terraform apply -auto-approve
	@echo ""
	@echo "Set NEXT_PUBLIC_SOURCE=api and NEXT_PUBLIC_API_URL to:"
	@cd infra && terraform output -raw api_endpoint

destroy:
	cd infra && terraform destroy -auto-approve

api-url:
	@cd infra && terraform output -raw api_endpoint

# Backend unit tests (scorer + mocked-DynamoDB handlers)
test-services:
	cd services && npm test

# Frontend unit + e2e
test:
	npm run test:run
	npm run e2e

logs:
	docker compose logs -f localstack
