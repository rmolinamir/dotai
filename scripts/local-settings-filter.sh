#!/bin/sh
# Git filter for JSON files with machine-local, automatically written keys.
#   clean:  remove the local keys before git stores the file, and save them
#           inside .git so they survive checkouts.
#   smudge: when git writes the file, add the saved local keys back. Git
#           deletes the old file before smudge runs, so smudge cannot read it.
# Usage: local-settings-filter.sh clean|smudge <path>
set -eu

# Top-level JSON keys that stay on each machine.
keys='["hooks", "skipDangerousModePermissionPrompt"]'

mode=$1
path=$2
store_dir=$(git rev-parse --git-path local-settings)
store="$store_dir/$(printf '%s' "$path" | tr '/.' '__')"

case $mode in
  clean)
    input=$(cat)
    mkdir -p "$store_dir"
    printf '%s\n' "$input" |
      jq --argjson keys "$keys" 'with_entries(select(.key as $k | $keys | index($k)))' \
        > "$store.tmp"
    mv "$store.tmp" "$store"
    printf '%s\n' "$input" | jq --argjson keys "$keys" 'reduce $keys[] as $k (.; del(.[$k]))'
    ;;
  smudge)
    input=$(cat)
    if [ -f "$store" ] && local_values=$(jq -c . "$store" 2>/dev/null); then
      printf '%s\n' "$input" | jq --argjson local "$local_values" '. + $local'
    else
      printf '%s\n' "$input"
    fi
    ;;
  *)
    echo "usage: $0 clean|smudge <path>" >&2
    exit 2
    ;;
esac
