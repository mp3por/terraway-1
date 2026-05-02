#!/bin/bash

# Cursor hook: format.sh
# Runs Prettier on edited files after agent edits

# Read JSON input from stdin (required by Cursor hooks protocol)
input=$(cat)

# Extract file path from the JSON
file_path=$(echo "$input" | jq -r '.file_path // empty')

# Skip if no file path provided
if [[ -z "$file_path" ]]; then
  exit 0
fi

# Skip files that shouldn't be formatted
# - node_modules (dependencies)
# - .next (build output)
# - src/lib/client/shadcn/components (shadcn components, excluded from Prettier per .prettierignore)
if [[ "$file_path" =~ (node_modules|\.next|src/lib/client/shadcn/components) ]]; then
  exit 0
fi

# Skip non-text files (check if file exists and is readable)
if [[ ! -f "$file_path" || ! -r "$file_path" ]]; then
  exit 0
fi

# Run Prettier on the file (best-effort, ignore errors)
npx prettier --write "$file_path" 2>/dev/null

# Always exit successfully - formatting is best-effort
exit 0