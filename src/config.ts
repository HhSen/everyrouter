import { readFileSync } from "fs"
import { join } from "path"
import { fileURLToPath } from "url"
import { dirname } from "path"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * Transforms snake_case string to camelCase
 * Example: provider_id -> providerId, extra_headers -> extraHeaders
 */
function snakeToCamel(str: string): string {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
}

/**
 * Recursively transforms object keys from snake_case to camelCase
 * Handles nested objects and arrays
 */
function transformKeysToCamel(obj: unknown): unknown {
    if (obj === null || typeof obj !== "object") {
        return obj
    }

    if (Array.isArray(obj)) {
        return obj.map(transformKeysToCamel)
    }

    const transformed: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
        const camelKey = snakeToCamel(key)
        transformed[camelKey] = transformKeysToCamel(value)
    }
    return transformed
}

interface ConfigJson {
    timeout?: number
    followRedirects?: boolean
    logLevel?: string
    models?: Array<{
        id: string
        provider_id: string
        extra_headers?: Record<string, unknown>
        extra_fields?: Record<string, unknown>
    }>
    providers?: Array<Provider>
}

interface Provider {
    id: string
    baseUrl: string
    apiKeyEnv: string
}

export interface Model {
    id: string
    providerId: string
    extraHeaders: Map<string, unknown>
    extraFields: Map<string, unknown>
}

export interface Config {
    timeout: number
    followRedirects: boolean
    logLevel: string
    models: Array<Model>
    providers: Array<Provider>
}

function loadConfig(): Config {
    const configPath = join(__dirname, "..", "config.json")
    let configJson: ConfigJson = {}

    try {
        const file = readFileSync(configPath, "utf-8")
        configJson = JSON.parse(file)
    } catch {
        console.warn(`Warning: config.json not found at ${configPath}, using default values`)
    }

    const config = transformKeysToCamel(configJson) as Config

    const models: Model[] = (config.models || []).map((m: unknown) => {
        const model = m as {
            id: string
            providerId: string
            extraHeaders?: Record<string, unknown>
            extraFields?: Record<string, unknown>
        }
        const extraHeaders = new Map<string, unknown>()
        if (model.extraHeaders && typeof model.extraHeaders === "object") {
            for (const [key, value] of Object.entries(model.extraHeaders)) {
                extraHeaders.set(key, value)
            }
        }

        const extraFields = new Map<string, unknown>()
        if (model.extraFields && typeof model.extraFields === "object") {
            for (const [key, value] of Object.entries(model.extraFields)) {
                extraFields.set(key, value)
            }
        }

        return {
            id: model.id,
            providerId: model.providerId,
            extraHeaders,
            extraFields,
        }
    })

    return {
        timeout: config.timeout || 30000,
        followRedirects: config.followRedirects ?? false,
        logLevel: config.logLevel || "info",
        providers: config.providers || [],
        models,
    }
}

export const config = loadConfig()