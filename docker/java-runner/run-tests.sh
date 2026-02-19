#!/bin/sh
set -eu

WORKSPACE_DIR="/workspace"
OUTPUT_DIR="$WORKSPACE_DIR/out"

mkdir -p "$OUTPUT_DIR"

escape_json_file() {
  sed ':a;N;$!ba;s/\\/\\\\/g;s/"/\\"/g;s/\r//g;s/\n/\\n/g' "$1"
}

if ! javac -d "$OUTPUT_DIR" \
  "$WORKSPACE_DIR/Solution.java" \
  "$WORKSPACE_DIR/TestHarness.java" \
  2>"$OUTPUT_DIR/compile.err"
then
  ESCAPED_ERROR="$(escape_json_file "$OUTPUT_DIR/compile.err")"
  printf '{"compiled":false,"compilationError":"%s","tests":[],"receivedAt":0}\n' "$ESCAPED_ERROR"
  exit 0
fi

java -cp "$OUTPUT_DIR" TestHarness