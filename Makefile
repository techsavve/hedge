# Managed by cratbox.
.PHONY: setup build test up down logs ps prod-up prod-down

setup:
	node scripts/workspace.mjs setup

build:
	node scripts/workspace.mjs build

test:
	node scripts/workspace.mjs test

up:
	docker compose up --build -d

down:
	docker compose down

logs:
	docker compose logs -f

ps:
	docker compose ps

# The whole stack with production settings (docker-compose.prod.yml).
prod-up:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d

prod-down:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml down
