import express from "express"
import { createProxyMiddleware } from "http-proxy-middleware"
import type { Options } from "http-proxy-middleware"
import type { Request, Response } from "express"
import logger from "./logger.js"
import { config } from "./config.js"

const app = express()
const port = 3444

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

function getModel(req: Request) {
    const modelId = req.body?.model as string
    if (!modelId) {
        throw new Error(`No model specified in request body for ${req.method} ${req.url}`)
    }

    const model = config.models.find(m => m.id === modelId)
    if (!model) {
        throw new Error(`Model '${modelId}' not found`)
    }

    return model
}

function getProvider(req: Request) {
    const model = getModel(req)
    const provider = config.providers.find(p => p.id === model.providerId)
    if (!provider) {
        throw new Error(`Provider ${model.providerId} not found`)
    }

    return provider
}

const router = (req: Request): string | undefined => {
    return getProvider(req).baseUrl
}

// Create proxy middleware with configuration
const proxyOptions: Options<Request, Response> = {
    router: router,
    changeOrigin: true,
    timeout: config.timeout,
    followRedirects: config.followRedirects,
    pathRewrite: {
        '^/': '/', // Keep the original path
    },
    on: {
        proxyReq: (proxyReq, req) => {
            const model = getModel(req)
            const provider = getProvider(req)
            logger.info(`======Proxying ${req.method} ${req.url} to ${provider.baseUrl}${req.url}========`)

            // authorization for different provider
            const apiKey = process.env[provider.apiKeyEnv]
            if (!apiKey) {
                throw new Error(`API key not configured for provider ${provider.id}`)
            }
            proxyReq.setHeader('Authorization', `Bearer ${apiKey}`)

            // add extra headers
            model.extraHeaders.forEach((value, key) => {
                proxyReq.setHeader(key, value)
            })

            // add extra fields to request body
            if (model.extraFields.size <= 0) { return }

            // if no body found we skip the extra_fields
            if (!req.body || typeof req.body !== 'object') { return }

            model.extraFields.forEach((value, key) => {
                req.body[key] = value
            })

            const data = JSON.stringify(req.body)
            proxyReq.setHeader('Content-Type', 'application/json')
            proxyReq.setHeader('Content-Length', Buffer.byteLength(data))

            // Remove the old body reference and write the new one
            delete req.body
            proxyReq.write(data)
            proxyReq.end()
        },
        proxyRes: (proxyRes, _req) => {
            logger.info(`Received ${proxyRes.statusCode}`)
        }
    },
}

const proxy = createProxyMiddleware(proxyOptions)

// Health check endpoint
app.get("/health", (_req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        config: config,
    })
})

app.use('/', proxy)
app.listen(port, () => {
    logger.info(`🚀 Running on port ${port}`)
    config.models.forEach(model => {
        logger.info(`  - ${model.id} → ${model.providerId}`)
    })
})