// Lets the apps use tsrs instead of TypeScript 6. Every apps/*/vite.config.mts imports this file first.
//
// Why:  SvelteKit talks to tsrs through the pipes of a child process, using node:fs. Deno's node:fs
//       refuses those pipes, so `svelte-kit sync`, `vite dev` and `vite build` would all stop with
//       "Bad file descriptor (EBADF)".
// How:  Deno does accept the same pipe when it is reopened as /dev/fd/<number>. So when a read or
//       write fails with EBADF, reopen the pipe that way and try once more. Nothing else changes.
// Where: only here, in the apps' tooling. It is not part of the published package.
// Until: https://github.com/oxc-project/tsrs/issues/1436 is solved. Then delete this file and its imports.
type Io = (fd: number, ...rest: unknown[]) => number;
type Fs = {
	readSync: Io;
	writeSync: Io;
	openSync(path: string, flag: string): number;
	closeSync(fd: number): void;
	reopensPipes?: true;
};
declare const process: { getBuiltinModule(id: "node:fs"): Fs };
const fs = process.getBuiltinModule("node:fs");

const reopening =
	(original: Io, flag: "r" | "w"): Io =>
	(fd, ...rest) => {
		try {
			return original(fd, ...rest);
		} catch (error) {
			if ((error as { code?: string }).code !== "EBADF") throw error;
			const pipe = fs.openSync(`/dev/fd/${fd}`, flag);
			try {
				return original(pipe, ...rest);
			} finally {
				fs.closeSync(pipe);
			}
		}
	};

// Vite can load a config more than once in a process: patch only once.
if ("Deno" in globalThis && !fs.reopensPipes) {
	fs.readSync = reopening(fs.readSync, "r");
	fs.writeSync = reopening(fs.writeSync, "w");
	fs.reopensPipes = true;
}
