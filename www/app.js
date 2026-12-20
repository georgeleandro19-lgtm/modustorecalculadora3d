(function () {
  "use strict";

  var NUM = ["extra","falha","horas","pecas","watts","tarifa","desgaste","minutos","valorhora","embalagem","outros","frete","comissao","taxafixa","extras","imposto","margem","horaalvo","desconto","kitdesc","encn","enchoras","encvh","encmin","encpag","encurg","encsinal"];
  var TIER_DEF = [[0, 20, 4], [80, 14, 16], [100, 14, 20], [200, 14, 26]];
  var FIL_DEF = [{ nome: "Preto PLA", kg: 95, g: 30 }, { nome: "Laranja PLA", kg: 110, g: 12 }];
  var MAX_CORES = 6;
  var el = {};
  NUM.concat(["nome", "modo", "arredonda", "kitqtd", "encqtd"]).forEach(function (id) { el[id] = document.getElementById(id); });
  function $(id) { return document.getElementById(id); }

  var brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  var brl4 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 4, maximumFractionDigits: 4 });
  var pct1 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var pctN = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  var produtos = [];
  var atual = -1;

  try { produtos = JSON.parse(localStorage.getItem("calc3d-produtos") || "[]"); if (!Array.isArray(produtos)) produtos = []; } catch (e) { produtos = []; }
  function persistirLista() { try { localStorage.setItem("calc3d-produtos", JSON.stringify(produtos)); } catch (e) {} }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function set(id, t) { $(id).textContent = t; }
  function num(id) { var v = parseFloat($(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function pos(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function cls(v) { return v >= 0 ? "pos" : "neg"; }

  /* ---------- navegação entre telas ---------- */
  var SCREENS = ["inicio", "peca", "preco", "margens", "kits", "encomenda", "salvas", "ajustes"];
  var TITLES = { peca: "Peça", preco: "Preço de venda", margens: "Opções de margem", kits: "Kits", encomenda: "Encomenda", salvas: "Peças salvas", ajustes: "Ajustes" };
  var NAV_DE = { inicio: "inicio", peca: "peca", preco: "preco", margens: "inicio", kits: "inicio", encomenda: "inicio", salvas: "salvas", ajustes: "ajustes" };

  function rota() {
    var h = (location.hash || "").replace("#", "");
    if (SCREENS.indexOf(h) < 0) h = "inicio";
    SCREENS.forEach(function (s) { $("s-" + s).hidden = s !== h; });
    $("topbar").hidden = h === "inicio";
    if (TITLES[h]) set("topTitle", TITLES[h]);
    $("minibar").hidden = h !== "peca";
    document.querySelectorAll("#bottomnav a").forEach(function (a) {
      if (a.getAttribute("data-nav") === NAV_DE[h]) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.querySelectorAll("#sidebar a[data-screen]").forEach(function (a) {
      if (a.getAttribute("data-screen") === h) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }
  function profundidade() { return (history.state && history.state.n) || 0; }
  function go(h, trocar) {
    if (location.hash === "#" + h) { rota(); return; }
    try {
      if (trocar) history.replaceState({ n: profundidade() }, "", "#" + h);
      else history.pushState({ n: profundidade() + 1 }, "", "#" + h);
    } catch (e) { location.hash = h; }
    rota();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    go(a.getAttribute("href").slice(1), a.hasAttribute("data-nav"));
  });
  window.addEventListener("popstate", rota);
  window.addEventListener("hashchange", rota);
  $("back").addEventListener("click", function () {
    if (profundidade() > 0) history.back(); else go("inicio", true);
  });

  var toastTimer = null;
  function aviso(t) {
    var x = $("toast"); x.textContent = t; x.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { x.classList.remove("on"); }, 2600);
  }

  /* ---------- campos dinâmicos ---------- */
  var tiersBox = $("tiers");
  TIER_DEF.forEach(function (t, i) {
    var row = document.createElement("div");
    row.className = "trow";
    row.innerHTML =
      '<label>A partir de<span class="inp money"><span>R$</span><input type="number" id="tlo' + i + '" inputmode="decimal" step="0.01" min="0" value="' + t[0] + '"' + (i === 0 ? " disabled" : "") + '></span></label>' +
      '<label>Comissão<span class="inp suf"><input type="number" id="tcom' + i + '" inputmode="decimal" step="0.01" min="0" value="' + t[1] + '"><span class="end">%</span></span></label>' +
      '<label>Taxa fixa<span class="inp money"><span>R$</span><input type="number" id="tfx' + i + '" inputmode="decimal" step="0.01" min="0" value="' + t[2] + '"></span></label>';
    tiersBox.appendChild(row);
  });

  var filasBox = $("filas");
  function addRow(f) {
    var row = document.createElement("div");
    row.className = "frow";
    row.innerHTML =
      '<label class="fn">Cor ou filamento<input type="text" class="f-nome" autocomplete="off"></label>' +
      '<label>Preço do kg<span class="inp money"><span>R$</span><input type="number" class="f-kg" inputmode="decimal" step="0.01" min="0"></span></label>' +
      '<label>Gramas usadas<span class="inp suf"><input type="number" class="f-g" inputmode="decimal" step="0.1" min="0"><span class="end">g</span></span></label>' +
      '<div class="f-info"></div>' +
      '<button type="button" class="btn tiny del f-del" aria-label="Remover esta cor">Remover cor</button>';
    row.querySelector(".f-nome").value = f.nome || "";
    row.querySelector(".f-kg").value = f.kg === undefined ? "" : f.kg;
    row.querySelector(".f-g").value = f.g === undefined ? "" : f.g;
    filasBox.appendChild(row);
  }
  function setRows(list) { filasBox.innerHTML = ""; list.forEach(addRow); }
  function lerFils() {
    var out = [];
    filasBox.querySelectorAll(".frow").forEach(function (r) {
      out.push({ nome: r.querySelector(".f-nome").value.trim() || "Filamento", kg: pos(r.querySelector(".f-kg").value), g: pos(r.querySelector(".f-g").value) });
    });
    return out;
  }
  // Peças salvas antes das cores guardavam kg e peso únicos
  function fils(d) {
    if (d.filamentos && d.filamentos.length) return d.filamentos;
    return [{ nome: "Filamento", kg: d.kg || 0, g: d.peso || 0 }];
  }

  function ler() {
    var d = { nome: el.nome.value.trim() || "Peça sem nome", modo: el.modo.value, arredonda: el.arredonda.checked, kitqtd: el.kitqtd.value, encqtd: el.encqtd.value, tiers: [], filamentos: lerFils() };
    NUM.forEach(function (k) { d[k] = num(k); });
    d.pecas = Math.max(1, Math.round(d.pecas));
    for (var i = 0; i < TIER_DEF.length; i++) d.tiers.push({ lo: i === 0 ? 0 : num("tlo" + i), com: num("tcom" + i), fixa: num("tfx" + i) });
    d.tiers.sort(function (a, b) { return a.lo - b.lo; });
    return d;
  }

  function carregar(d) {
    el.nome.value = d.nome;
    el.modo.value = d.modo || "auto";
    el.arredonda.checked = !!d.arredonda;
    if (d.kitqtd !== undefined) el.kitqtd.value = d.kitqtd;
    if (d.encqtd !== undefined) el.encqtd.value = d.encqtd;
    NUM.forEach(function (k) { if (d[k] !== undefined) el[k].value = d[k]; });
    setRows(fils(d));
    if (d.tiers) d.tiers.forEach(function (t, i) {
      if (i >= TIER_DEF.length) return;
      if (i > 0) $("tlo" + i).value = t.lo;
      $("tcom" + i).value = t.com;
      $("tfx" + i).value = t.fixa;
    });
    pintar();
  }

  /* ---------- cálculo ---------- */
  // Custos de n peças vendidas juntas. Embalagem e envio entram uma vez por venda.
  function custos(d, n) {
    n = n || 1;
    var fs = fils(d);
    var horasPeca = n * d.horas / Math.max(1, d.pecas);
    var gCores = 0, cCores = 0;
    fs.forEach(function (f) { gCores += f.g; cCores += f.g * f.kg / 1000; });
    var kgMedio = gCores > 0 ? cCores / gCores * 1000 : (fs[0] ? fs[0].kg : 0);
    var extraCusto = d.extra * kgMedio / 1000;
    var material = n * (cCores + extraCusto);
    var gramas = n * (gCores + d.extra);
    var energia = horasPeca * d.watts / 1000 * d.tarifa;
    var desgaste = horasPeca * d.desgaste;
    var f = Math.min(d.falha, 90) / 100;
    var prod0 = material + energia + desgaste;
    var prod = prod0 / (1 - f);
    var mao = n * d.minutos / 60 * d.valorhora;
    var outros = d.embalagem + d.frete + n * d.outros;
    return { horasPeca: horasPeca, gramas: gramas, material: material, energia: energia, desgaste: desgaste, falhas: prod - prod0, mao: mao, outros: outros, total: prod + mao + outros, cCores: cCores, gCores: gCores, extraCusto: extraCusto };
  }

  function arred(p, on) {
    if (!on || p <= 0) return p;
    var x = Math.floor(p) + 0.9;
    if (x < p - 1e-9) x += 1;
    return x;
  }

  function tiersDe(d) { return d.modo === "auto" ? d.tiers : [{ lo: 0, com: d.comissao, fixa: d.taxafixa }]; }

  // Preço que entrega a margem m (em %), respeitando a faixa de taxa em que o preço cai.
  function resolver(d, m, alvoH, n) {
    n = n || 1;
    var b = custos(d, n);
    var tiers = tiersDe(d);
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i];
      var hi = i + 1 < tiers.length ? tiers[i + 1].lo : Infinity;
      var pct = (d.imposto + d.extras + t.com) / 100;
      var div = 1 - pct - m / 100;
      if (div <= 0.0001) continue;
      var p1 = (b.total + t.fixa) / div;
      var p2 = alvoH > 0 ? (b.total + t.fixa + alvoH * b.horasPeca) / (1 - pct) : 0;
      var p = arred(Math.max(p1, p2, t.lo), d.arredonda);
      if (p >= hi) continue;
      var com = p * t.com / 100, imp = p * d.imposto / 100, ext = p * d.extras / 100;
      var lucro = p - b.total - t.fixa - com - imp - ext;
      return {
        erro: false, b: b, t: t, multi: tiers.length > 1, preco: p, com: com, imp: imp, ext: ext, fixa: t.fixa,
        lucro: lucro, mreal: p > 0 ? lucro / p : 0, porHora: b.horasPeca > 0 ? lucro / b.horasPeca : 0,
        porHoraDefine: p2 > p1 + 1e-9
      };
    }
    return { erro: true, b: b };
  }

  // Lucro de um preço já escolhido
  function avaliar(d, preco, n) {
    var b = custos(d, n || 1), tiers = tiersDe(d), t = tiers[0];
    for (var i = 0; i < tiers.length; i++) if (tiers[i].lo <= preco) t = tiers[i];
    var lucro = preco - b.total - t.fixa - preco * (t.com + d.imposto + d.extras) / 100;
    return { t: t, lucro: lucro, mreal: preco > 0 ? lucro / preco : 0, porHora: b.horasPeca > 0 ? lucro / b.horasPeca : 0 };
  }

  // Encomenda sob medida: venda direta, sem comissão de marketplace, com modelagem fixa e pedido mínimo.
  function encomenda(d, n) {
    var b = custos(d, n);
    var modelagem = d.enchoras * d.encvh;
    var pct = (d.imposto + d.encpag) / 100;
    var div = 1 - pct - d.margem / 100;
    if (div <= 0.0001) return { erro: true };
    var up = 1 + d.encurg / 100;
    var p1 = (b.total + modelagem) / div * up;
    var p2 = d.horaalvo > 0 ? (b.total + modelagem + d.horaalvo * b.horasPeca) / (1 - pct) * up : 0;
    var calc = arred(Math.max(p1, p2), d.arredonda);
    var preco = Math.max(calc, d.encmin);
    var lucro = preco - b.total - modelagem - preco * pct;
    return {
      erro: false, b: b, modelagem: modelagem, calc: calc, preco: preco, minAp: d.encmin > calc, lucro: lucro,
      mreal: preco > 0 ? lucro / preco : 0, unit: preco / n, sinal: preco * Math.min(d.encsinal, 100) / 100
    };
  }

  /* ---------- peças de interface ---------- */
  // Cartão de resultado: título, destaque, grade de detalhes e ações.
  function rc(o) {
    var dl = (o.dl || []).map(function (x) {
      return '<div><dt>' + x[0] + '</dt><dd class="' + (x[2] || "") + '">' + x[1] + '</dd></div>';
    }).join("");
    return '<article class="rc' + (o.hl ? " hl" : "") + '"><div class="rc-h"><b>' + o.titulo + '</b>' + (o.tag ? '<span class="tag">' + o.tag + '</span>' : "") + '</div>' +
      '<div class="rc-big">' + o.big + (o.small ? '<small>' + o.small + '</small>' : "") + '</div>' +
      (dl ? '<dl class="rc-d">' + dl + '</dl>' : "") + (o.acts ? '<div class="rc-act">' + o.acts + '</div>' : "") + '</article>';
  }
  function vazio(texto) {
    return '<div class="empty"><svg class="ic"><use href="#i-bookmark"/></svg>' + texto + '</div>';
  }

  /* ---------- telas ---------- */
  function pintar() {
    var d = ler();
    var manual = d.modo === "manual";
    $("boxCom").hidden = !manual;
    $("boxFix").hidden = !manual;
    $("boxTiers").hidden = manual;
    try { localStorage.setItem("calc3d-form", JSON.stringify(d)); } catch (e) {}

    var rows = filasBox.querySelectorAll(".frow");
    rows.forEach(function (r, i) {
      var f = d.filamentos[i];
      r.querySelector(".f-info").innerHTML = "Cada grama custa <b>" + brl4.format(f.kg / 1000) + "</b>. Esta cor na peça: <b>" + brl.format(f.g * f.kg / 1000) + "</b>.";
      r.querySelector(".f-del").hidden = rows.length <= 1;
    });
    $("addcor").disabled = rows.length >= MAX_CORES;

    var b1 = custos(d, 1);
    var cores = d.filamentos.map(function (f) { return { nome: f.nome, g: f.g, c: f.g * f.kg / 1000 }; });
    if (d.extra > 0) cores.push({ nome: "Suporte, purga e brim", g: d.extra, c: b1.extraCusto });
    var totCor = cores.reduce(function (s, x) { return s + x.c; }, 0), totG = cores.reduce(function (s, x) { return s + x.g; }, 0);
    $("cores").innerHTML = cores.map(function (x) {
      return '<li><span>' + esc(x.nome) + '</span><span class="g">' + pctN.format(x.g) + ' g</span><span class="c">' + brl.format(x.c) + '</span></li>';
    }).join("") + '<li class="total"><span>Total do filamento</span><span class="g">' + pctN.format(totG) + ' g</span><span class="c">' + brl.format(totCor) + '</span></li>';

    set("precoNome", d.nome);
    set("homeNome", d.nome);

    var r = resolver(d, d.margem, d.horaalvo);
    var alerta = $("alerta"), bar = $("bar"), legend = $("legend");
    if (r.erro) {
      ["preco", "miniPreco", "homePreco", "homeLucro", "homeMargem"].forEach(function (k) { set(k, "–"); });
      set("why", ""); set("tilePreco", "Preço de venda sugerido");
      ["lucro", "mreal", "porhora", "equil"].forEach(function (k) { set(k, "–"); });
      ["linhaTaxa", "linhaTabela", "linhaCusto"].forEach(function (k) { set(k, ""); });
      alerta.hidden = false;
      alerta.textContent = "Impostos, taxas da Shopee e margem somam 100% ou mais do preço. Nesse caso nenhum preço fecha a conta. Reduza a margem ou os percentuais.";
      bar.innerHTML = ""; legend.innerHTML = "";
      opcoes(d); kits(d); enc(d);
      return;
    }
    alerta.hidden = true;
    var preco = brl.format(r.preco);
    set("preco", preco); set("miniPreco", preco); set("homePreco", preco);
    set("tilePreco", preco + " sugerido");
    set("homeLucro", brl.format(r.lucro)); set("homeMargem", pct1.format(r.mreal * 100) + "%");
    set("why", r.porHoraDefine ? "Preço definido pela meta de lucro por hora de máquina." : "Preço definido pela margem desejada.");
    var l = $("lucro"); l.textContent = brl.format(r.lucro); l.className = cls(r.lucro);
    var m = $("mreal"); m.textContent = pct1.format(r.mreal * 100) + "%"; m.className = cls(r.mreal);
    var h = $("porhora"); h.textContent = brl.format(r.porHora) + "/h"; h.className = cls(r.porHora);
    var eq = resolver(d, 0, 0);
    set("equil", eq.erro ? "–" : brl.format(eq.preco));

    var b = r.b;
    var itens = [
      { n: "Filamento", v: b.material, c: "var(--s1)" },
      { n: "Energia e desgaste da máquina", v: b.energia + b.desgaste, c: "var(--s2)" },
      { n: "Reserva para falhas", v: b.falhas, c: "var(--s3)" },
      { n: "Mão de obra", v: b.mao, c: "var(--s4)" },
      { n: "Embalagem, outros materiais e envio", v: b.outros, c: "var(--s5)" },
      { n: "Taxa fixa da Shopee", v: r.fixa, c: "var(--s6)" },
      { n: "Comissão, impostos e extras", v: r.com + r.imp + r.ext, c: "var(--s7)" },
      { n: "Lucro", v: Math.max(r.lucro, 0), c: "var(--s8)" }
    ];
    bar.innerHTML = itens.filter(function (i) { return i.v > 0; }).map(function (i) {
      return '<i style="flex:' + i.v.toFixed(4) + ' 1 0;background:' + i.c + '" title="' + i.n + '"></i>';
    }).join("");
    legend.innerHTML = itens.map(function (i) {
      var p = r.preco > 0 ? (i.v / r.preco) * 100 : 0;
      return '<li><span class="dot" style="background:' + i.c + '"></span><span>' + i.n + '</span><span class="v">' + brl.format(i.v) + '</span><span class="p">' + pct1.format(p) + '%</span></li>';
    }).join("") + '<li class="total"><span></span><span>Preço de venda</span><span class="v">' + brl.format(r.preco) + '</span><span class="p">100,0%</span></li>';

    $("linhaTaxa").innerHTML = "Taxa da Shopee aplicada: <b>" + pctN.format(r.t.com) + "% + " + brl.format(r.t.fixa) + "</b> por venda" + (r.multi ? " (faixa a partir de " + brl.format(r.t.lo) + ")" : "") + ".";
    if (d.desconto > 0) {
      var pt = arred(r.preco / (1 - Math.min(d.desconto, 90) / 100), d.arredonda);
      $("linhaTabela").innerHTML = "Para dar " + pctN.format(d.desconto) + "% de desconto e manter o preço sugerido, anuncie por <b>" + brl.format(pt) + "</b>.";
    } else set("linhaTabela", "");
    $("linhaCusto").innerHTML = "Custo para produzir e entregar a peça: <b>" + brl.format(b.total) + "</b> (" + pctN.format(b.gramas) + " g de filamento, " + pctN.format(b.horasPeca) + " h de impressora).";
    opcoes(d); kits(d); enc(d);
  }

  function opcoes(d) {
    var base = [0, 10, 15, 20, 25, 30, 40, 50];
    if (base.indexOf(d.margem) < 0) base.push(d.margem);
    base.sort(function (a, b) { return a - b; });
    var rows = base.map(function (m) {
      var r = resolver(d, m, 0);
      var tag = m === 0 ? "sem lucro" : (m === d.margem ? "sua meta" : "");
      return '<tr class="' + (m === d.margem ? "meta" : "") + '"><td>' + pctN.format(m) + '%' + (tag ? '<span class="tag">' + tag + '</span>' : "") + '</td><td>' + (r.erro ? "–" : brl.format(r.preco)) + '</td><td>' + (r.erro ? "–" : brl.format(r.lucro)) + '</td><td>' + (r.erro ? "–" : brl.format(r.porHora) + "/h") + '</td></tr>';
    }).join("");
    $("opcoes").innerHTML = '<table><thead><tr><th>Margem</th><th>Preço</th><th>Lucro</th><th>Por hora</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function qtds(s) {
    var out = [];
    String(s || "").split(/[^0-9]+/).forEach(function (x) { var n = parseInt(x, 10); if (n >= 2 && n <= 999 && out.indexOf(n) < 0) out.push(n); });
    out.sort(function (a, b) { return a - b; });
    return out.slice(0, 8);
  }

  function kits(d) {
    var box = $("kits");
    var p1 = resolver(d, d.margem, d.horaalvo, 1);
    var qs = qtds(d.kitqtd);
    if (p1.erro) { box.innerHTML = vazio("Corrija os percentuais para ver os kits."); return; }
    if (!qs.length) { box.innerHTML = vazio("Digite quantidades de 2 ou mais, separadas por vírgula."); return; }
    var desc = Math.min(d.kitdesc, 90);
    var html = rc({
      titulo: "1 unidade", tag: "avulso", big: brl.format(p1.preco),
      dl: [["Lucro", brl.format(p1.lucro), cls(p1.lucro)], ["Margem", pct1.format(p1.mreal * 100) + "%"]]
    });
    qs.forEach(function (n) {
      var a = resolver(d, d.margem, d.horaalvo, n);
      if (a.erro) { html += rc({ titulo: "Kit com " + n, big: "–" }); return; }
      var avulso = n * p1.preco;
      var maxDesc = Math.max(0, (1 - a.preco / avulso) * 100);
      var pd = arred(avulso * (1 - desc / 100), d.arredonda);
      var av = avaliar(d, pd, n);
      html += rc({
        titulo: "Kit com " + n, tag: maxDesc < 0.05 ? "sem folga" : "até " + pct1.format(maxDesc) + "% off", big: brl.format(a.preco), small: brl.format(a.preco / n) + " por unidade",
        dl: [
          ["Desconto máximo mantendo a margem", pct1.format(maxDesc) + "%"],
          ["Preço com " + pctN.format(desc) + "% de desconto", brl.format(pd)],
          ["Lucro com desconto", brl.format(av.lucro), cls(av.lucro)],
          ["Margem com desconto", pct1.format(av.mreal * 100) + "%", av.mreal * 100 >= d.margem - 0.05 ? "" : "neg"]
        ]
      });
    });
    box.innerHTML = html;
  }

  function qtdsEnc(s, n) {
    var out = [n];
    String(s || "").split(/[^0-9]+/).forEach(function (x) { var v = parseInt(x, 10); if (v >= 1 && v <= 9999 && out.indexOf(v) < 0) out.push(v); });
    out.sort(function (a, b) { return a - b; });
    if (out.length > 8) { var keep = out.slice(0, 8); if (keep.indexOf(n) < 0) { keep[7] = n; keep.sort(function (a, b) { return a - b; }); } out = keep; }
    return out;
  }

  function enc(d) {
    var box = $("encres");
    var n = Math.max(1, Math.round(d.encn));
    var r = encomenda(d, n);
    if (r.erro) { box.innerHTML = vazio("Impostos, taxa de pagamento e margem somam 100% ou mais. Reduza os percentuais para ver o orçamento."); return; }
    var qmin = 0;
    if (d.encmin > 0) {
      for (var q = 1; q <= 500; q++) { var t = encomenda(d, q); if (!t.erro && t.calc >= d.encmin) { qmin = q; break; } }
    }
    var avisos = [];
    if (r.minAp) avisos.push("O pedido mínimo de <b>" + brl.format(d.encmin) + "</b> entrou no lugar do preço calculado (" + brl.format(r.calc) + ").");
    else if (d.encmin > 0) avisos.push("O preço calculado já passa do pedido mínimo de " + brl.format(d.encmin) + ".");
    if (d.encmin > 0 && qmin > 1) avisos.push("A partir de <b>" + qmin + " unidades</b> o preço calculado passa do mínimo.");
    else if (d.encmin > 0 && qmin === 0) avisos.push("Até 500 unidades o preço calculado não passa do mínimo.");
    avisos.push("Custo para produzir e entregar: <b>" + brl.format(r.b.total + r.modelagem) + "</b>, com <b>" + brl.format(r.modelagem) + "</b> de modelagem e preparo (<b>" + brl.format(r.modelagem / n) + "</b> por peça).");

    var html = rc({
      hl: true, titulo: "Pedido de " + n + (n === 1 ? " unidade" : " unidades"), tag: r.minAp ? "pedido mínimo" : "", big: brl.format(r.preco), small: brl.format(r.unit) + " por unidade",
      dl: [
        ["Lucro do pedido", brl.format(r.lucro) + " (" + pct1.format(r.mreal * 100) + "%)", cls(r.lucro)],
        ["Sinal de " + pctN.format(Math.min(d.encsinal, 100)) + "%", brl.format(r.sinal)],
        ["Saldo na entrega", brl.format(r.preco - r.sinal)]
      ]
    });
    html += '<div class="card lines" style="margin-top:12px">' + avisos.map(function (x) { return "<div>" + x + "</div>"; }).join("") + '</div>';
    html += '<h2 class="sec" style="margin-top:22px">Comparar quantidades</h2><div class="list">';
    qtdsEnc(d.encqtd, n).forEach(function (q) {
      var a = encomenda(d, q);
      if (a.erro) return;
      html += rc({
        titulo: q + (q === 1 ? " unidade" : " unidades"), tag: a.minAp ? "pedido mínimo" : "", big: brl.format(a.preco), small: brl.format(a.unit) + " por unidade",
        dl: [["Lucro", brl.format(a.lucro), cls(a.lucro)], ["Margem", pct1.format(a.mreal * 100) + "%"], ["Sinal", brl.format(a.sinal)]],
        hl: q === n
      });
    });
    box.innerHTML = html + '</div>';
  }

  function lista() {
    var box = $("lista");
    set("tileSalvas", produtos.length ? produtos.length + (produtos.length === 1 ? " peça no catálogo" : " peças no catálogo") : "Seu catálogo de peças");
    if (!produtos.length) {
      box.innerHTML = vazio("Nenhuma peça salva ainda. Na tela Preço, toque em “Salvar na lista” para montar o seu catálogo.");
      return;
    }
    box.innerHTML = produtos.map(function (d, i) {
      var r = resolver(d, d.margem, d.horaalvo);
      var b = custos(d);
      return rc({
        hl: i === atual, titulo: esc(d.nome), tag: pctN.format(b.gramas) + " g", big: r.erro ? "–" : brl.format(r.preco), small: "custo " + brl.format(b.total),
        dl: [["Lucro", r.erro ? "–" : brl.format(r.lucro), r.erro ? "" : cls(r.lucro)], ["Margem", r.erro ? "–" : pct1.format(r.mreal * 100) + "%"], ["Lucro por hora", r.erro ? "–" : brl.format(r.porHora) + "/h"]],
        acts: '<button class="btn tiny" data-a="abrir" data-i="' + i + '" type="button">Abrir</button><button class="btn tiny del" data-a="del" data-i="' + i + '" type="button">Excluir</button>'
      });
    }).join("");
  }

  /* ---------- eventos ---------- */
  document.addEventListener("input", pintar);
  document.addEventListener("change", pintar);

  $("addcor").addEventListener("click", function () {
    var rows = filasBox.querySelectorAll(".frow");
    if (rows.length >= MAX_CORES) return;
    var ult = rows[rows.length - 1];
    addRow({ nome: "Cor " + (rows.length + 1), kg: ult ? pos(ult.querySelector(".f-kg").value) : "", g: "" });
    pintar();
    filasBox.lastChild.querySelector(".f-nome").focus();
  });

  filasBox.addEventListener("click", function (e) {
    var b = e.target.closest(".f-del"); if (!b) return;
    var rows = filasBox.querySelectorAll(".frow");
    if (rows.length <= 1) return;
    b.closest(".frow").remove();
    pintar();
  });

  $("salvar").addEventListener("click", function () {
    var d = ler();
    if (resolver(d, d.margem, d.horaalvo).erro) { aviso("Corrija os percentuais antes de salvar."); return; }
    if (atual >= 0 && produtos[atual] && produtos[atual].nome === d.nome) { produtos[atual] = d; aviso("Peça atualizada."); }
    else { produtos.push(d); atual = produtos.length - 1; aviso("Peça salva na lista."); }
    persistirLista(); lista();
  });

  // Nova peça: limpa só o que muda de peça para peça e mantém preços de filamento, energia, taxas e meta.
  $("novo").addEventListener("click", function () {
    atual = -1;
    el.nome.value = "";
    filasBox.querySelectorAll(".f-g").forEach(function (i) { i.value = ""; });
    el.extra.value = ""; el.horas.value = ""; el.pecas.value = 1;
    el.outros.value = 0;
    pintar(); lista(); go("peca");
    el.nome.focus();
  });

  $("lista").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var i = parseInt(b.getAttribute("data-i"), 10);
    if (b.getAttribute("data-a") === "abrir") { atual = i; carregar(produtos[i]); lista(); go("peca"); }
    if (b.getAttribute("data-a") === "del") {
      produtos.splice(i, 1);
      if (atual === i) atual = -1; else if (atual > i) atual--;
      persistirLista(); lista(); aviso("Peça excluída.");
    }
  });

  $("copiar").addEventListener("click", function () {
    if (!produtos.length) { aviso("Salve ao menos uma peça para copiar."); return; }
    function f(n) { return n.toFixed(2).replace(".", ","); }
    var txt = ["Peça\tFilamento (g)\tCusto\tPreço\tLucro\tLucro por hora\tMargem"].concat(produtos.map(function (d) {
      var r = resolver(d, d.margem, d.horaalvo), b = custos(d);
      return [d.nome, f(b.gramas), f(b.total), r.erro ? "" : f(r.preco), r.erro ? "" : f(r.lucro), r.erro ? "" : f(r.porHora), r.erro ? "" : (r.mreal * 100).toFixed(1).replace(".", ",") + "%"].join("\t");
    })).join("\n");
    function ok() { aviso("Tabela copiada. Cole em uma planilha."); }
    function falha() {
      var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { aviso("Não foi possível copiar."); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, falha); else falha();
  });

  // Restaurar padrões em dois toques, sem janela de confirmação.
  var resetTimer = null;
  $("reset").addEventListener("click", function () {
    var b = $("reset");
    if (!b.getAttribute("data-ok")) {
      b.setAttribute("data-ok", "1"); b.textContent = "Toque de novo para confirmar";
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () { b.removeAttribute("data-ok"); b.textContent = "Restaurar valores padrão"; }, 4000);
      return;
    }
    b.removeAttribute("data-ok"); b.textContent = "Restaurar valores padrão";
    NUM.forEach(function (k) { el[k].value = el[k].defaultValue; });
    el.modo.value = "auto"; el.arredonda.checked = true;
    el.nome.value = el.nome.defaultValue; el.kitqtd.value = el.kitqtd.defaultValue; el.encqtd.value = el.encqtd.defaultValue;
    TIER_DEF.forEach(function (t, i) { if (i > 0) $("tlo" + i).value = t[0]; $("tcom" + i).value = t[1]; $("tfx" + i).value = t[2]; });
    setRows(FIL_DEF);
    atual = -1;
    pintar(); lista(); aviso("Valores padrão restaurados.");
  });

  /* ---------- início ---------- */
  setRows(FIL_DEF);
  try { var salvo = JSON.parse(localStorage.getItem("calc3d-form") || "null"); if (salvo && typeof salvo === "object") carregar(salvo); } catch (e) {}
  pintar(); lista();
  try { history.replaceState({ n: 0 }, "", location.hash || "#inicio"); } catch (e) {}
  rota();

  // No site, o navegador pode instalar o app e guardar os arquivos para usar offline.
  // No app Android (endereço localhost) os arquivos já vão dentro do APK.
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && location.hostname !== "localhost") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
