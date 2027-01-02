.DEFAULT_GOAL := help
.PHONY: help dev build test test-e2e check typecheck format format-check lint analyze storybook storybook-build watch-workflow win win-app win-tauri-dev win-tauri-build prepare-win-bundle win-exe prepare-linux-bundle linux-bundle tauri-dev tauri-build

UI_DIR := apps/ui
DEV_DAEMON_PORT ?= 4041

help: ## Mostra todos os comandos disponiveis
	@echo ""
	@echo "Cordis - Comandos Disponiveis"
	@echo "============================="
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'
	@echo ""

dev: ## Sobe Daemon (:4040) + UI Web (:3000) em modo desenvolvimento
	./scripts/dev.sh

build: ## Gera build de producao Web (UI + Broadcast)
	bun run build

test: ## Executa toda a suite de testes unitarios/integracao (bun test)
	bun test

test-e2e: ## Executa os testes E2E Playwright (UI + Daemon + WCAG a11y)
	bun run test:e2e

screenshots: ## Captura screenshots atualizados de todas as areas do Cordis
	bun run screenshots

link-dev: ## Registra cordis-cli via bun link sem colidir com o app instalado
	bun run link:dev

typecheck: ## Executa verificacao estrita de tipos TypeScript (tsc --noEmit)
	bun run typecheck

format: ## Formata o codigo automaticamente com Biome
	bun run format

format-check: ## Verifica formatacao com Biome (zero-overlap gate)
	bun run format:check

lint: ## Executa ESLint (id-length, max-lines, boundaries, signals, component-exports, jsdoc/tsdoc, typed strings)
	bun run lint

analyze: ## Executa Fallow (dead-code, dupes, cyclomatic/cognitive health)
	bun run analyze

watch-workflow: ## Acompanha o workflow release-desktop.yml via gh CLI ate finalizar
	./scripts/watch-workflow.sh $(ARGS)

check: ## Executa todos os gates mecanicos (tsc, biome, eslint, fallow, bun test)
	bun run typecheck
	bun run format:check
	bun run lint
	bun run analyze
	CI=true bun test

storybook: ## Inicia o Storybook em modo desenvolvimento (:6006)
	bun run storybook

storybook-build: ## Gera o build estatico do Storybook em storybook-static/
	bun run build-storybook

win: win-app ## [Windows] Alias para win-app

win-app: ## [Windows] Sobe Daemon + UI no WSL e abre janela desktop limpa via Edge (--app)
	@echo "Iniciando Daemon (:$(DEV_DAEMON_PORT)) + UI (:3000) no WSL e abrindo janela nativa no Windows..."
	@( \
		PORT=$(DEV_DAEMON_PORT) ./scripts/dev.sh & \
		DEV_PID=$$!; \
		trap "kill -TERM $$DEV_PID 2>/dev/null || true; exit 130" INT TERM; \
		echo "Aguardando UI (http://localhost:3000) e Daemon (http://localhost:$(DEV_DAEMON_PORT)/api/status) ..."; \
		READY=0; \
		for i in $$(seq 1 40); do \
			if ! kill -0 $$DEV_PID 2>/dev/null; then \
				echo "[ERRO] O script dev.sh encerrou antes de inicializar UI e Daemon." >&2; \
				wait $$DEV_PID; \
				exit $$?; \
			fi; \
			if curl -sf http://localhost:3000 >/dev/null 2>&1 && curl -sf http://localhost:$(DEV_DAEMON_PORT)/api/status >/dev/null 2>&1; then \
				READY=1; \
				break; \
			fi; \
			sleep 0.5; \
		done; \
		if [ "$$READY" -eq 1 ]; then \
			echo "UI e Daemon prontos. Abrindo janela no Windows..."; \
			powershell.exe -NoProfile -Command "Start-Process 'msedge.exe' -ArgumentList '--app=http://localhost:3000','--window-size=1440,900'" || true; \
		else \
			echo "[ERRO] Timeout aguardando UI (:3000) e Daemon (:$(DEV_DAEMON_PORT)/api/status)." >&2; \
			kill -TERM $$DEV_PID 2>/dev/null || true; \
			wait $$DEV_PID 2>/dev/null || true; \
			exit 1; \
		fi; \
		wait $$DEV_PID \
	)

win-tauri-dev: ## [Windows] Sobe Daemon no WSL e roda Tauri v2 nativo no Windows (requer Rust MSVC no Windows)
	@echo "Iniciando Daemon no WSL e executando Tauri dev no host Windows..."
	@( \
		fuser -k -9 4040/tcp 2>/dev/null || true; \
		pkill -9 -f "bun.*src/index.ts" 2>/dev/null || true; \
		bun run dev:daemon & \
		DAEMON_PID=$$!; \
		trap "kill -TERM $$DAEMON_PID 2>/dev/null || true; fuser -k -9 4040/tcp 2>/dev/null || true" EXIT INT TERM; \
		WIN_PATH=$$(wslpath -w "$$(pwd)/$(UI_DIR)"); \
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

prepare-win-bundle: ## Empacota UI, Broadcast, semente biblica e sidecar Windows (cordis-daemon.exe)
	bun run prepare:win

win-exe: prepare-win-bundle ## Gera instalador NSIS Windows (.exe) em dist-release/
	@mkdir -p dist-release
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
		cp src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/*-setup.exe ../../../dist-release/; \
	else \
		cd $(UI_DIR) && cargo tauri build --bundles nsis && \
		cp src-tauri/target/release/bundle/nsis/*-setup.exe ../../../dist-release/; \
	fi
	@echo "[OK] Instalador salvo em dist-release/"

prepare-linux-bundle: ## Empacota UI, Broadcast, semente biblica e sidecar Linux (cordis-daemon)
	bun run prepare:linux

linux-bundle: prepare-linux-bundle ## Gera pacotes Linux (.AppImage e .deb) em dist-release/
	@mkdir -p dist-release
	@UNAME_S=$$(uname -s); \
	if [ "$$UNAME_S" != "Linux" ]; then \
		echo "[ERRO] O empacotamento Linux (.AppImage/.deb) deve ser executado em host Linux."; \
		exit 1; \
	fi
	cd $(UI_DIR) && cargo tauri build --bundles appimage,deb && \
	cp src-tauri/target/release/bundle/appimage/*.AppImage ../../../dist-release/ && \
	cp src-tauri/target/release/bundle/deb/*.deb ../../../dist-release/
	@echo "[OK] Pacotes Linux salvos em dist-release/"

tauri-dev: ## [Linux WSLg / macOS] Sobe Daemon + janela nativa Tauri v2
	bun run tauri:dev

tauri-build: ## [Linux WSLg / macOS] Compila pacote desktop nativo Tauri v2
	bun run tauri:build
