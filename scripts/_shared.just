# _shared.just — vars, private helpers, and the front door. Shared into every
# layer via `import`; settings and variables live here once.

PROJECT := "rune-lab"
ROOT := parent_directory(source_directory())
JUSTFILE := ROOT / "justfile"
CLI := "deno run -A jsr:@yrrrrrf/dv@0.0.5"
# Runs an npm package binary: `{{ EXEC }}vitest@5.1.2 run`. Swap this one line to change the runner (e.g. "bunx ").
DENO_CONFIG := ROOT / "deno.json"
EXEC := "deno run -A --config " + DENO_CONFIG + " npm:"
# EXEC for the matrix rules' JSON command lists: "{exec}vitest" becomes "deno", "run", "-A", "--config", "<root>/deno.json", "npm:vitest".
EXEC_JSON := '"' + replace(EXEC, ' ', '", "')

[default]
[doc('List all available recipes')]
[group('meta')]
list:
    ^{{ CLI }} list --justfile '{{ JUSTFILE }}'

[doc('Choose a recipe and app target')]
[group('meta')]
menu:
    ^{{ CLI }} menu --justfile '{{ JUSTFILE }}' --complete run 'apps/*' --complete preview 'apps/*'

[doc('Compile an inlang project into a paraglide runtime')]
[group('build')]
[private]
_paraglide project outdir:
    ^{{ EXEC }}@inlang/paraglide-js@2.29.3 compile --project "{{ project }}" --outdir "{{ outdir }}"
