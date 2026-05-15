.PHONY: check

check:
	@echo "Checking project files and calculator tests..."
	@test -f AGENTS.md
	@test -f docs/tasks.md
	@test -f docs/decisions.md
	@test -f .claude/settings.json
	@test -f index.html
	@test -f assets/styles.css
	@test -f src/calculator.js
	@test -f src/app.js
	@test -f tests/calculator.test.js
	@python3 -m json.tool .claude/settings.json >/dev/null
	@node --test tests/calculator.test.js
	@echo "OK"
