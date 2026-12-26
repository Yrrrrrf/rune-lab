# deploy.just — ship · build, preview, publish, and release

[doc('Run quality gate (check + test) (pass -v for detailed logs, -p for parallel)')]
[group('ci')]
[positional-arguments]
ci *flags: (test flags) (check flags)

[doc('Build the rune-lab package: deno.json -> build/{dist, package.json, README, LICENSE}')]
[group('deploy')]
build:
    # * Clean previous build
    ^{{ CLI }} rm --paths '["build"]'
    # * Drop tool caches from the sources: svelte-package packages every file it finds
    ^{{ CLI }} rm --glob 'src/packages/**/node_modules'
    # * Compile i18n messages → paraglide runtime
    just _paraglide src/packages/plugins/i18n/src/lang/project.inlang src/packages/plugins/i18n/src/lang/paraglide
    # * Package every member in one pass. This must run before build/package.json exists:
    #   its "type": "module" would give build/ another module format than src/ (TS18125).
    ^{{ EXEC }}@sveltejs/package@4.0.1 -i src/packages -o build/dist
    # * Generate build/package.json (exports & deps derived from scripts/plugins.ts)
    deno run -A scripts/manifest.ts
    # * Drop dev files, rewrite .ts→.js imports, inline the version, verify exports
    nu scripts/build.nu
    @echo "✓ build done"

[doc('Production-build and preview an app against the freshly injected pkg')]
[group('deploy')]
[positional-arguments]
preview *flags:
    ^{{ CLI }} exec {{ flags }} --title BUILD --select one --cwd 'apps/*' -- deno run -A npm:vite build
    ^{{ CLI }} exec {{ flags }} --title PREVIEW --select one --cwd 'apps/*' -- deno run -A npm:vite preview

[doc('Prepare a clean workspace, run CI quality gates, and build')]
[group('deploy')]
cycle: prepare (ci "-vp") build

[working-directory('build')]
[private]
[script]
_with-brave +cmd:
    let d = (mktemp -d)
    "#!/usr/bin/env nu\ndef main [...args] { exec brave ...$args }" | save -f $"($d)/xdg-open"
    chmod +x $"($d)/xdg-open"
    with-env { PATH: ($env.PATH | prepend $d) } { {{ cmd }} }
    print "✓ {{ cmd }} done"

[doc('Publish build/ to npm')]
[group('deploy')]
publish: build (_with-brave "bun publish")

[doc('npm login')]
[group('deploy')]
login: (_with-brave "bunx npm login")
