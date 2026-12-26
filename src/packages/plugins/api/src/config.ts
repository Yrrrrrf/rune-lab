import { ApiConfigurationError } from "./errors.ts";
import type {
	ApiConfig,
	ApiEnvironment,
	ApiHealthConfig,
	ApiRawExecution,
} from "./types.ts";
import { resolveApiUrl } from "./url.ts";

const fail = (message: string): never => {
	throw new ApiConfigurationError(message);
};
const isText = (value: unknown): value is string =>
	typeof value === "string" && value.trim() !== "";
const isOptional = (value: unknown, type: string) =>
	value === undefined || typeof value === type;
const isDuration = (value: unknown) =>
	value === undefined || (Number.isFinite(value) && (value as number) > 0);

export function validateConfig(
	input: unknown,
): asserts input is ApiConfig | undefined {
	if (input === undefined) return;
	const config = input as ApiConfig;
	if (!Array.isArray(config?.environments))
		fail("API configuration requires an environments array.");

	const ids = new Set<string>();
	for (const environment of config.environments) {
		if (
			!isText(environment?.id) ||
			!isText(environment.label) ||
			!isText(environment.baseUrl) ||
			ids.has(environment.id)
		)
			fail("Every API environment needs a unique id, label, and baseUrl.");
		ids.add(environment.id);
		validateEnvironment(environment, config.origin);
	}
	if (
		config.initialEnvironment !== undefined &&
		!ids.has(config.initialEnvironment)
	)
		fail("initialEnvironment is not in environments.");
	for (const key of ["timeoutMs", "pollIntervalMs"] as const)
		if (!isDuration(config[key]))
			fail(`${key} must be a positive finite number.`);
	for (const key of ["autoCheck", "monitoring", "persist"] as const)
		if (!isOptional(config[key], "boolean")) fail(`${key} must be a boolean.`);
	if (!isOptional(config.fetch, "function")) fail("fetch must be a function.");
	validateHealth(config.health);
	validateRaw(config.execRaw);
}

function validateEnvironment(environment: ApiEnvironment, origin?: string) {
	// Validate relative URLs without requiring a browser during provider creation.
	resolveApiUrl(environment.baseUrl, "", origin ?? "http://relative.invalid");
	if (!isOptional(environment.getToken, "function"))
		fail("getToken must be a function.");
	if (environment.docsUrl) {
		const url = new URL(environment.docsUrl, "https://relative.invalid");
		if (!/^https?:$/.test(url.protocol) || url.username || url.password)
			fail("docsUrl must be an HTTP(S) URL or relative path.");
	}
	validateHealth(environment.health);
	validateRaw(environment.execRaw);
}

function validateHealth(value: ApiHealthConfig | false | undefined) {
	if (value === undefined || value === false) return;
	if (
		typeof value?.path !== "string" ||
		!isOptional(value.interpret, "function") ||
		!isDuration(value.timeoutMs)
	)
		fail("Health configuration requires a path and valid interpreter/timeout.");
}

function validateRaw(value: ApiRawExecution | false | undefined) {
	if (value === undefined || value === false) return;
	if (typeof value?.path !== "string" || !isOptional(value.body, "function"))
		fail("execRaw configuration requires a path and optional body function.");
}

export function freezeEnvironments(config: ApiConfig) {
	return Object.freeze(
		config.environments.map((env) =>
			Object.freeze({
				...env,
				health: env.health ? Object.freeze({ ...env.health }) : env.health,
				execRaw: env.execRaw ? Object.freeze({ ...env.execRaw }) : env.execRaw,
			}),
		),
	);
}
