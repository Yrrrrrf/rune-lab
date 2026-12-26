# check.just — fix · writes & type/quality gates

[doc('Format workspace')]
[group('check')]
[positional-arguments]
fmt *flags:
    ^{{ CLI }} exec {{ flags }} --title FMT -- biome format --config-path=config/biome.json --write .

[doc('Lint workspace')]
[group('check')]
[positional-arguments]
lint *flags:
    -^{{ CLI }} exec {{ flags }} --title LINT -- biome lint --config-path=config/biome.json --write .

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

[doc('Run all check quality gates (pass -v for detailed logs, -b for timing, -p for parallel)')]
[group('check')]
[positional-arguments]
check *args: fmt lint (types args)

[doc('Run biome check with auto-fix')]
[group('check')]
[positional-arguments]
biome *flags:
    -^{{ CLI }} exec {{ flags }} --title BIOME -- biome check --config-path=config/biome.json --fix .
    just fmt
