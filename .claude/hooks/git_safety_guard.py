#!/usr/bin/env python3
"""Claude Code PreToolUse guard for destructive shell commands."""

import json
import os
import shlex
import sys


DENY_PATTERNS = (
    ("git checkout --", "git checkout -- discards uncommitted changes."),
    ("git reset --hard", "git reset --hard destroys uncommitted changes."),
    ("git reset --merge", "git reset --merge can lose uncommitted changes."),
    ("git branch -D", "git branch -D force-deletes without merge checks."),
    ("git stash drop", "git stash drop permanently deletes a stash."),
    ("git stash clear", "git stash clear permanently deletes all stashes."),
)


def deny(reason, command):
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": "deny",
                    "permissionDecisionReason": (
                        f"BLOCKED by git_safety_guard.py\n\n"
                        f"Reason: {reason}\n\n"
                        f"Command: {command}\n\n"
                        "Ask the user to run this manually if it is truly needed."
                    ),
                }
            }
        )
    )
    sys.exit(0)


def is_under_temp(path):
    expanded = os.path.expandvars(os.path.expanduser(path))
    if not os.path.isabs(expanded):
        return False
    real = os.path.realpath(expanded)
    temp_roots = ["/tmp", "/var/tmp"]
    tmpdir = os.environ.get("TMPDIR")
    if tmpdir:
        temp_roots.append(os.path.realpath(os.path.expanduser(os.path.expandvars(tmpdir))))
    return any(real == root or real.startswith(root + os.sep) for root in temp_roots)


def check_rm(tokens, command):
    if not tokens or os.path.basename(tokens[0]) != "rm":
        return

    recursive = False
    force = False
    operands = []
    end_options = False

    for token in tokens[1:]:
        if end_options:
            operands.append(token)
            continue
        if token == "--":
            end_options = True
            continue
        if token.startswith("--"):
            recursive = recursive or token == "--recursive"
            force = force or token == "--force"
            continue
        if token.startswith("-") and token != "-":
            recursive = recursive or "r" in token or "R" in token
            force = force or "f" in token
            continue
        operands.append(token)

    if recursive and force:
        if operands and all(is_under_temp(path) for path in operands):
            return
        deny("rm with recursive and force flags is destructive.", command)


def check_git(tokens, command):
    if not tokens or os.path.basename(tokens[0]) != "git":
        return

    normalized = " ".join(tokens[:4])
    for prefix, reason in DENY_PATTERNS:
        if normalized.startswith(prefix):
            deny(reason, command)

    if len(tokens) >= 3 and tokens[1] == "clean":
        flags = "".join(t for t in tokens[2:] if t.startswith("-"))
        if "f" in flags and "n" not in flags and "--dry-run" not in tokens:
            deny("git clean -f removes untracked files permanently.", command)

    if len(tokens) >= 3 and tokens[1] == "push":
        if "-f" in tokens or "--force" in tokens:
            deny("Force push can destroy remote history. Use --force-with-lease if needed.", command)

    if len(tokens) >= 3 and tokens[1] == "restore":
        if "--staged" in tokens and "--worktree" not in tokens and "-W" not in tokens:
            return
        deny("git restore can discard uncommitted changes.", command)


def main():
    try:
        payload = json.load(sys.stdin)
    except json.JSONDecodeError:
        return

    if payload.get("tool_name") != "Bash":
        return

    command = (payload.get("tool_input") or {}).get("command", "")
    if not isinstance(command, str) or not command.strip():
        return

    try:
        tokens = shlex.split(command)
    except ValueError:
        return

    check_rm(tokens, command)
    check_git(tokens, command)


if __name__ == "__main__":
    main()
