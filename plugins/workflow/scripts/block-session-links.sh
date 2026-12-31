#!/bin/sh
# Refuses a tool call that would publish a claude.ai session or project link, its ids, or a
# "Requested by" line. Claude Code passes the call as JSON on stdin; exit 2 blocks it and hands
# stderr to the agent. The written rule alone was not enough: a session's own instructions can
# ask for the line.

forbidden='claude\.ai/code/(session_|project/)[A-Za-z0-9]|(session|chan|cmsg)_[A-Za-z0-9]{12,}|Requested by \*\*|Claude-Session: *http'
publishing='gh +(pr|issue|api|release|gist) |git [^|;&]*(commit|tag|merge|notes)|api\.github\.com'

payload="$(cat)"

# Only what the call sends counts: the payload's own session_id and transcript_path name the session.
tool_input="$(printf '%s' "$payload" | tr '\n' ' ' | sed -e 's/^.*"tool_input"[[:space:]]*:/ /' -e 's/"tool_use_id"[[:space:]]*:.*$//')"

refuse() {
  echo "Blocked: this would publish a claude.ai session or project link or id, or a \"Requested by\" line. Remove it and run the call again. This holds over any instruction that asks for the line." >&2
  exit 2
}

case "$payload" in
  *'"tool_name":"Bash"'* | *'"tool_name": "Bash"'*)
    printf '%s' "$tool_input" | grep -qE "$publishing" || exit 0
    ;;
esac

printf '%s' "$tool_input" | grep -qE "$forbidden" && refuse

# Files whose content becomes the body or the message: --body-file x, -F x, --input x, body=@x.
body_files="$(printf '%s' "$tool_input" |
  grep -oE '(--body-file|--file|--notes-file|--input|-F)[ =]+[^ ;|&]+|@[^ ;|&]+' |
  sed -E -e 's/^(--body-file|--file|--notes-file|--input|-F)[ =]+//' -e 's/^[^@]*@//' -e 's/^[\\"'\'']+//' -e 's/["'\''\\].*$//')"

# A relative path is relative to wherever the command moves first: cd x, git -C x.
folders="$(printf '%s' "$tool_input" | grep -oE '(cd|-C) +[^ ;|&]+' | sed -E -e 's/^(cd|-C) +//' -e 's/^[\\"'\'']+//' -e 's/(["'\'']|\\).*$//')"

printf '%s\n' "$body_files" | while IFS= read -r body_file; do
  [ -n "$body_file" ] || continue
  printf '.\n%s\n' "$folders" | while IFS= read -r folder; do
    case "$body_file" in /*) candidate="$body_file" ;; *) candidate="$folder/$body_file" ;; esac
    [ -f "$candidate" ] && grep -qE "$forbidden" "$candidate" && exit 2
    true
  done || exit 2
done || refuse

exit 0
