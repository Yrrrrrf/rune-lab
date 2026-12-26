import { createAccessor } from "rune-lab/ui";
import type { ApiClient } from "./client.ts";

export const API_PLUGIN_ID = "rune-lab.api";

export const getApiStore = createAccessor<ApiClient>(API_PLUGIN_ID, "api");
