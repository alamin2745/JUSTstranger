const R = require("./_r");
const rid = () => Math.random().toString(36).slice(2, 10);

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const { a, id, text, since, reason } = req.body || {};
    if (!id || !/^[a-z0-9]{6,32}$/.test(id)) return res.status(400).json({ error: "bad id" });
    const me = "u:" + id;

    const leave = async () => {
      const [v] = await R(["GET", me]);
      if (v) await R(["SET", "end:" + v.split("|")[0], 1, "EX", 3600]);
      await R(["DEL", me], ["LREM", "q", 0, id]);
    };

    if (a === "join") {
      await leave();
      for (let i = 0; i < 5; i++) {
        const [o] = await R(["LPOP", "q"]);
        if (!o) break;
        if (o === id) continue;
        const [alive] = await R(["EXISTS", "hb:" + o]);
        if (!alive) continue;
        const room = rid();
        await R(
          ["SET", me, room + "|" + o, "EX", 3600],
          ["SET", "u:" + o, room + "|" + id, "EX", 3600],
          ["SET", "hb:" + id, 1, "EX", 15]
        );
        return res.json({ ok: 1 });
      }
      await R(["RPUSH", "q", id], ["SET", "hb:" + id, 1, "EX", 15]);
      return res.json({ ok: 1 });
    }

    if (a === "poll") {
      const [v] = await R(["GET", me], ["SET", "hb:" + id, 1, "EX", 15]);
      if (!v) return res.json({ s: "wait" });
      const [room, o] = v.split("|");
      const n0 = Number(since) || 0;
      const [end, ohb, raw] = await R(
        ["EXISTS", "end:" + room],
        ["EXISTS", "hb:" + o],
        ["LRANGE", "m:" + room, n0, -1]
      );
      const msgs = (raw || []).map((x) => {
        const m = JSON.parse(x);
        return { me: m.s === id, t: m.t };
      });
      return res.json({ s: end || !ohb ? "end" : "chat", msgs, n: n0 + msgs.length });
    }

    if (a === "send") {
      const [v] = await R(["GET", me]);
      const t = String(text || "").trim().slice(0, 500);
      if (!v || !t) return res.json({ ok: 0 });
      const room = v.split("|")[0];
      await R(["RPUSH", "m:" + room, JSON.stringify({ s: id, t })], ["EXPIRE", "m:" + room, 3600]);
      return res.json({ ok: 1 });
    }

    if (a === "report") {
      const [v] = await R(["GET", me]);
      if (v) {
        const room = v.split("|")[0];
        const [msgs] = await R(["LRANGE", "m:" + room, -20, -1]);
        await R(
          ["LPUSH", "reports", JSON.stringify({ room, reason: String(reason || "").slice(0, 40), msgs, ts: Date.now() })],
          ["LTRIM", "reports", 0, 199]
        );
      }
      await leave();
      return res.json({ ok: 1 });
    }

    if (a === "leave") {
      await leave();
      return res.json({ ok: 1 });
    }
    res.status(400).json({ error: "bad action" });
  } catch (e) {
    res.status(500).json({ error: "server" });
  }
};
