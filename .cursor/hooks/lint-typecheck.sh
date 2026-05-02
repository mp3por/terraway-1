#!/bin/bash

# Cursor hook: lint-typecheck.sh  
# Runs lint + typecheck when agent stops and reports results

# Read JSON input from stdin (required by Cursor hooks protocol)
input=$(cat)

# Extract status from the JSON
status=$(echo "$input" | jq -r '.status // empty')

# Only run on successful completion (not on abort/error)
if [[ "$status" != "completed" ]]; then
  exit 0
fi

# Run lint check
echo "Running lint..." >&2
lint_output=$(npm run lint 2>&1)
lint_exit=$?

# Run typecheck
echo "Running typecheck..." >&2
typecheck_output=$(npm run typecheck 2>&1)
typecheck_exit=$?

# Prepare status summary
if [[ $lint_exit -eq 0 && $typecheck_exit -eq 0 ]]; then
  summary="✅ All checks passed (lint + typecheck)"
else
  issues=()
  if [[ $lint_exit -ne 0 ]]; then
    issues+=("lint failed")
  fi
  if [[ $typecheck_exit -ne 0 ]]; then
    issues+=("typecheck failed")
  fi
  summary="❌ Issues found: $(IFS=', '; echo "${issues[*]}")"
fi

# Output followup_message JSON for the agent to see
cat << EOF
{
  "followup_message": "## Automated check results

$summary

### Lint (exit code: $lint_exit)
\`\`\`
$lint_output
\`\`\`

### Typecheck (exit code: $typecheck_exit)  
\`\`\`
$typecheck_output
\`\`\`

Run \`/fix\` if you need to address any issues."
}
EOF