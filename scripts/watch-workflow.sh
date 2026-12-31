#!/usr/bin/env bash
set -euo pipefail

WORKFLOW="release-desktop.yml"
REF=""
POLL_SECONDS=10
WAIT_FOR_PASS=false

usage() {
  cat <<'EOF'
Usage: scripts/watch-workflow.sh [options]

Watches a GitHub Actions workflow run via `gh` and prints failed logs on failure.

Options:
  -w, --workflow <file>   Workflow file name (default: release-desktop.yml)
  -r, --ref <ref>         Branch or tag to match (default: current HEAD tag or branch)
  -p, --poll <seconds>    Poll interval while waiting for a run (default: 10)
  --wait-for-pass         Keep watching subsequent runs until one succeeds
  -h, --help              Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -w|--workflow)
      WORKFLOW="$2"
      shift 2
      ;;
    -r|--ref)
      REF="$2"
      shift 2
      ;;
    -p|--poll)
      POLL_SECONDS="$2"
      shift 2
      ;;
    --wait-for-pass)
      WAIT_FOR_PASS=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: gh CLI is required." >&2
  exit 1
fi

if [[ -z "$REF" ]]; then
  REF="$(git tag --points-at HEAD | sort -V | tail -n 1 || true)"
  if [[ -z "$REF" ]]; then
    REF="$(git rev-parse --abbrev-ref HEAD)"
  fi
fi

LAST_WATCHED_ID=""

find_run_id() {
  gh run list \
    --workflow "$WORKFLOW" \
    --limit 20 \
    --json databaseId,headBranch,status,conclusion,createdAt \
    --jq "map(select(.headBranch == \"$REF\")) | .[0].databaseId // empty"
}

echo "Watching workflow '$WORKFLOW' for ref '$REF' (poll: ${POLL_SECONDS}s)..."

while true; do
  RUN_ID="$(find_run_id || true)"

  if [[ -z "$RUN_ID" || "$RUN_ID" == "$LAST_WATCHED_ID" ]]; then
    sleep "$POLL_SECONDS"
    continue
  fi

  LAST_WATCHED_ID="$RUN_ID"
  echo "Found run #$RUN_ID — streaming progress..."

  if gh run watch "$RUN_ID" --exit-status; then
    echo "Workflow run #$RUN_ID passed."
    exit 0
  fi

  echo "Workflow run #$RUN_ID failed. Failed step logs:"
  gh run view "$RUN_ID" --log-failed || true

  if [[ "$WAIT_FOR_PASS" != "true" ]]; then
    exit 1
  fi

  echo "Waiting for a newer run on '$REF'..."
  sleep "$POLL_SECONDS"
done
