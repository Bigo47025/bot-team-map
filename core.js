(function (root) {
  "use strict";

  var NODE_W = 188, NODE_H = 66;
  var PALETTE = ["#6ee7c8", "#ffb86b", "#8fb4ff", "#f48fb1", "#c3a6ff", "#a5e36b"];
  var RULE_IDEAS = [
    "Needs a human approval before anything is sent or posted.",
    "Hand off at most once per hour.",
    "Always include the source links.",
    "Return a pass or fail list, not a paragraph.",
    "Never pass along private personal details.",
    "Stop and ask if the request is unclear."
  ];

  function str(v, n) { return String(v == null ? "" : v).slice(0, n || 200); }

  function blank() { return { name: "My bot team", bots: [], links: [], layout: "org" }; }

  function sanitize(x) {
    var t = blank();
    if (!x || typeof x !== "object") return t;
    t.name = str(x.name, 80) || t.name;
    t.layout = x.layout === "flow" ? "flow" : "org";
    var seen = {};
    (Array.isArray(x.bots) ? x.bots : []).slice(0, 40).forEach(function (b, i) {
      var id = str(b && b.id, 20) || "b" + (i + 1);
      if (seen[id]) return;
      seen[id] = true;
      t.bots.push({ id: id, name: str(b && b.name, 60) || "Bot " + (i + 1), role: str(b && b.role, 90) });
    });
    var lseen = {};
    (Array.isArray(x.links) ? x.links : []).slice(0, 120).forEach(function (l, i) {
      if (!l || !seen[l.from] || !seen[l.to] || l.from === l.to) return;
      var key = l.from + ">" + l.to;
      if (lseen[key]) return;
      lseen[key] = true;
      t.links.push({
        id: str(l.id, 24) || "l" + (i + 1), from: l.from, to: l.to, handoff: str(l.handoff, 120),
        rules: (Array.isArray(l.rules) ? l.rules : []).slice(0, 12).map(function (r) { return str(r, 200); })
      });
    });
    var lids = {};
    t.links.forEach(function (l, i) { if (lids[l.id]) l.id = "l" + (i + 1) + "x"; lids[l.id] = true; });
    return t;
  }

  function nextId(list, prefix) {
    var n = 0;
    list.forEach(function (o) { var m = String(o.id).match(/(\d+)$/); if (m) n = Math.max(n, +m[1]); });
    return prefix + (n + 1);
  }

  /* ---------- layout ---------- */
  function layout(team, mode) {
    var ids = team.bots.map(function (b) { return b.id; });
    var out = {}, inn = {};
    ids.forEach(function (id) { out[id] = []; inn[id] = []; });
    team.links.forEach(function (l) { if (out[l.from] && out[l.to]) { out[l.from].push(l); inn[l.to].push(l); } });

    // find feedback (back) edges with a depth-first search, roots first
    var st = {}, back = {};
    function dfs(u) {
      st[u] = 1;
      out[u].forEach(function (l) {
        if (st[l.to] === 1) back[l.id] = true;
        else if (!st[l.to]) dfs(l.to);
      });
      st[u] = 2;
    }
    ids.filter(function (id) { return !inn[id].length; }).forEach(function (id) { if (!st[id]) dfs(id); });
    ids.forEach(function (id) { if (!st[id]) dfs(id); });

    // longest-path layers over forward edges
    var memo = {};
    function layerOf(id) {
      if (memo[id] != null) return memo[id];
      memo[id] = 0;
      var best = 0;
      inn[id].forEach(function (l) { if (!back[l.id]) best = Math.max(best, layerOf(l.from) + 1); });
      memo[id] = best;
      return best;
    }
    var layers = [];
    ids.forEach(function (id) { var k = layerOf(id); (layers[k] = layers[k] || []).push(id); });
    layers = layers.map(function (l) { return l || []; });

    // reduce crossings with a few barycenter sweeps
    function pos(arr) { var m = {}; arr.forEach(function (id, i) { m[id] = i; }); return m; }
    function sweep(down) {
      var idx = layers.map(function (_, i) { return i; });
      var order = down ? idx.slice(1) : idx.slice(0, -1).reverse();
      order.forEach(function (li) {
        var ref = layers[down ? li - 1 : li + 1], rp = pos(ref), cur = layers[li];
        var bary = {};
        cur.forEach(function (id, k) {
          var nb = (down ? inn[id] : out[id]).filter(function (l) { return !back[l.id]; })
            .map(function (l) { return rp[down ? l.from : l.to]; }).filter(function (v) { return v != null; });
          bary[id] = nb.length ? nb.reduce(function (a, b) { return a + b; }, 0) / nb.length : k;
        });
        layers[li] = cur.slice().sort(function (a, b) { return bary[a] - bary[b]; });
      });
    }
    for (var s = 0; s < 4; s++) { sweep(true); sweep(false); }

    var flow = mode === "flow";
    var PAD = 36, GAPX = flow ? 150 : 34, GAPY = flow ? 34 : 96;
    var nodes = {};
    var maxCount = layers.reduce(function (m, l) { return Math.max(m, l.length); }, 0);
    var spanAcross = maxCount * (flow ? NODE_H : NODE_W) + Math.max(0, maxCount - 1) * (flow ? GAPY : GAPX);
    layers.forEach(function (arr, li) {
      var span = arr.length * (flow ? NODE_H : NODE_W) + Math.max(0, arr.length - 1) * (flow ? GAPY : GAPX);
      var off = (spanAcross - span) / 2;
      arr.forEach(function (id, i) {
        if (flow) nodes[id] = { x: PAD + li * (NODE_W + GAPX), y: PAD + off + i * (NODE_H + GAPY), w: NODE_W, h: NODE_H };
        else nodes[id] = { x: PAD + off + i * (NODE_W + GAPX), y: PAD + li * (NODE_H + GAPY), w: NODE_W, h: NODE_H };
      });
    });

    var edges = [], extraR = 0, extraB = 0;
    team.links.forEach(function (l) {
      var a = nodes[l.from], b = nodes[l.to];
      if (!a || !b) return;
      var d, lx, ly, isBack = !!back[l.id];
      if (!flow) {
        if (!isBack) {
          var sx = a.x + a.w / 2, sy = a.y + a.h, tx = b.x + b.w / 2, ty = b.y, my = ty - 34;
          d = sx === tx ? "M" + sx + " " + sy + " V" + ty : "M" + sx + " " + sy + " V" + my + " H" + tx + " V" + ty;
          lx = tx; ly = ty - 17;
          if (sx === tx) ly = (sy + ty) / 2;
        } else {
          var fx = a.x + a.w, fy = a.y + a.h / 2, ex = b.x + b.w, ey = b.y + b.h / 2, bulge = 84;
          d = "M" + fx + " " + fy + " C" + (fx + bulge) + " " + fy + " " + (ex + bulge) + " " + ey + " " + ex + " " + ey;
          lx = Math.max(fx, ex) + bulge * 0.75; ly = (fy + ey) / 2;
          extraR = Math.max(extraR, bulge + 140);
        }
      } else {
        if (!isBack) {
          var x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2, mx = (x1 + x2) / 2;
          d = "M" + x1 + " " + y1 + " C" + mx + " " + y1 + " " + mx + " " + y2 + " " + x2 + " " + y2;
          lx = mx; ly = (y1 + y2) / 2;
        } else {
          var bx = a.x + a.w / 2, by = a.y + a.h, cx = b.x + b.w / 2, cy = b.y + b.h, depth = 74;
          d = "M" + bx + " " + by + " C" + bx + " " + (by + depth) + " " + cx + " " + (cy + depth) + " " + cx + " " + cy;
          lx = (bx + cx) / 2; ly = Math.max(by, cy) + depth * 0.75;
          extraB = Math.max(extraB, depth + 40);
        }
      }
      edges.push({ id: l.id, from: l.from, to: l.to, d: d, lx: lx, ly: ly, back: isBack });
    });

    var width = PAD * 2 + (flow ? Math.max(1, layers.length) * NODE_W + Math.max(0, layers.length - 1) * GAPX : spanAcross) + extraR;
    var height = PAD * 2 + (flow ? spanAcross : Math.max(1, layers.length) * NODE_H + Math.max(0, layers.length - 1) * GAPY) + extraB;
    if (!ids.length) { width = 520; height = 220; }
    return { nodes: nodes, edges: edges, width: Math.round(width), height: Math.round(height), layers: layers, back: back };
  }

  /* ---------- SVG ---------- */
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function trunc(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + "\u2026" : s; }
  function colorFor(team, id) { var i = team.bots.findIndex(function (b) { return b.id === id; }); return PALETTE[(i < 0 ? 0 : i) % PALETTE.length]; }

  function toSVG(team, lay, opts) {
    opts = opts || {};
    var dark = opts.theme !== "light";
    var bg = dark ? "#0f1424" : "#ffffff", node = dark ? "#18203a" : "#f4f6fb", ink = dark ? "#eaf0ff" : "#14203a",
      muted = dark ? "#9aa8c9" : "#5a6784", line = dark ? "#6f7fa8" : "#7c89a8", sel = "#ffb86b", labelBg = dark ? "#0f1424" : "#ffffff";
    var w = lay.width, h = lay.height + (opts.title ? 34 : 0), dy = opts.title ? 34 : 0;
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" font-family="Helvetica, Arial, sans-serif" role="img" aria-label="' + esc(team.name) + ' diagram">'];
    s.push("<defs>" +
      '<marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + line + '"/></marker>' +
      '<marker id="ars" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + sel + '"/></marker></defs>');
    s.push('<rect width="100%" height="100%" fill="' + bg + '"/>');
    if (opts.title) s.push('<text x="24" y="26" font-size="17" font-weight="700" fill="' + ink + '">' + esc(team.name) + "</text>");
    s.push('<g transform="translate(0 ' + dy + ')">');
    if (!team.bots.length) {
      s.push('<text x="' + w / 2 + '" y="' + h / 2 + '" text-anchor="middle" font-size="15" fill="' + muted + '">Add a bot to start your team map.</text>');
    }
    lay.edges.forEach(function (e) {
      var isSel = opts.selected && opts.selected.type === "link" && opts.selected.id === e.id;
      s.push('<g data-edge="' + esc(e.id) + '" style="cursor:pointer"><path d="' + e.d + '" fill="none" stroke="transparent" stroke-width="16"/>' +
        '<path d="' + e.d + '" fill="none" stroke="' + (isSel ? sel : line) + '" stroke-width="' + (isSel ? 2.6 : 1.8) + '"' + (e.back ? ' stroke-dasharray="6 5"' : "") + ' marker-end="url(#' + (isSel ? "ars" : "ar") + ')"/></g>');
    });
    lay.edges.forEach(function (e) {
      var l = team.links.filter(function (x) { return x.id === e.id; })[0];
      if (!l) return;
      var isSel = opts.selected && opts.selected.type === "link" && opts.selected.id === e.id;
      var txt = trunc(l.handoff || "hands off", 26) + (l.rules.length ? " \u00b7 " + l.rules.length + (l.rules.length === 1 ? " rule" : " rules") : "");
      var lw = Math.max(54, txt.length * 6.1 + 14);
      s.push('<g data-edge="' + esc(e.id) + '" style="cursor:pointer"><rect x="' + (e.lx - lw / 2) + '" y="' + (e.ly - 11) + '" width="' + lw + '" height="22" rx="11" fill="' + labelBg + '" stroke="' + (isSel ? sel : line) + '" stroke-width="1"/>' +
        '<text x="' + e.lx + '" y="' + (e.ly + 4) + '" text-anchor="middle" font-size="11" fill="' + (isSel ? sel : ink) + '">' + esc(txt) + "</text></g>");
    });
    team.bots.forEach(function (b) {
      var n = lay.nodes[b.id]; if (!n) return;
      var c = colorFor(team, b.id), isSel = opts.selected && opts.selected.type === "bot" && opts.selected.id === b.id;
      s.push('<g data-node="' + esc(b.id) + '" style="cursor:pointer">' +
        '<rect x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="' + n.h + '" rx="12" fill="' + node + '" stroke="' + (isSel ? sel : line) + '" stroke-width="' + (isSel ? 2.6 : 1.2) + '"/>' +
        '<rect x="' + n.x + '" y="' + (n.y + 10) + '" width="5" height="' + (n.h - 20) + '" rx="2.5" fill="' + c + '"/>' +
        '<text x="' + (n.x + 18) + '" y="' + (n.y + 27) + '" font-size="14" font-weight="700" fill="' + ink + '">' + esc(trunc(b.name, 21)) + "</text>" +
        '<text x="' + (n.x + 18) + '" y="' + (n.y + 46) + '" font-size="11.5" fill="' + muted + '">' + esc(trunc(b.role || "No role yet", 29)) + "</text></g>");
    });
    s.push("</g></svg>");
    return s.join("");
  }

  /* ---------- notes ---------- */
  function notes(team, lay) {
    var out = [];
    var linked = {};
    team.links.forEach(function (l) { linked[l.from] = true; linked[l.to] = true; });
    if (team.bots.length > 1) team.bots.forEach(function (b) { if (!linked[b.id]) out.push({ level: "warn", msg: b.name + " is not connected to anyone." }); });
    team.bots.forEach(function (b) { if (!b.role.trim()) out.push({ level: "info", msg: b.name + " has no role description." }); });
    team.links.forEach(function (l) {
      var a = team.bots.filter(function (b) { return b.id === l.from; })[0], b = team.bots.filter(function (x) { return x.id === l.to; })[0];
      var nm = (a ? a.name : "?") + " \u2192 " + (b ? b.name : "?");
      if (!l.handoff.trim()) out.push({ level: "warn", msg: nm + " does not say what is handed off." });
      if (!l.rules.filter(Boolean).length) out.push({ level: "info", msg: nm + " has no rules yet." });
      if (lay.back[l.id]) out.push({ level: "info", msg: nm + " loops back to an earlier bot (dashed line). That is fine for review loops." });
    });
    team.bots.forEach(function (bt) {
      var inc = team.links.filter(function (l) { return l.to === bt.id; }).length;
      if (inc > 3) out.push({ level: "warn", msg: bt.name + " receives from " + inc + " bots. Consider a coordinator in front." });
    });
    if (!team.bots.length) out.push({ level: "info", msg: "No bots yet." });
    return out;
  }

  /* ---------- example ---------- */
  function example() {
    return sanitize({
      name: "Content team (example)", layout: "org",
      bots: [
        { id: "b1", name: "Lead Planner", role: "Sets the weekly topics and approves final drafts" },
        { id: "b2", name: "Researcher", role: "Finds sources and collects facts" },
        { id: "b3", name: "Writer", role: "Turns notes into draft posts" },
        { id: "b4", name: "Fact Checker", role: "Verifies every claim in a draft" },
        { id: "b5", name: "Scheduler", role: "Queues approved posts at the best times" }
      ],
      links: [
        { id: "l1", from: "b1", to: "b2", handoff: "Topic brief", rules: ["Include the audience and a deadline.", "Stop and ask if the request is unclear."] },
        { id: "l2", from: "b2", to: "b3", handoff: "Source notes", rules: ["Always include the source links.", "Mark anything you could not confirm."] },
        { id: "l3", from: "b3", to: "b4", handoff: "Draft post", rules: ["Highlight every number and name."] },
        { id: "l4", from: "b4", to: "b1", handoff: "Checked draft", rules: ["Return a pass or fail list, not a paragraph.", "Needs a human approval before anything is sent or posted."] },
        { id: "l5", from: "b1", to: "b5", handoff: "Approved post", rules: ["Hand off at most once per hour.", "Never pass along private personal details."] }
      ]
    });
  }

  function toJSON(team) { return JSON.stringify({ format: "bot-team-map", version: 1, team: team }, null, 2); }
  function fromText(t) {
    var d = JSON.parse(String(t || "").trim());
    if (d && d.format === "bot-team-map" && d.team) d = d.team;
    if (!d || !Array.isArray(d.bots)) throw new Error("That file is not a team map.");
    return sanitize(d);
  }

  var api = { NODE_W: NODE_W, NODE_H: NODE_H, PALETTE: PALETTE, RULE_IDEAS: RULE_IDEAS, blank: blank, sanitize: sanitize, nextId: nextId,
    layout: layout, toSVG: toSVG, notes: notes, example: example, toJSON: toJSON, fromText: fromText, colorFor: colorFor };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.TeamCore = api;
})(typeof self !== "undefined" ? self : this);
