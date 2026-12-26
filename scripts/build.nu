#!/usr/bin/env nu
# Post-svelte-package patch pass over build/dist for the rune-lab package (ui).
#
# manifest.ts owns package.json / README / LICENSE; this script only cleans and
# rewrites the compiled output:
#
#   - strip dev files svelte-package copied into dist (tests, deno.json, inlang project)
#   - rewrite .ts -> .js imports
#   - inline the version over the "0.0.0-dev" placeholder in ui/version
#
# The version comes from the root deno.json (the canonical one).

# Remove everything svelte-package copied into dist that only matters in the repo.
def strip-dev-files [dist: path]: nothing -> nothing {
  let removals = (
    ["*.test.*" "*TestHost.*" "deno.json" "README.md" "project.inlang" "translations" ".gitignore"]
    | each {|name| glob ($dist | path join "**" $name) }
    | flatten
  )
  $removals | where {|p| $p | path exists } | each {|p| rm -r -f $p } | ignore
  print $"  removed  ($removals | length) dev files"
}

# Patch one dist file; returns what changed so the caller can report totals.
def patch-file [file: path, version: string]: nothing -> record {
  let ts_import_re = "((?:from\\s+|import\\()\\s*[\"'])(\\.[^\"']*?)\\.ts([\"'])"

  let original = (open --raw $file)
  let rewritten = ($original
    | str replace --all --regex $ts_import_re '$1$2.js$3'
  )

  let patched = if ($file | path basename) == "version.js" {
    $rewritten | str replace --all '"0.0.0-dev"' $"\"($version)\""
  } else { $rewritten }
  if $patched != $original { $patched | save -f $file }
  {rewrote: ($rewritten != $original), injected: ($patched != $rewritten)}
}

def main [
  root?: path # The repo root (defaults to current working directory)
]: nothing -> nothing {
  let root = ($root | default $env.PWD | path expand)
  let dist = ($root | path join "build" "dist")
  if not ($dist | path exists) {
    error make {msg: $"($dist) not found - run svelte-package first"}
  }
  let version = (open ($root | path join "deno.json") | get version)

  print $"Patching build/dist at: ($root)"
  strip-dev-files $dist

  let results = (
    glob ($dist | path join "**" "*.{js,ts,svelte}")
    | where {|p| ($p | path type) == "file" }
    | each {|p| patch-file $p $version }
  )

  if ($results | any {|r| $r.rewrote }) {
    print "  rewrote  specifiers and .ts -> .js imports"
  }
  let injected = ($results | where {|r| $r.injected } | length)
  # version() must report what we publish, so a missed placeholder is an error.
  if $injected != 1 {
    error make {msg: $"Expected to inject the version into 1 file, got ($injected). Check src/packages/ui/src/version.ts"}
  }
  print $"  injected version \"($version)\""

  # Verification gates
  print "Running verification gates..."
  let pkg_json = (open ($root | path join "build" "package.json"))
  let exports = ($pkg_json | get exports)

  for entry in ($exports | columns) {
    let paths = ($exports | get $entry)
    let types_path = (if ($paths | describe) =~ "record" {
      $paths | get types? | default null
    } else {
      null
    })
    let default_path = (if ($paths | describe) =~ "record" {
      $paths | get default? | default ($paths | get svelte?) | default null
    } else {
      $paths
    })

    if $types_path != null {
      let full_types_path = ($root | path join "build" ($types_path | str replace "./" ""))
      if not ($full_types_path | path exists) {
        error make {msg: $"Export gate failed: export '($entry)' target types file '($full_types_path)' does not exist!"}
      }
      print $"  verified types for '($entry)' -> ($types_path)"
    } else {
      error make {msg: $"Export gate failed: export '($entry)' has no types (d.ts) entry!"}
    }

    if $default_path != null {
      let full_path = ($root | path join "build" ($default_path | str replace "./" ""))
      if not ($full_path | path exists) {
        error make {msg: $"Export gate failed: export '($entry)' target file '($full_path)' does not exist!"}
      }
      print $"  verified export '($entry)' -> ($default_path)"
    }
  }

  # Gate: no .ts specifiers may survive in dist
  let ts_leftovers = (
    glob ($dist | path join "**" "*.{js,ts,svelte}")
    | where {|p| ($p | path type) == "file" }
    | where {|p| (open --raw $p) =~ "(from\\s+|import\\()\\s*[\"'][^\"']+\\.ts[\"']" }
  )
  if ($ts_leftovers | is-not-empty) {
    error make {msg: $"Export gate failed: .ts specifiers survive in: ($ts_leftovers | each {|p| $p | path relative-to $root } | str join ', ')"}
  }

  print "✓ build.nu done"
}
