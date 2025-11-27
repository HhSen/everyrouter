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
function transformKeysToCamel(obj: any): any {
    if (obj === null || typeof obj === "object") {
        return obj
    }

    if (Array.isArray(obj)) {
        return obj.map(transformKeysToCamel)
    }

    const transformed: any = {}
    for (const [key, value] of Object.entries(obj)) {
        const camelKey = snakeToCamel(key)
        transformed[camelKey] = transformKeysToCamel(value)
    }
    return transformed
}

/**
 * Transforms specific fields that need Map conversion
 */
function transformModelFields(model: any): any {
    return {
        ...model,
        extraHeaders: new Map(Object.entries(model.extraHeaders || {})),
        extraFields: new Map(Object.entries(model.extraFields || {}))
    }
}

interface ConfigJson {
    timeout?: number
    followRedirects?: boolean
    logLevel?: string
    models?: Array<{
        id: string
        provider_id: string
        extra_headers?: Record<string, string>
        extra_fields?: Record<string, string>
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
    extraHeaders: Map<string, string>
    extraFields: Map<string, string>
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
    } catch (error) {
        console.warn(`Warning: config.json not found at ${configPath}, using default values`)
    }

    const config = transformKeysToCamel(configJson)
    const models: Model[] = (config.models || []).map(transformModelFields)

    return {
        timeout: config.timeout || 30000,
        followRedirects: config.followRedirects ?? false,
        logLevel: config.logLevel || "info",
        providers: config.providers || [],
        models
    }
}

export const config = loadConfig()