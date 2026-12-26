import { aborted, ApiConfigurationError, describeApiError } from "./errors.ts";
import type { ApiRequester } from "./request.ts";
import type { ApiSession } from "./session.ts";
import type {
	ApiFailure,
	ApiHealthConfig,
	HealthResult,
	HealthSnapshot,
	HealthStatus,
} from "./types.ts";

const visible = () =>
	typeof document === "undefined" || document.visibilityState !== "hidden";

function failureStatus(error: ApiFailure): HealthStatus {
	if (error.kind === "http")
		return error.status === 401 || error.status === 403
			? "unauthorized"
			: "unhealthy";
	return error.kind === "network" || error.kind === "timeout"
		? "unreachable"
		: "unknown";
}

async function interpret(
	specification: ApiHealthConfig,
	data: unknown,
): Promise<HealthResult> {
	const report: HealthResult = specification.interpret
		? await specification.interpret(data)
		: { status: "healthy" };
	if (!report || !["healthy", "degraded", "unhealthy"].includes(report.status))
		throw new ApiConfigurationError(
			"Health interpreter must return healthy, degraded, or unhealthy.",
		);
	return report;
}

/** Health checks: one at a time, on demand or while the page is mounted and visible. */
export function createHealthMonitor(
	session: ApiSession,
	perform: ApiRequester,
	ready: Promise<void>,
) {
	let task: Promise<HealthSnapshot> | null = null;
	let mounted = false;
	let revision = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;

	const clearTimer = () => clearTimeout(timer);

	function schedule() {
		clearTimer();
		if (!mounted || session.disposed || !session.state.monitoring) return;
		if (!session.health || !visible()) return;
		timer = setTimeout(checkQuietly, session.config.pollIntervalMs ?? 30_000);
	}

	async function run(specification: ApiHealthConfig): Promise<HealthSnapshot> {
		const { generation } = session;
		const started = performance.now();
		const finish = (
			result: Pick<HealthSnapshot, "status" | "error">,
		): HealthSnapshot =>
			Object.freeze({
				...result,
				checking: false,
				checkedAt: Date.now(),
				latencyMs: Math.round(performance.now() - started),
			});
		let result: HealthSnapshot;
		try {
			const data = await perform(
				specification.path,
				{ timeout: specification.timeoutMs ?? 5_000 },
				false,
				generation,
			);
			result = finish(await interpret(specification, data));
		} catch (cause) {
			const error = describeApiError(cause);
			result = finish({ status: failureStatus(error), error });
		}
		if (session.disposed || generation !== session.generation)
			throw aborted("Health check superseded.");
		session.emit({ health: result });
		return result;
	}

	async function checkHealth(): Promise<HealthSnapshot> {
		await ready;
		session.requireEnvironment();
		if (task) return task;
		const specification = session.health;
		if (!specification) return session.state.health;
		clearTimer();
		session.emit({
			health: Object.freeze({ ...session.state.health, checking: true }),
		});
		const started = run(specification);
		task = started;
		try {
			return await started;
		} finally {
			if (task === started) {
				task = null;
				schedule();
			}
		}
	}

	// Automatic checks swallow failures; callers of checkHealth still see them.
	function checkQuietly() {
		void checkHealth().catch(() => {});
	}

	/** Restart the timer, checking right away if `now` and the page allows it. */
	function refresh(now: boolean) {
		clearTimer();
		if (now && mounted && session.health && visible()) checkQuietly();
	}
	const onVisibility = () => refresh(session.state.monitoring);

	return {
		checkHealth,
		refresh,
		/** Forget a check that belongs to the previous environment. */
		reset() {
			clearTimer();
			task = null;
		},
		async start() {
			const started = revision;
			await ready;
			if (started !== revision || session.disposed || mounted) return;
			if (typeof window === "undefined") return;
			mounted = true;
			document.addEventListener("visibilitychange", onVisibility);
			window.addEventListener("online", onVisibility);
			refresh(session.config.autoCheck !== false || session.state.monitoring);
		},
		stop() {
			revision++;
			mounted = false;
			clearTimer();
			if (typeof window === "undefined") return;
			document.removeEventListener("visibilitychange", onVisibility);
			window.removeEventListener("online", onVisibility);
		},
	};
}
