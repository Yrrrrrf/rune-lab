import type { Adapter } from "@sveltejs/kit";
import type { Plugin } from "vite-plus";

// The observer can only read an app on its own origin, so lab serves the other app under /<name>:
//   watchApp  dev and preview: starts the app's dev server and forwards /<name> to it
//   withApp   build: puts a build of the app in lab's own output

interface Child {
	kill(): void;
	status: Promise<{ success: boolean }>;
}
declare const Deno: {
	listen(options: { port: number }): { addr: { port: number }; close(): void };
	Command: new (
		command: string,
		options: { args: string[]; cwd: string; env: Record<string, string> },
	) => { spawn(): Child };
	execPath(): string;
};

const folder = (name: string) =>
	new URL(`../${name}`, import.meta.url).pathname;

const vite = (name: string, args: string[], env: Record<string, string> = {}) =>
	new Deno.Command(Deno.execPath(), {
		args: ["run", "-A", "npm:vite", ...args],
		cwd: folder(name),
		env: { BASE_PATH: `/${name}`, ...env },
	}).spawn();

function freePort(): number {
	const listener = Deno.listen({ port: 0 });
	const { port } = listener.addr;
	listener.close();
	return port;
}

async function answers(url: string) {
	for (let attempt = 0; attempt < 120; attempt++) {
		const response = await fetch(url).catch(() => undefined);
		await response?.body?.cancel();
		if (response?.ok) return;
		await new Promise((done) => setTimeout(done, 250));
	}
	throw new Error(`${url} did not start`);
}

export function watchApp(name: string): Plugin {
	const base = `/${name}`;
	let port = 0;

	async function start(server: {
		httpServer: { once(event: "close", listener: () => void): unknown } | null;
	}) {
		const args = ["dev", "--port", String(port), "--strictPort", "--force"];
		const child = vite(name, args);
		const stop = () => {
			try {
				child.kill();
			} catch {
				// it already ended
			}
		};
		server.httpServer?.once("close", stop);
		globalThis.addEventListener("unload", stop);
		await answers(`http://localhost:${port}${base}/`);
	}

	return {
		name: "lab:watch-app",
		config(_, { command }) {
			if (command !== "serve") return;
			port = freePort();
			const target = `http://localhost:${port}`;
			return { server: { proxy: { [base]: { target, ws: true } } } };
		},
		configureServer: start,
		configurePreviewServer: start,
	};
}

export function withApp(name: string, adapter: Adapter): Adapter {
	return {
		...adapter,
		async adapt(builder) {
			await adapter.adapt(builder);
			const OUT_DIR = `${folder("lab")}/build/${name}`;
			const { success } = await vite(name, ["build"], { OUT_DIR }).status;
			if (!success) throw new Error(`${name} did not build`);
		},
	};
}
