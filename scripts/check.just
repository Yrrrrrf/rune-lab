# check.just — fix · writes & type/quality gates

[doc('Format workspace (oxfmt --write)')]
[group('check')]
fmt:
    ^{{ EXEC }}oxfmt@0.84.0 -c config/oxfmtrc.json --write .

[doc('Check workspace formatting without modifying files (oxfmt --check)')]
[group('check')]
fmt-check:
    ^{{ EXEC }}oxfmt@0.84.0 -c config/oxfmtrc.json --check .

[doc('Lint workspace (oxlint)')]
[group('check')]
lint:
    ^{{ EXEC }}oxlint@1.99.0 -c config/oxlintrc.json .

[doc('Audit all code namespaces')]
[group('check')]
[positional-arguments]
audit *flags:
    ^{{ CLI }} exec {{ flags }} --title AUDIT -- {{ EXEC }}fallow@4.0.1 -c config/fallowrc.json

[doc('Check code health')]
[group('check')]
[positional-arguments]
health *flags:
    ^{{ CLI }} exec {{ flags }} --title HEALTH -- {{ EXEC }}fallow@4.0.1 health --score -c config/fallowrc.json

TYPES_RULES := '''
[
  {
    "packages": "src",
    "pattern": "src/tsconfig.json",
    "engine": "svelte-check-native",
    "cwd": "src",
    "env": { "SVN_ENGINE": "tsrs" },
    "command": ["{exec}svelte-check-native@1.18.0", "--tsconfig", "./tsconfig.json"]
  },
  {
    "packages": "apps/*",
    "pattern": "apps/*/tsconfig.json",
    "engine": "svelte-check-native",
    "cwd": "{package}",
    "env": { "SVN_ENGINE": "tsrs" },
    "command": ["{exec}svelte-check-native@1.18.0", "--tsconfig", "./tsconfig.json"]
  }
]
'''

[doc('Type-check workspace using declarative rules')]
[group('check')]
[positional-arguments]
types *flags:
    ^{{ CLI }} matrix --title "TYPES" --rules '{{ replace(TYPES_RULES, '"{exec}', EXEC_JSON) }}' {{ flags }}

[doc('Run all check quality gates, changing no source file (pass -v for detailed logs, -p for parallel)')]
[group('check')]
[positional-arguments]
check *args: fmt-check lint audit (types args)
