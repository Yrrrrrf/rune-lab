# dev.just — run, live preview, and prepare workspace

# --force: Vite pre-bundles rune-lab and would keep serving the old copy after an inject
[doc('Build + inject the lib, then run an app on the dev server')]
[group('dev')]
[positional-arguments]
run *flags: build inject
    ^{{ CLI }} exec {{ flags }} --title DEV --select one --cwd 'apps/*' -- deno run -A npm:vite dev --host --force

[doc('Prune all node_modules, .svelte-kit, .vite, build/, dist/, coverage (keeps deno.lock)')]
[group('dev')]
[positional-arguments]
prune *flags:
    ^{{ CLI }} rm --glob '**/node_modules' '**/.svelte-kit' '**/.vite' 'build' 'dist' 'coverage' '**/.fallow' '**/.svelte-check' {{ flags }}

[doc('Purge caches, reinstall deps, compile i18n, resync generated code')]
[group('dev')]
[positional-arguments]
prepare *flags: (prune flags)
    ^deno install
    just _paraglide src/packages/plugins/i18n/src/lang/project.inlang src/packages/plugins/i18n/src/lang/paraglide
    glob apps/*/src/routes | each {|routes| cd ($routes | path dirname | path dirname); ^deno install; ^deno run -A npm:@sveltejs/kit/svelte-kit sync } | ignore

[doc('Inject the built pkg (build/) into every app for local testing')]
[group('dev')]
[script]
inject root=justfile_directory():
    for app in (glob $"{{ root }}/apps/*" --no-file) {
        let modules = $"($app)/node_modules"
        if not ($modules | path exists) { cd $app; ^deno install }
        rm -rf $"($modules)/rune-lab"
        cp -r $"{{ root }}/build" $"($modules)/rune-lab"
        ^diff -r $"{{ root }}/build" $"($modules)/rune-lab"
        print $"✓ injected into ($app | path basename)"
    }
