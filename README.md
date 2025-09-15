# Brainrot vs Intellectual

A minimal web app that analyzes Twitter vibes (Brainrot vs Intellectual). Uses a Node/Express API to fetch tweets via Twitter API v2 and a lightweight heuristic classifier. Falls back to a deterministic local estimate if the API is unavailable.

## Local development

```bash
# Install deps
npm install

# Set bearer (from X Developer Portal, Basic tier or higher)
export TWITTER_BEARER='YOUR_V2_BEARER_TOKEN'

# Run
node server.js
# open http://localhost:8877
```

## Environment
- TWITTER_BEARER: v2 Bearer Token with read access (Basic tier).
- PORT (optional): defaults to 8877.

## Security
- Do not commit secrets. Use environment variables.

## License
MIT
