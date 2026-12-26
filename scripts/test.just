# test.just — test runner and coverage

TEST_RULES := '''
[
  {
    "packages": "src/packages/core",
    "pattern": "src/packages/core/src/*.test.ts",
    "engine": "deno",
    "cwd": "{root}",
    "command": ["deno", "test", "--allow-all", "{package}/src/"]
  },
  {
    "packages": "src/packages/ui",
    "pattern": "src/packages/ui/src/**/*.test.ts",
    "engine": "vitest",
    "cwd": "{root}",
    "command": ["{exec}vitest@5.1.2", "run", "--project", "{name}"]
  },
  {
    "packages": "src/packages/plugins/*",
    "pattern": "src/packages/plugins/*/src/**/*.test.ts",
    "engine": "vitest",
    "cwd": "{root}",
    "command": ["{exec}vitest@5.1.2", "run", "--project", "{name}"]
  }
]
'''

[doc('Run dynamic test matrix across core, ui and plugins (pass -v for logs, -p for parallel)')]
[group('test')]
[positional-arguments]
test *flags:
    ^{{ CLI }} matrix --title "TEST" --rules '{{ replace(TEST_RULES, '"{exec}', EXEC_JSON) }}' {{ flags }}

[doc('Collect test coverage for core')]
[group('test')]
[positional-arguments]
coverage *flags:
    ^{{ CLI }} exec {{ flags }} --title COVERAGE -- deno test --allow-all --coverage src/packages/core/src/
