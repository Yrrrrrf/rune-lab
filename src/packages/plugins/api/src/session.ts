import { freezeEnvironments, validateConfig } from "./config.ts";
import { aborted, ApiConfigurationError } from "./errors.ts";
import type { ApiConfig, ApiSnapshot, HealthSnapshot } from "./types.ts";

export const unknownHealth = (): HealthSnapshot =>
	Object.freeze({
		status: "unknown",
		checking: false,
		checkedAt: null,
		latencyMs: null,
	});

/** What every part of one client shares: config, current state and open requests. */
export function createSession(input?: ApiConfig) {
	validateConfig(input);
	const config: ApiConfig = input ?? { environments: [] };
	const environments = freezeEnvironments(config);
	const controllers = new Set<AbortController>();
	const listeners = new Set<() => void>();
	let disposed = false;
	let generation = 0;
	let state: ApiSnapshot = Object.freeze({
		environmentId: config.initialEnvironment ?? environments[0]?.id ?? null,
		pending: 0,
		monitoring: config.monitoring ?? false,
		health: unknownHealth(),
		lastError: null,
		lastSuccessAt: null,
		persistenceError: null,
	});
	const active = () =>
		environments.find((env) => env.id === state.environmentId);

	function emit(patch: Partial<ApiSnapshot>) {
		if (disposed) return;
		state = Object.freeze({ ...state, ...patch });
		for (const listener of listeners) {
			try {
				listener();
			} catch {
				console.error("[rune-lab/api] State subscriber failed.");
			}
		}
	}

	return {
		config,
		environments,
		controllers,
		emit,
		get state() {
			return state;
		},
		get disposed() {
			return disposed;
		},
		/** Changes whenever open work becomes stale. */
		get generation() {
			return generation;
		},
		get environment() {
			return active();
		},
		get health() {
			return active()?.health ?? config.health;
		},
		get raw() {
			return active()?.execRaw ?? config.execRaw;
		},
		assertOpen() {
			if (disposed) throw aborted("API client disposed.");
		},
		requireEnvironment() {
			this.assertOpen();
			const env = active();
			if (!env)
				throw new ApiConfigurationError(
					"Configure an API environment before making requests.",
				);
			return env;
		},
		cancelRequests(reason: string) {
			generation++;
			for (const controller of controllers) controller.abort(aborted(reason));
			controllers.clear();
		},
		subscribe(listener: () => void) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		close() {
			disposed = true;
			listeners.clear();
		},
	};
}

export type ApiSession = ReturnType<typeof createSession>;
