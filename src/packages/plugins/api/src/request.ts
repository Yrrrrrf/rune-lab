import { type StandardSchemaV1, up } from "up-fetch";
import { aborted, describeApiError } from "./errors.ts";
import type { ApiSession } from "./session.ts";
import type { ApiEnvironment, ApiHeaders, ApiRequestOptions } from "./types.ts";
import { resolveApiUrl } from "./url.ts";

function mergeHeaders(...sources: (ApiHeaders | undefined)[]): Headers {
	const result = new Headers();
	for (const source of sources) {
		if (!source) continue;
		if (source instanceof Headers || Array.isArray(source)) {
			new Headers(source as HeadersInit).forEach((value, key) =>
				result.set(key, value),
			);
		} else {
			for (const [key, value] of Object.entries(source)) {
				if (value === undefined || value === null) result.delete(key);
				else result.set(key, String(value));
			}
		}
	}
	return result;
}

/** up-fetch 2.6's fallback parser maps false/0/empty-string JSON to null. Preserve them. */
async function parseResponse(response: Response): Promise<unknown> {
	const text = await response.text();
	if (!text) return null;
	try {
		return JSON.parse(text);
	} catch {
		return text;
	}
}

function raceAbort<T>(job: Promise<T>, signal: AbortSignal): Promise<T> {
	return new Promise((resolve, reject) => {
		const cancel = () => reject(signal.reason ?? aborted("Request cancelled."));
		signal.addEventListener("abort", cancel, { once: true });
		job
			.then(resolve, reject)
			.finally(() => signal.removeEventListener("abort", cancel));
		if (signal.aborted) cancel();
	});
}

/** One abort signal for the caller's own signal and the deadline. */
function createAbort(caller: AbortSignal | null | undefined, deadline: number) {
	const controller = new AbortController();
	const cancel = () =>
		controller.abort(caller?.reason ?? aborted("Request cancelled."));
	caller?.addEventListener("abort", cancel, { once: true });
	if (caller?.aborted) cancel();
	const timer =
		deadline > 0
			? setTimeout(
					() =>
						controller.abort(
							new DOMException("API request timed out.", "TimeoutError"),
						),
					deadline,
				)
			: undefined;
	return {
		controller,
		release() {
			clearTimeout(timer);
			caller?.removeEventListener("abort", cancel);
		},
	};
}

type Hook = "onRequest" | "onResponse" | "onSuccess" | "onError" | "retry";

/** The caller's hooks, silenced once the request is cancelled. */
function guardHooks<T>(
	options: ApiRequestOptions<T>,
	signal: AbortSignal,
	current: () => boolean,
): Required<Pick<ApiRequestOptions, Hook>> {
	return {
		onRequest: async (request) => {
			signal.throwIfAborted();
			await options.onRequest?.(request);
			signal.throwIfAborted();
		},
		onResponse: async (response, request) => {
			signal.throwIfAborted();
			await options.onResponse?.(response, request);
		},
		onSuccess: async (data, request) => {
			signal.throwIfAborted();
			await options.onSuccess?.(data as T, request);
		},
		onError: (error, request) => {
			if (current() && !signal.aborted)
				return options.onError?.(error, request);
		},
		retry: {
			attempts: 0,
			...options.retry,
			when: (context) => {
				signal.throwIfAborted();
				return options.retry?.when
					? options.retry.when(context)
					: context.response?.ok === false;
			},
		},
	};
}

export function createRequester(session: ApiSession, ready: Promise<void>) {
	const { config, controllers, emit } = session;
	const defaultTimeout = config.timeoutMs ?? 10_000;
	const transport = up(
		config.fetch ??
			((...args: Parameters<typeof fetch>) => globalThis.fetch(...args)),
	);

	async function send<T>(
		environment: ApiEnvironment,
		path: string,
		options: ApiRequestOptions<T>,
		signal: AbortSignal,
		current: () => boolean,
	): Promise<T> {
		const url = resolveApiUrl(environment.baseUrl, path, config.origin);
		const headers =
			typeof environment.headers === "function"
				? await environment.headers()
				: environment.headers;
		const token = await environment.getToken?.();
		signal.throwIfAborted();
		const result = await transport<
			unknown,
			StandardSchemaV1<unknown, T>,
			unknown
		>(url, {
			timeout: defaultTimeout,
			credentials: environment.credentials ?? "same-origin",
			// Cross-origin redirects must not forward environment credentials.
			redirect: "error",
			...options,
			...guardHooks(options, signal, current),
			// A JS caller cannot override the selected environment with baseUrl.
			baseUrl: undefined,
			headers: mergeHeaders(
				headers,
				token ? { Authorization: `Bearer ${token}` } : undefined,
				options.headers,
			),
			signal,
			parseResponse: options.parseResponse ?? parseResponse,
		});
		signal.throwIfAborted();
		return result as T;
	}

	/** `observe: false` keeps the result out of lastError and lastSuccessAt. */
	return async function perform<T>(
		path: string,
		options: ApiRequestOptions<T> = {},
		observe = true,
		expectedGeneration = session.generation,
	): Promise<T> {
		await ready;
		const environment = session.requireEnvironment();
		if (expectedGeneration !== session.generation)
			throw aborted("API environment changed.");
		const current = () =>
			!session.disposed && expectedGeneration === session.generation;
		const { controller, release } = createAbort(
			options.signal,
			options.timeout ?? defaultTimeout,
		);
		controllers.add(controller);
		emit({ pending: session.state.pending + 1 });
		try {
			const result = await raceAbort(
				send(environment, path, options, controller.signal, current),
				controller.signal,
			);
			if (!current()) throw aborted("API environment changed.");
			if (observe) emit({ lastError: null, lastSuccessAt: Date.now() });
			return result;
		} catch (cause) {
			if (current() && observe) {
				const error = describeApiError(cause);
				if (error.kind !== "aborted") emit({ lastError: error });
			}
			throw cause;
		} finally {
			release();
			controllers.delete(controller);
			if (current()) emit({ pending: Math.max(0, session.state.pending - 1) });
		}
	};
}

export type ApiRequester = ReturnType<typeof createRequester>;
