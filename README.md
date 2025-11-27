# EveryRouter - Model-Based Proxy Router

A flexible Express.js proxy server that routes HTTP requests to different upstream providers based on model IDs specified in the request body. Perfect for managing multiple AI/API providers with a unified interface.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure models and providers:**
   ```bash
   # Copy the example config file
   cp config.example.json config.json
   
   # Edit config.json to configure your models and providers
   ```

3. **Set API keys as environment variables:**
   ```bash
   # Set API keys for your providers (e.g., MOONSHOT_API_KEY)
   export MOONSHOT_API_KEY=your-api-key-here
   ```

4. **Start the proxy server:**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Or production build
   npm run build
   npm start
   ```

## Docker Deployment

### Using Docker Compose

```bash
# Set your API keys in environment or .env file
export MOONSHOT_API_KEY=your-api-key-here

# Start the service
docker-compose up -d

# View logs
docker-compose logs -f
```

### Using Docker

```bash
# Build the image
docker build -t everyrouter .

# Run the container
docker run -d \
  -p 3443:3443 \
  -v $(pwd)/config.json:/app/config.json:ro \
  -v $(pwd)/logs:/app/logs \
  -e MOONSHOT_API_KEY=your-api-key-here \
  --name everyrouter \
  everyrouter
```

## Configuration

The proxy is configured via `config.json` file. Here's the structure:

```json
{
  "port": 3443,
  "timeout": 30000,
  "followRedirects": false,
  "logLevel": "info",
  "models": [
    {
      "id": "model-id",
      "provider_id": "provider-id",
      "extra_headers": {},
      "extra_fields": {
        "temperature": "0.6"
      }
    }
  ],
  "providers": [
    {
      "id": "provider-id",
      "baseUrl": "https://api.example.com/v1",
      "apiKeyEnv": "PROVIDER_API_KEY"
    }
  ]
}
```

### Configuration Options

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `port` | number | `3443` | Port for the proxy server |
| `timeout` | number | `30000` | Request timeout in milliseconds |
| `followRedirects` | boolean | `false` | Whether to follow redirects from upstream |
| `logLevel` | string | `info` | Logging level (error, warn, info, debug) |
| `models` | array | `[]` | Array of model configurations |
| `providers` | array | `[]` | Array of provider configurations |

### Model Configuration

- `id`: Unique identifier for the model (must match the `model` field in request body)
- `provider_id`: ID of the provider to route requests to
- `extra_headers`: Additional headers to add to proxied requests
- `extra_fields`: Additional fields to merge into the request body

### Provider Configuration

- `id`: Unique identifier for the provider (must match `provider_id` in models)
- `baseUrl`: Base URL of the upstream API
- `apiKeyEnv`: Environment variable name containing the API key

## Environment Variables

API keys are configured via environment variables. The variable names are specified in the provider configuration:

```bash
# Example: If provider has apiKeyEnv: "MOONSHOT_API_KEY"
export MOONSHOT_API_KEY=your-api-key-here
```

## Usage Examples

### Basic Request

All requests must include a `model` field in the request body:

```bash
# POST request with model specification
curl -X POST http://localhost:3443/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "kimi-k2-0905-previwe",
    "messages": [
      {"role": "user", "content": "Hello!"}
    ]
  }'
```

### Health Check

```bash
# Check server status and configuration
curl http://localhost:3443/health
```

Response includes:
- Server status
- Timestamp
- Current configuration (models and providers)

## How It Works

1. **Request Processing**: The server receives HTTP requests with a `model` field in the request body
2. **Model Lookup**: The server looks up the model configuration from `config.json`
3. **Provider Resolution**: Based on the model's `provider_id`, it finds the corresponding provider
4. **Request Routing**: The request is proxied to the provider's `baseUrl`
5. **Authentication**: API key from environment variable is added as `Authorization: Bearer <key>` header
6. **Header Injection**: Model-specific `extra_headers` are added to the request
7. **Body Enhancement**: Model-specific `extra_fields` are merged into the request body
8. **Response Forwarding**: The upstream response is returned to the client

## Features

- ✅ **Model-based routing**: Route requests to different providers based on model ID
- ✅ **Dynamic configuration**: Configure models and providers via JSON
- ✅ **Header injection**: Add custom headers per model
- ✅ **Body enhancement**: Merge additional fields into request body
- ✅ **Environment-based auth**: Secure API key management via environment variables
- ✅ **Request logging**: Comprehensive logging for debugging and monitoring
- ✅ **Docker support**: Easy deployment with Docker and Docker Compose
- ✅ **Health checks**: Built-in health endpoint for monitoring

## Development

```bash
# Run in development mode with auto-reload
npm run dev

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix

# Type checking
npm run type-check

# Build for production
npm run build
```

## Project Structure

```
everyrouter/
├── src/
│   ├── index.ts          # Main server entry point
│   ├── config.ts         # Configuration loader
│   └── logger.ts         # Winston logger setup
├── config.json           # Runtime configuration (create from config.example.json)
├── config.example.json   # Example configuration file
├── docker-compose.yml    # Docker Compose configuration
├── Dockerfile            # Docker image definition
└── package.json          # Dependencies and scripts
```

## License

ISC
