import { aborted, ApiConfigurationError } from "./errors.ts";
import { createHealthMonitor } from "./health.ts";
import { createPreferences } from "./preferences.ts";
import { type ApiRequester, createRequester } from "./request.ts";
import { type ApiSession, createSession, unknownHealth } from "./session.ts";
import type {
	ApiConfig,
	ApiEnvironment,
	ApiEnvironmentChange,
	ApiPersistence,
	ApiRequestOptions,
} from "./types.ts";

function createMethods(
	session: ApiSession,
	perform: ApiRequester,
	ready: Promise<void>,
) {
	const withBody =
		(method: string) =>
		<T = unknown>(
			path: string,
			body?: unknown,
			options?: ApiRequestOptions<T>,
		) =>
			perform<T>(path, { ...options, method, body });
	const withoutBody =
		(method: string) =>
		<T = unknown>(path: string, options?: ApiRequestOptions<T>) =>
			perform<T>(path, { ...options, method });

	return {
		request: <T = unknown>(path: string, options?: ApiRequestOptions<T>) =>
			perform<T>(path, options),
		get: withoutBody("GET"),
		post: withBody("POST"),
		put: withBody("PUT"),
		patch: withBody("PATCH"),
		delete: withoutBody("DELETE"),
		async execRaw<T = unknown>(
			query: string,
			params: Record<string, unknown> = {},
			options?: ApiRequestOptions<T>,
		): Promise<T> {
			const { generation } = session;
			await ready;
			session.requireEnvironment();
			if (generation !== session.generation)
				throw aborted("API environment changed.");
			const specification = session.raw;
			if (!specification)
				throw new ApiConfigurationError(
					"execRaw requires an explicitly configured endpoint.",
				);
			return perform<T>(
				specification.path,
				{
					...options,
					method: "POST",
					body: specification.body?.(query, params) ?? { query, params },
					retry: { attempts: 0 },
				},
				true,
				generation,
			);
		},
	};
}

/** Framework-independent, instance-scoped client. Construction never starts network work. */
export function createApiClient(
	input?: ApiConfig,
	persistence?: ApiPersistence,
) {
	const session = createSession(input);
	const preferences = createPreferences(session, persistence);
	const { ready } = preferences;
	const perform = createRequester(session, ready);
	const monitor = createHealthMonitor(session, perform, ready);
	const changeListeners = new Set<(event: ApiEnvironmentChange) => void>();

	function setEnvironment(id: string) {
		session.assertOpen();
		if (!session.environments.some((env) => env.id === id))
			throw new ApiConfigurationError(`Unknown API environment: ${id}`);
		preferences.touch();
		const previous = session.state.environmentId;
		if (id === previous) return preferences.save();
		monitor.reset();
		session.cancelRequests("API environment changed.");
		session.emit({
			environmentId: id,
			pending: 0,
			health: unknownHealth(),
			lastError: null,
			lastSuccessAt: null,
		});
		preferences.save();
		for (const listener of changeListeners) {
			try {
				listener({ previous, current: id });
			} catch {
				console.error("[rune-lab/api] Environment subscriber failed.");
			}
		}
		monitor.refresh(true);
	}

	function setMonitoring(value: boolean) {
		session.assertOpen();
		if (typeof value !== "boolean")
			throw new ApiConfigurationError("monitoring must be a boolean.");
		preferences.touch();
		session.emit({ monitoring: value });
		preferences.save();
		monitor.refresh(value);
	}

	function dispose() {
		if (session.disposed) return;
		monitor.stop();
		session.cancelRequests("API client disposed.");
		session.emit({
			pending: 0,
			health: Object.freeze({ ...session.state.health, checking: false }),
		});
		session.close();
		changeListeners.clear();
	}

	return {
		...createMethods(session, perform, ready),
		ready,
		environments: session.environments,
		get state() {
			return session.state;
		},
		get environment(): Readonly<ApiEnvironment> | undefined {
			return session.environment;
		},
		get current(): string | null {
			return session.state.environmentId;
		},
		set current(id: string | null) {
			if (id !== null) setEnvironment(id);
		},
		get monitoring() {
			return session.state.monitoring;
		},
		set monitoring(value: boolean) {
			setMonitoring(value);
		},
		get canCheckHealth() {
			return Boolean(session.health);
		},
		get canExecRaw() {
			return Boolean(session.raw);
		},
		subscribe: session.subscribe,
		onEnvironmentChange(listener: (event: ApiEnvironmentChange) => void) {
			changeListeners.add(listener);
			return () => {
				changeListeners.delete(listener);
			};
		},
		checkHealth: monitor.checkHealth,
		setEnvironment,
		setMonitoring,
		start: monitor.start,
		stop: monitor.stop,
		dispose,
	};
}
export type ApiClient = ReturnType<typeof createApiClient>;
