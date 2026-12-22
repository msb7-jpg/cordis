.DEFAULT_GOAL := help
.PHONY: help dev build test test-e2e check typecheck format format-check lint analyze win-app win-tauri-dev win-tauri-build prepare-win-bundle win-exe prepare-linux-bundle linux-bundle tauri-dev tauri-build

MONOREPO := new-holyrics
UI_DIR := $(MONOREPO)/apps/ui

help: ## Mostra todos os comandos disponiveis
	@echo ""
	@echo "LumenLite - Comandos Disponiveis"
	@echo "=================================="
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'
	@echo ""

dev: ## Sobe Daemon (:4040) + UI Web (:3000) em modo desenvolvimento
	cd $(MONOREPO) && bun run dev

build: ## Gera build de producao Web (UI + Broadcast)
	cd $(MONOREPO) && bun run build

test: ## Executa toda a suite de testes unitarios/integracao (bun test)
	cd $(MONOREPO) && bun test

test-e2e: ## Executa os testes E2E Playwright (UI + Daemon + WCAG a11y)
	cd $(MONOREPO) && bun run test:e2e

typecheck: ## Executa verificacao estrita de tipos TypeScript (tsc --noEmit)
	cd $(MONOREPO) && bun run typecheck

format: ## Formata o codigo automaticamente com Biome
	cd $(MONOREPO) && bun run format

format-check: ## Verifica formatacao com Biome (zero-overlap gate)
	cd $(MONOREPO) && bun run format:check

lint: ## Executa ESLint (id-length, max-lines, boundaries, signals, component-exports, jsdoc/tsdoc, typed strings)
	cd $(MONOREPO) && bun run lint

analyze: ## Executa Fallow (dead-code, dupes, cyclomatic/cognitive health)
	cd $(MONOREPO) && bun run analyze

check: ## Executa todos os gates mecanicos (tsc, biome, eslint, fallow, bun test)
	cd $(MONOREPO) && bun run typecheck
	cd $(MONOREPO) && bun run format:check
	cd $(MONOREPO) && bun run lint
	cd $(MONOREPO) && bun run analyze
	cd $(MONOREPO) && bun test

win-app: ## [Windows] Sobe Daemon + UI no WSL e abre janela desktop limpa via Edge (--app)
	@echo "Iniciando Daemon + UI no WSL e abrindo janela nativa no Windows..."
	@cd $(MONOREPO) && ( \
		bun run dev & \
		DEV_PID=$$!; \
		trap "kill $$DEV_PID 2>/dev/null || true" EXIT INT TERM; \
		echo "Aguardando Vite responder em http://localhost:3000 ..."; \
		for i in $$(seq 1 40); do \
			if curl -sf http://localhost:3000 >/dev/null 2>&1; then break; fi; \
			sleep 0.5; \
		done; \
		powershell.exe -NoProfile -Command "Start-Process 'msedge.exe' -ArgumentList '--app=http://localhost:3000','--window-size=1440,900'" || true; \
		wait $$DEV_PID \
	)

win-tauri-dev: ## [Windows] Sobe Daemon no WSL e roda Tauri v2 nativo no Windows (requer Rust MSVC no Windows)
	@echo "Iniciando Daemon no WSL e executando Tauri dev no host Windows..."
	@cd $(MONOREPO) && ( \
		bun run dev:daemon & \
		DAEMON_PID=$$!; \
		trap "kill $$DAEMON_PID 2>/dev/null || true" EXIT INT TERM; \
		WIN_PATH=$$(wslpath -w "$$(pwd)/apps/ui"); \
		powershell.exe -NoProfile -Command "Set-Location '$$WIN_PATH'; cargo tauri dev" || { \
			echo ""; \
			echo "[AVISO] 'cargo tauri' nao encontrado no Windows. Instale Rust MSVC via winget ou use 'make win-app'."; \
			exit 1; \
		}; \
		wait $$DAEMON_PID \
	)

win-tauri-build: ## [Windows] Compila o executavel .exe / instalador Tauri v2 nativo no Windows
	@WIN_PATH=$$(wslpath -w "$$(pwd)/$(UI_DIR)"); \
	powershell.exe -NoProfile -Command "Set-Location '$$WIN_PATH'; cargo tauri build"

prepare-win-bundle: ## Empacota UI, Broadcast, semente biblica e sidecar Windows (lumen-daemon.exe)
	cd $(MONOREPO) && bun run prepare:win

win-exe: prepare-win-bundle ## Gera instalador NSIS Windows (.exe) em new-holyrics/dist-release/
	@mkdir -p $(MONOREPO)/dist-release
	@UNAME_S=$$(uname -s); \
	if [ "$$UNAME_S" = "Linux" ]; then \
		MISSING=""; \
		for tool in cargo cargo-xwin makensis lld; do \
			command -v $$tool >/dev/null 2>&1 || MISSING="$$MISSING $$tool"; \
		done; \
		if [ -n "$$MISSING" ]; then \
			echo ""; \
			echo "[AVISO] Ferramentas ausentes para cross-compile Windows no Linux:$$MISSING"; \
			echo "Instale uma unica vez no Ubuntu com:"; \
			echo "  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y"; \
			echo "  source \$$HOME/.cargo/env && rustup target add x86_64-pc-windows-msvc"; \
			echo "  cargo install --locked cargo-xwin tauri-cli"; \
			echo "  sudo apt-get update && sudo apt-get install -y nsis lld llvm"; \
			exit 1; \
		fi; \
		cd $(UI_DIR) && cargo tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc --bundles nsis && \
		cp src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/*-setup.exe ../../dist-release/; \
	else \
		cd $(UI_DIR) && cargo tauri build --bundles nsis && \
		cp src-tauri/target/release/bundle/nsis/*-setup.exe ../../dist-release/; \
	fi
	@echo "[OK] Instalador salvo em $(MONOREPO)/dist-release/"

prepare-linux-bundle: ## Empacota UI, Broadcast, semente biblica e sidecar Linux (lumen-daemon)
	cd $(MONOREPO) && bun run prepare:linux

linux-bundle: prepare-linux-bundle ## Gera pacotes Linux (.AppImage e .deb) em new-holyrics/dist-release/
	@mkdir -p $(MONOREPO)/dist-release
	@UNAME_S=$$(uname -s); \
	if [ "$$UNAME_S" != "Linux" ]; then \
		echo "[ERRO] O empacotamento Linux (.AppImage/.deb) deve ser executado em host Linux."; \
		exit 1; \
	fi
	cd $(UI_DIR) && cargo tauri build --bundles appimage,deb && \
	cp src-tauri/target/release/bundle/appimage/*.AppImage ../../dist-release/ && \
	cp src-tauri/target/release/bundle/deb/*.deb ../../dist-release/
	@echo "[OK] Pacotes Linux salvos em $(MONOREPO)/dist-release/"

tauri-dev: ## [Linux WSLg / macOS] Sobe Daemon + janela nativa Tauri v2
	cd $(MONOREPO) && bun run tauri:dev

tauri-build: ## [Linux WSLg / macOS] Compila pacote desktop nativo Tauri v2
	cd $(MONOREPO) && bun run tauri:build
