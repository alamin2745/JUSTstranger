// Tiny Upstash Redis REST client (works with Vercel's Upstash / KV integration)
const U = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const T = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
module.exports = async (...cmds) => {
  const r = await fetch(U + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + T },
    body: JSON.stringify(cmds),
  });
  const j = await r.json();
  return j.map((x) => x.result);
};
