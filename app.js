(function () {
  "use strict";
  var C = window.TeamCore, KEY = "bot-team-map-v1";
  var team = load(), sel = null;

  function load() { try { var r = localStorage.getItem(KEY); if (r) return C.sanitize(JSON.parse(r)); } catch (e) { /* ignore */ } return C.example(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(team)); } catch (e) { /* ignore */ } }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function botName(id) { var b = team.bots.filter(function (x) { return x.id === id; })[0]; return b ? b.name : "?"; }
  function say(m) { $("toast").textContent = m; }
  function findLink(id) { return team.links.filter(function (l) { return l.id === id; })[0]; }
  function findBot(id) { return team.bots.filter(function (b) { return b.id === id; })[0]; }

  function renderAll(keepInputs) {
    var lay = C.layout(team, team.layout);
    $("canvas").innerHTML = C.toSVG(team, lay, { theme: "dark", selected: sel });
    // fit to the panel, but never shrink below 70% so the text stays readable (the panel scrolls sideways)
    var svgEl = $("canvas").firstChild;
    if (svgEl && svgEl.getAttribute) { var nat = +svgEl.getAttribute("width"); svgEl.style.width = Math.round(Math.min(nat, Math.max($("canvas").clientWidth, nat * 0.7))) + "px"; svgEl.style.height = "auto"; }
    $("lay-org").className = team.layout === "org" ? "on" : "";
    $("lay-flow").className = team.layout === "flow" ? "on" : "";
    if (!keepInputs) $("team-name").value = team.name;
    var opts = team.bots.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.name) + "</option>"; }).join("");
    ["link-from", "link-to"].forEach(function (id, k) {
      var el = $(id), cur = el.value; el.innerHTML = opts;
      if (cur && findBot(cur)) el.value = cur; else if (team.bots[k]) el.value = team.bots[Math.min(k, team.bots.length - 1)].id;
    });
    $("bot-list").innerHTML = team.bots.map(function (b) {
      return '<li><button type="button" class="item' + (sel && sel.type === "bot" && sel.id === b.id ? " on" : "") + '" data-bot="' + esc(b.id) + '"><i style="background:' + C.colorFor(team, b.id) + '"></i><span><strong>' + esc(b.name) + "</strong><small>" + esc(b.role || "No role yet") + "</small></span></button></li>";
    }).join("") || '<li class="muted small">No bots yet.</li>';
    $("link-list").innerHTML = team.links.map(function (l) {
      return '<li><button type="button" class="item' + (sel && sel.type === "link" && sel.id === l.id ? " on" : "") + '" data-link="' + esc(l.id) + '"><span><strong>' + esc(botName(l.from)) + " &rarr; " + esc(botName(l.to)) + "</strong><small>" + esc(l.handoff || "No handoff text") + (l.rules.length ? " · " + l.rules.length + " rule" + (l.rules.length === 1 ? "" : "s") : "") + "</small></span></button></li>";
    }).join("") || '<li class="muted small">No links yet.</li>';
    $("notes").innerHTML = C.notes(team, lay).map(function (n) { return '<li class="' + n.level + '">' + esc(n.msg) + "</li>"; }).join("");
    renderInspector();
    save();
  }

  function renderInspector() {
    var el = $("inspector"), h = "";
    if (sel && sel.type === "link" && findLink(sel.id)) {
      var l = findLink(sel.id);
      var opts = function (cur) { return team.bots.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === cur ? " selected" : "") + ">" + esc(b.name) + "</option>"; }).join(""); };
      h += "<h2>Rules for this link</h2>" +
        '<div class="row"><select data-lf="from" aria-label="From">' + opts(l.from) + '</select><span aria-hidden="true">&rarr;</span><select data-lf="to" aria-label="To">' + opts(l.to) + "</select></div>" +
        '<label class="field"><span>What is handed off</span><input type="text" data-lf="handoff" value="' + esc(l.handoff) + '" placeholder="Example: Draft post"></label>' +
        '<div class="field"><span>Rules</span>' + l.rules.map(function (r, i) {
          return '<div class="row"><input type="text" data-rule="' + i + '" value="' + esc(r) + '" placeholder="Example: Always include the source links." aria-label="Rule ' + (i + 1) + '"><button type="button" class="btn small danger" data-del-rule="' + i + '" aria-label="Remove rule">&times;</button></div>';
        }).join("") + '<button type="button" class="btn small" id="add-rule">Add a rule</button></div>' +
        '<p class="muted small">Ideas</p><div class="chips">' + C.RULE_IDEAS.map(function (r, i) { return '<button type="button" class="chip" data-idea="' + i + '">' + esc(r) + "</button>"; }).join("") + "</div>" +
        '<div class="row wrap"><button type="button" class="btn small" id="reverse">Reverse direction</button><button type="button" class="btn small danger" id="del-link">Delete link</button></div>';
    } else if (sel && sel.type === "bot" && findBot(sel.id)) {
      var b = findBot(sel.id);
      var out = team.links.filter(function (x) { return x.from === b.id; }), inn = team.links.filter(function (x) { return x.to === b.id; });
      h += "<h2>Bot</h2>" +
        '<label class="field"><span>Name</span><input type="text" data-bf="name" value="' + esc(b.name) + '"></label>' +
        '<label class="field"><span>Role</span><input type="text" data-bf="role" value="' + esc(b.role) + '"></label>' +
        '<p class="muted small">Receives from: ' + (inn.length ? esc(inn.map(function (x) { return botName(x.from) + " (" + (x.handoff || "unspecified") + ")"; }).join(", ")) : "nobody") + "</p>" +
        '<p class="muted small">Hands off to: ' + (out.length ? esc(out.map(function (x) { return botName(x.to) + " (" + (x.handoff || "unspecified") + ")"; }).join(", ")) : "nobody") + "</p>" +
        '<button type="button" class="btn small danger" id="del-bot">Delete bot</button>';
    } else {
      h += "<h2>Rules panel</h2><p class=\"muted\">Click a link in the diagram or the list to write its rules. Click a bot to rename it or change its role.</p>" +
        '<ul class="how"><li>Add bots on the left.</li><li>Connect two bots and say what is handed off.</li><li>Select the link to add rules.</li><li>Switch between org chart and flow.</li><li>Export a PNG, SVG or JSON.</li></ul>';
    }
    el.innerHTML = h;
  }

  /* ---------- events ---------- */
  $("team-name").addEventListener("input", function (e) { team.name = e.target.value.slice(0, 80); save(); });
  $("add-bot").addEventListener("click", function () {
    var n = $("bot-name").value.trim(); if (!n) { $("bot-name").focus(); return; }
    var b = { id: C.nextId(team.bots, "b"), name: n.slice(0, 60), role: $("bot-role").value.trim().slice(0, 90) };
    team.bots.push(b); $("bot-name").value = ""; $("bot-role").value = ""; sel = { type: "bot", id: b.id }; renderAll(true);
  });
  $("bot-name").addEventListener("keydown", function (e) { if (e.key === "Enter") $("add-bot").click(); });
  $("bot-role").addEventListener("keydown", function (e) { if (e.key === "Enter") $("add-bot").click(); });
  $("add-link").addEventListener("click", function () {
    var f = $("link-from").value, t = $("link-to").value, m = $("link-msg");
    if (!f || !t) { m.textContent = "Add two bots first."; return; }
    if (f === t) { m.textContent = "A bot cannot hand off to itself."; return; }
    if (team.links.some(function (l) { return l.from === f && l.to === t; })) { m.textContent = "That link already exists."; return; }
    var l = { id: C.nextId(team.links, "l"), from: f, to: t, handoff: $("link-handoff").value.trim().slice(0, 120), rules: [] };
    team.links.push(l); $("link-handoff").value = ""; m.textContent = ""; sel = { type: "link", id: l.id }; renderAll(true);
  });
  $("link-handoff").addEventListener("keydown", function (e) { if (e.key === "Enter") $("add-link").click(); });
  $("lay-org").addEventListener("click", function () { team.layout = "org"; renderAll(true); });
  $("lay-flow").addEventListener("click", function () { team.layout = "flow"; renderAll(true); });

  $("canvas").addEventListener("click", function (e) {
    var n = e.target.closest("[data-node]"), g = e.target.closest("[data-edge]");
    if (n) sel = { type: "bot", id: n.getAttribute("data-node") };
    else if (g) sel = { type: "link", id: g.getAttribute("data-edge") };
    else sel = null;
    renderAll(true);
  });
  document.querySelector(".left").addEventListener("click", function (e) {
    var b = e.target.closest("[data-bot]"), l = e.target.closest("[data-link]");
    if (b) { sel = { type: "bot", id: b.getAttribute("data-bot") }; renderAll(true); }
    if (l) { sel = { type: "link", id: l.getAttribute("data-link") }; renderAll(true); }
  });

  var insp = $("inspector");
  insp.addEventListener("input", function (e) {
    var t = e.target;
    if (sel && sel.type === "link") {
      var l = findLink(sel.id); if (!l) return;
      if (t.hasAttribute("data-rule")) l.rules[+t.getAttribute("data-rule")] = t.value.slice(0, 200);
      if (t.getAttribute("data-lf") === "handoff") l.handoff = t.value.slice(0, 120);
    }
    if (sel && sel.type === "bot") {
      var b = findBot(sel.id); if (!b) return;
      if (t.getAttribute("data-bf") === "name") b.name = t.value.slice(0, 60) || b.name;
      if (t.getAttribute("data-bf") === "role") b.role = t.value.slice(0, 90);
    }
    softRender();
  });
  // re-render the diagram and lists without rebuilding the inspector, so typing keeps focus
  function softRender() {
    var lay = C.layout(team, team.layout);
    $("canvas").innerHTML = C.toSVG(team, lay, { theme: "dark", selected: sel });
    // fit to the panel, but never shrink below 70% so the text stays readable (the panel scrolls sideways)
    var svgEl = $("canvas").firstChild;
    if (svgEl && svgEl.getAttribute) { var nat = +svgEl.getAttribute("width"); svgEl.style.width = Math.round(Math.min(nat, Math.max($("canvas").clientWidth, nat * 0.7))) + "px"; svgEl.style.height = "auto"; }
    $("notes").innerHTML = C.notes(team, lay).map(function (n) { return '<li class="' + n.level + '">' + esc(n.msg) + "</li>"; }).join("");
    $("bot-list").querySelectorAll("[data-bot]").forEach(function (el) { var b = findBot(el.getAttribute("data-bot")); if (b) { el.querySelector("strong").textContent = b.name; el.querySelector("small").textContent = b.role || "No role yet"; } });
    $("link-list").querySelectorAll("[data-link]").forEach(function (el) { var l = findLink(el.getAttribute("data-link")); if (l) { el.querySelector("strong").textContent = botName(l.from) + " \u2192 " + botName(l.to); el.querySelector("small").textContent = (l.handoff || "No handoff text") + (l.rules.length ? " \u00b7 " + l.rules.length + " rule" + (l.rules.length === 1 ? "" : "s") : ""); } });
    save();
  }
  insp.addEventListener("change", function (e) {
    var t = e.target, f = t.getAttribute("data-lf");
    if (f === "from" || f === "to") {
      var l = findLink(sel.id), other = f === "from" ? l.to : l.from;
      if (t.value === other) { say("A bot cannot hand off to itself."); renderAll(true); return; }
      if (team.links.some(function (x) { return x !== l && ((f === "from" && x.from === t.value && x.to === l.to) || (f === "to" && x.to === t.value && x.from === l.from)); })) { say("That link already exists."); renderAll(true); return; }
      l[f] = t.value; renderAll(true);
    }
  });
  insp.addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t) return;
    var l = sel && sel.type === "link" ? findLink(sel.id) : null;
    if (t.id === "add-rule" && l) { l.rules.push(""); renderAll(true); var ins = insp.querySelectorAll("[data-rule]"); if (ins.length) ins[ins.length - 1].focus(); }
    else if (t.hasAttribute("data-del-rule") && l) { l.rules.splice(+t.getAttribute("data-del-rule"), 1); renderAll(true); }
    else if (t.hasAttribute("data-idea") && l) { var r = C.RULE_IDEAS[+t.getAttribute("data-idea")]; if (l.rules.indexOf(r) < 0) l.rules.push(r); renderAll(true); }
    else if (t.id === "reverse" && l) {
      if (!team.links.some(function (x) { return x.from === l.to && x.to === l.from; })) { var a = l.from; l.from = l.to; l.to = a; renderAll(true); } else say("The reverse link already exists.");
    }
    else if (t.id === "del-link" && l) { team.links = team.links.filter(function (x) { return x !== l; }); sel = null; renderAll(true); }
    else if (t.id === "del-bot" && sel) { var id = sel.id; team.bots = team.bots.filter(function (b) { return b.id !== id; }); team.links = team.links.filter(function (x) { return x.from !== id && x.to !== id; }); sel = null; renderAll(true); }
  });

  /* ---------- export ---------- */
  function slug() { return (team.name || "team").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "team"; }
  function download(name, blob) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function exportSVG() { return C.toSVG(team, C.layout(team, team.layout), { theme: $("theme").value, title: true }); }
  $("ex-svg").addEventListener("click", function () { download(slug() + ".svg", new Blob([exportSVG()], { type: "image/svg+xml" })); say("Downloaded SVG."); });
  $("ex-json").addEventListener("click", function () { download(slug() + ".json", new Blob([C.toJSON(team)], { type: "application/json" })); say("Downloaded JSON."); });
  $("ex-png").addEventListener("click", function () {
    var svg = exportSVG(), m = svg.match(/viewBox="0 0 (\d+) (\d+)"/), w = +m[1], h = +m[2], scale = 2;
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement("canvas"); cv.width = w * scale; cv.height = h * scale;
      var ctx = cv.getContext("2d"); ctx.scale(scale, scale); ctx.drawImage(img, 0, 0, w, h);
      cv.toBlob(function (b) { if (b) { download(slug() + ".png", b); say("Downloaded PNG."); } else say("PNG export failed in this browser."); }, "image/png");
    };
    img.onerror = function () { say("PNG export failed in this browser. Try SVG."); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
  $("import-file").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { try { team = C.fromText(String(r.result)); sel = null; renderAll(); say("Imported " + team.name + "."); } catch (err) { say("Could not import: " + err.message); } };
    r.readAsText(f); e.target.value = "";
  });
  $("load-example").addEventListener("click", function () { team = C.example(); sel = null; renderAll(); say("Loaded the example team."); });
  $("clear").addEventListener("click", function () { if (window.confirm("Remove every bot and link?")) { team = C.blank(); sel = null; renderAll(); say("Cleared."); } });

  window.TeamApp = { team: function () { return team; }, select: function (s) { sel = s; renderAll(true); } };
  renderAll();
})();
