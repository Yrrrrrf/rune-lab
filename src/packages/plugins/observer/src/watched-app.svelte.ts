import type { Kernel, PluginDescriptor, SlotSummary } from "rune-lab/core";
import { untrack } from "svelte";
import { HIDDEN, isSecret } from "./inspect.ts";
import type { ObserverState } from "./stores/state.svelte.ts";

export type WatchStatus =
	| "loading"
	| "connected"
	| "missing"
	| "opaque"
	| "unreachable";

const POLL_MS = 500;
const GIVE_UP_MS = 10_000;

// A router may add or remove the last slash.
const samePath = (a: string, b: string) =>
	a.replace(/\/$/, "") === b.replace(/\/$/, "");

/**
 * The app inside the observer's frame. RuneProvider puts its kernel on `window`,
 * which only a page of the same origin can read.
 */
export class WatchedApp {
	status: WatchStatus = $state("loading");
	#kernel: Kernel | undefined = $state.raw();
	// The app runs its own copy of Svelte, so its changes cannot trigger ours: reread on every tick.
	#tick = $state(0);
	#frame: HTMLIFrameElement | undefined;
	#loaded = false;
	#since = 0;

	/** Follow whatever the frame shows. Returns the function that stops it. */
	watch(frame: HTMLIFrameElement): () => void {
		this.#frame = frame;
		untrack(() => this.#restart(false));
		const onLoad = () => this.#restart(true);
		frame.addEventListener("load", onLoad);
		const timer = setInterval(() => this.#poll(), POLL_MS);
		return () => {
			clearInterval(timer);
			frame.removeEventListener("load", onLoad);
			this.#kernel = undefined;
		};
	}

	get plugins(): PluginDescriptor[] {
		return this.#kernel?.listPlugins() ?? [];
	}

	get slots(): SlotSummary[] {
		return this.#kernel?.listSlots() ?? [];
	}

	/** Live stores, by id. */
	readonly stores = {
		get: (id: string): unknown => {
			void this.#tick;
			return this.#kernel?.stores.get(id);
		},
	};

	/** What the app's plugins saved in localStorage. */
	get saved(): { key: string; value: string }[] {
		void this.#tick;
		const storage = this.#storage;
		if (!storage) return [];
		return Object.keys(storage)
			.filter((key) => this.plugins.some(({ id }) => key.startsWith(`${id}:`)))
			.sort()
			.map((key) => ({
				key,
				value: isSecret(key) ? HIDDEN : (storage.getItem(key) ?? ""),
			}));
	}

	/** Delete saved values. The app reloads, or it would go on with the old ones. */
	forget(keys: string[]): void {
		for (const key of keys) this.#storage?.removeItem(key);
		this.reload();
	}

	reload(): void {
		if (this.#kernel) this.#frame?.contentWindow?.location.reload();
		else if (this.#frame) this.#frame.src = String(this.#frame.src);
	}

	get #storage(): Storage | undefined {
		return this.#kernel && this.#frame?.contentWindow?.localStorage;
	}

	#restart(loaded: boolean) {
		this.#loaded = loaded;
		this.#since = Date.now();
		this.status = "loading";
		this.#poll();
	}

	#poll() {
		const kernel = this.#readKernel();
		const missing = kernel !== undefined && this.#isObserverItself(kernel);
		this.#kernel = missing ? undefined : kernel;
		this.#tick++;
		if (missing) this.status = "missing";
		else if (this.#kernel) this.status = "connected";
		else if (Date.now() - this.#since > GIVE_UP_MS)
			this.status = this.#loaded ? "opaque" : "unreachable";
		else this.status = "loading";
	}

	// A static host answers an unknown address with its main page, which is the observer's own app.
	#isObserverItself(kernel: Kernel): boolean {
		const state = kernel.stores.get("rl:rune-lab.observer:state") as
			| ObserverState
			| undefined;
		const page = this.#frame?.contentWindow?.location;
		return (
			state?.target !== undefined &&
			page !== undefined &&
			samePath(new URL(state.target, page.origin).pathname, page.pathname)
		);
	}

	#readKernel(): Kernel | undefined {
		try {
			return (
				this.#frame?.contentWindow as
					| (Window & { __rune_kernel__?: Kernel })
					| null
					| undefined
			)?.__rune_kernel__;
		} catch {
			return undefined; // another origin
		}
	}
}
