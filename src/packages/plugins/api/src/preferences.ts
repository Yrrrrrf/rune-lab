import type { ApiSession } from "./session.ts";
import type { ApiPersistence } from "./types.ts";

/** Restores and saves the selected environment and the monitoring switch. */
export function createPreferences(
	session: ApiSession,
	persistence?: ApiPersistence,
) {
	const storage = session.config.persist === false ? undefined : persistence;
	let revision = 0;
	let writeQueue = Promise.resolve();

	async function restore() {
		if (!storage) return;
		const started = revision;
		try {
			const raw = await storage.get("preferences");
			if (!raw || session.disposed || started !== revision) return;
			const saved: unknown = JSON.parse(raw);
			if (!saved || typeof saved !== "object") return;
			const { environmentId, monitoring } = saved as Record<string, unknown>;
			const environment = session.environments.find(
				(env) => env.id === environmentId,
			);
			session.emit({
				environmentId: environment?.id ?? session.state.environmentId,
				monitoring:
					typeof monitoring === "boolean"
						? monitoring
						: session.state.monitoring,
			});
		} catch {
			session.emit({
				persistenceError: "API preferences could not be restored.",
			});
		}
	}

	return {
		ready: restore(),
		/** An explicit choice wins over a restore that is still running. */
		touch() {
			revision++;
		},
		save() {
			if (!storage || session.disposed) return;
			const { environmentId, monitoring } = session.state;
			const saved = JSON.stringify({ environmentId, monitoring });
			writeQueue = writeQueue
				.then(() => storage.set("preferences", saved))
				.then(
					() => session.emit({ persistenceError: null }),
					() =>
						session.emit({
							persistenceError: "API preferences could not be saved.",
						}),
				);
		},
	};
}
