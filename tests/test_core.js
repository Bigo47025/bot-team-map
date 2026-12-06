const assert = require("assert");
const C = require("../assets/js/core.js");

const ex = C.example();
assert.strictEqual(ex.bots.length, 5);
assert.strictEqual(ex.links.length, 5);

for (const mode of ["org", "flow"]) {
  const lay = C.layout(ex, mode);
  const ids = Object.keys(lay.nodes);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = lay.nodes[ids[i]], b = lay.nodes[ids[j]];
    const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    assert.ok(!overlap, mode + " overlap " + ids[i] + " " + ids[j]);
  }
  ids.forEach((id) => { const n = lay.nodes[id]; assert.ok(n.x >= 0 && n.y >= 0 && n.x + n.w <= lay.width && n.y + n.h <= lay.height, mode + " fits " + id); });
  assert.strictEqual(lay.edges.length, 5);
  assert.ok(lay.back["l4"], mode + " l4 is the feedback loop");
  assert.ok(!lay.back["l1"], mode + " l1 is forward");
  assert.deepStrictEqual(lay.layers.map((l) => l.length), [1, 2, 1, 1]);
  const svg = C.toSVG(ex, lay, { theme: "light", title: true });
  assert.ok(svg.startsWith("<svg") && svg.endsWith("</svg>"));
  assert.ok(svg.includes("Lead Planner") && svg.includes("Source notes"));
}
const org = C.layout(ex, "org");
assert.ok(org.nodes.b1.y < org.nodes.b2.y && org.nodes.b2.y < org.nodes.b3.y && org.nodes.b3.y < org.nodes.b4.y, "org layers go top to bottom");
const flow = C.layout(ex, "flow");
assert.ok(flow.nodes.b1.x < flow.nodes.b2.x && flow.nodes.b2.x < flow.nodes.b3.x, "flow layers go left to right");

const t = C.sanitize({ bots: [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "a", name: "dup" }],
  links: [{ from: "a", to: "b" }, { from: "a", to: "b" }, { from: "a", to: "a" }, { from: "a", to: "zzz" }] });
assert.strictEqual(t.bots.length, 2);
assert.strictEqual(t.links.length, 1);
assert.strictEqual(C.nextId(t.bots, "b"), "b1");
assert.deepStrictEqual(C.fromText(C.toJSON(ex)), ex);
assert.throws(() => C.fromText("{}"));

const team = C.sanitize({ bots: [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }], links: [{ from: "a", to: "b" }] });
const n = C.notes(team, C.layout(team, "org"));
assert.ok(n.some((x) => /not connected/.test(x.msg)) && n.some((x) => /does not say/.test(x.msg)));
assert.ok(C.layout(C.blank(), "flow").width > 0);
console.log("test_core.js ok");
