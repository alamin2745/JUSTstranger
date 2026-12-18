# JUSTstranger

Anonymous one-to-one text chat. Static frontend (`public/`) + Vercel serverless API (`api/chat.js`) + Upstash Redis.

Vercel functions can't hold WebSocket connections, so chat uses short polling (about every 1.2s) with Redis as the shared store.

## Deploy
1. Push this folder to a GitHub repo, then **Add New > Project** on vercel.com and import it (no build settings needed).
2. In the project, open **Storage / Marketplace**, add **Upstash Redis** and connect it. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
3. Redeploy. Done.

CLI alternative: `npm i -g vercel && vercel --prod`, then add the Upstash integration in the dashboard.

## Reports
Reported chats (last 20 messages) are stored in the Redis list `reports`. View them in the Upstash console with `LRANGE reports 0 -1`.
