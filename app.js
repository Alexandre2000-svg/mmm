/* Motor de Sistemas Prontos (v1). JavaScript puro, sem dependências e sem servidor.
 * Lê window.ZB_CONFIG (config.js) e monta o app: painel, cadastros com busca e filtro, agenda, kanban,
 * relatórios com gráfico, backup (JSON e CSV), impressão, tema claro/escuro, marca e PWA.
 * Os dados ficam no localStorage deste navegador. Todo texto do usuário entra por textContent. */
(function () {
  "use strict";
  var C = window.ZB_CONFIG;
  if (!C || !C.id || !Array.isArray(C.entidades)) {
    document.body.textContent = "config.js ausente ou inválido.";
    return;
  }
  var VERSAO = "1.0.0";
  var CHAVE = "zb-sistema:" + C.id;
  var ENT = {};
  C.entidades.forEach(function (e) {
    e.campos.forEach(function (c) { c.ent = e.id; });
    e.mapa = {};
    e.campos.forEach(function (c) { e.mapa[c.id] = c; });
    if (!e.titulo) e.titulo = (e.campos.find(function (c) { return c.tipo === "texto"; }) || e.campos[0]).id;
    if (!e.colunas) e.colunas = e.campos.filter(function (c) { return c.tipo !== "longo" && c.tipo !== "itens"; }).slice(0, 5).map(function (c) { return c.id; });
    if (!e.filtros) e.filtros = e.campos.filter(function (c) { return c.tipo === "sel"; }).slice(0, 2).map(function (c) { return c.id; });
    if (e.periodo === undefined) {
      var d = e.campos.find(function (c) { return c.tipo === "data"; });
      e.periodo = d ? d.id : null;
    }
    ENT[e.id] = e;
  });

  /* ---------- utilidades ---------- */
  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (k === "value" || k === "checked" || k === "disabled" || k === "selected" || k === "multiple") el[k] = v;
        else el.setAttribute(k, v === true ? "" : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) anexar(el, arguments[i]);
    return el;
  }
  function anexar(el, k) {
    if (k === null || k === undefined || k === false) return;
    if (Array.isArray(k)) { k.forEach(function (x) { anexar(el, x); }); return; }
    if (typeof k === "string" || typeof k === "number") el.appendChild(document.createTextNode(String(k)));
    else el.appendChild(k);
  }
  var NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === "text") el.textContent = attrs[k]; else el.setAttribute(k, String(attrs[k])); });
    for (var i = 2; i < arguments.length; i++) anexar(el, arguments[i]);
    return el;
  }
  var ICONES = {
    painel: "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z",
    lista: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    agenda: "M4 5h16v16H4zM4 10h16M9 3v4M15 3v4",
    kanban: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z",
    relatorio: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    config: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .2-1.3-1.5.4-2-3-1-1 1.8h-2L9 3.5l-3 1 .4 2L5 8 3 7.8 2 11l2 1-.1 2-1.6 1.3 1.6 2.7 2-.6 1.6 1.2.3 2h3l.5-2 1.9-.6 1.6 1.3 2.4-2-.9-1.8.7-1.8 2-.5v-3z",
    mais: "M12 5v14M5 12h14",
    busca: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM21 21l-5-5",
    lixo: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    lapis: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    imprimir: "M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z",
    lua: "M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z",
    sol: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v3M12 20v3M4.2 4.2l2 2M17.8 17.8l2 2M1 12h3M20 12h3M4.2 19.8l2-2M17.8 6.2l2-2",
    menu: "M3 6h18M3 12h18M3 18h18",
    baixar: "M12 3v12M7 10l5 5 5-5M4 21h16",
    subir: "M12 21V9M7 14l5-5 5 5M4 3h16",
    esq: "M15 18l-6-6 6-6",
    dir: "M9 6l6 6-6 6",
    fechar: "M6 6l12 12M18 6L6 18",
  };
  function icone(nome, tam) {
    tam = tam || 20;
    return s("svg", { width: tam, height: tam, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, s("path", { d: ICONES[nome] || ICONES.lista }));
  }
  function novoRot(e) { return (e.fem ? "Nova " : "Novo ") + e.nome.toLowerCase(); }
  function semAcento(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  var fMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  var fNum = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  function moeda(n) { return fMoeda.format(Number(n) || 0); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoje() { return iso(new Date()); }
  function somaDias(isoData, n) { var p = isoData.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return iso(d); }
  function dataBR(v) { if (!v || !/^\d{4}-\d{2}-\d{2}/.test(v)) return v || ""; var p = v.slice(0, 10).split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function mesRotulo(chave) { var p = chave.split("-"); return MESES[+p[1] - 1] + "/" + p[0].slice(2); }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function numBR(texto) {
    if (typeof texto === "number") return texto;
    var t = String(texto || "").replace(/[R$\s]/g, "");
    if (!t) return null;
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    var n = Number(t);
    return isFinite(n) ? n : NaN;
  }
  var toastTimer;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = h("div", { id: "toast", class: "toast", role: "status", "aria-live": "polite" }); document.body.appendChild(t); }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function baixar(nome, conteudo, tipo) {
    var blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo || "application/octet-stream" });
    var url = URL.createObjectURL(blob);
    var a = h("a", { href: url, download: nome });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }
  function lerArquivo(arq, comoUrl) {
    return new Promise(function (ok, erro) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { erro(r.error); };
      if (comoUrl) r.readAsDataURL(arq); else r.readAsText(arq, "utf-8");
    });
  }
  function slug(t) { return semAcento(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "sistema"; }

  /* ---------- estado e gravação ---------- */
  var LOGO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  function estadoVazio() { return { v: 1, dados: {}, seq: {}, marca: {}, prefs: {} }; }
  function limparMarca(m) {
    var out = {};
    if (!m || typeof m !== "object") return out;
    ["nome", "sub", "telefone", "email", "endereco", "documento", "rodape"].forEach(function (k) {
      if (typeof m[k] === "string") out[k] = m[k].trim().slice(0, k === "rodape" || k === "endereco" ? 300 : 80);
    });
    if (typeof m.cor === "string" && /^#[0-9a-f]{6}$/i.test(m.cor)) out.cor = m.cor;
    if (typeof m.logo === "string" && m.logo.length < 600000 && LOGO_RE.test(m.logo)) out.logo = m.logo;
    return out;
  }
  function limparValor(c, v) {
    if (v === null || v === undefined || v === "") return c.tipo === "simnao" ? false : "";
    switch (c.tipo) {
      case "numero":
      case "moeda": { var n = typeof v === "number" ? v : numBR(v); return isFinite(n) && n !== null ? Math.round(n * 100) / 100 : ""; }
      case "simnao": return v === true || v === "true" || v === "Sim" || v === "sim" || v === 1;
      case "itens":
        if (!Array.isArray(v)) return [];
        return v.slice(0, 200).map(function (it) {
          var q = Number(it && it.q), val = Number(it && it.v);
          return { d: String((it && it.d) || "").slice(0, 200), q: isFinite(q) ? q : 0, v: isFinite(val) ? Math.round(val * 100) / 100 : 0 };
        }).filter(function (it) { return it.d || it.v; });
      case "data": return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : "";
      case "hora": return /^\d{2}:\d{2}$/.test(String(v)) ? String(v) : "";
      case "sel": return c.opcoes.indexOf(String(v)) >= 0 ? String(v) : "";
      case "longo": return String(v).slice(0, 4000);
      default: return String(v).slice(0, 300);
    }
  }
  function limparRegistro(e, r) {
    if (!r || typeof r !== "object") return null;
    var out = { _id: typeof r._id === "string" && /^[a-z0-9]{4,40}$/i.test(r._id) ? r._id : novoId() };
    out._n = Number.isInteger(r._n) && r._n > 0 ? r._n : 0;
    out._criado = typeof r._criado === "string" ? r._criado.slice(0, 30) : new Date().toISOString();
    out._alterado = typeof r._alterado === "string" ? r._alterado.slice(0, 30) : out._criado;
    e.campos.forEach(function (c) {
      if (c.tipo === "calc") return;
      out[c.id] = limparValor(c, r[c.id]);
    });
    return out;
  }
  function normalizarEstado(s) {
    var out = estadoVazio();
    out.marca = limparMarca(s.marca);
    if (s.prefs && typeof s.prefs === "object") {
      if (s.prefs.tema === "claro" || s.prefs.tema === "escuro") out.prefs.tema = s.prefs.tema;
      if (typeof s.prefs.ultimoBackup === "string") out.prefs.ultimoBackup = s.prefs.ultimoBackup.slice(0, 30);
    }
    C.entidades.forEach(function (e) {
      var lista = s.dados && Array.isArray(s.dados[e.id]) ? s.dados[e.id] : [];
      var vistos = {};
      out.dados[e.id] = lista.slice(0, 20000).map(function (r) { return limparRegistro(e, r); }).filter(function (r) {
        if (!r || vistos[r._id]) return false;
        vistos[r._id] = 1;
        return true;
      });
      var max = 0;
      out.dados[e.id].forEach(function (r) { if (r._n > max) max = r._n; });
      out.dados[e.id].forEach(function (r) { if (!r._n) r._n = ++max; });
      out.seq[e.id] = Math.max(max, (s.seq && Number.isInteger(s.seq[e.id]) ? s.seq[e.id] : 0));
    });
    return out;
  }
  function carregar() {
    try {
      var bruto = localStorage.getItem(CHAVE);
      if (bruto) return normalizarEstado(JSON.parse(bruto));
    } catch (e) { /* estado corrompido: começa vazio */ }
    return normalizarEstado(estadoVazio());
  }
  var estado = carregar();
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); return true; }
    catch (e) { toast("Não foi possível salvar: o armazenamento do navegador está cheio. Faça backup e apague registros antigos."); return false; }
  }
  function regs(entId) { return estado.dados[entId] || (estado.dados[entId] = []); }
  function totalRegistros() { return C.entidades.reduce(function (a, e) { return a + regs(e.id).length; }, 0); }
  function marca() {
    var m = {}, base = C.marca || {}, st = estado.marca;
    ["nome", "sub", "cor", "logo", "telefone", "email", "endereco", "documento", "rodape"].forEach(function (k) { m[k] = st[k] || base[k] || ""; });
    if (!m.nome) m.nome = C.nome;
    if (!m.sub) m.sub = C.titulo || "";
    if (!m.cor) m.cor = C.cor || "#2563eb";
    return m;
  }

  /* ---------- valores ---------- */
  function totalItens(v) { return Array.isArray(v) ? v.reduce(function (a, it) { return a + (Number(it.q) || 0) * (Number(it.v) || 0); }, 0) : 0; }
  function valorNum(c, r) {
    if (!c) return 0;
    if (c.tipo === "itens") return totalItens(r[c.id]);
    if (c.tipo === "calc" && c.calc[0] === "saldoMov") {
      // [saldoMov, campoInicial, entidadeMov, campoRef, campoQtd, campoTipo, entrada, saida]
      var k = c.calc, eM = ENT[k[2]], base = k[1] ? valorNum(ENT[c.ent].mapa[k[1]], r) : 0;
      return regs(k[2]).reduce(function (a, mv) {
        if (mv[k[3]] !== r._id) return a;
        var q = valorNum(eM.mapa[k[4]], mv);
        return mv[k[5]] === k[6] ? a + q : mv[k[5]] === k[7] ? a - q : a;
      }, base);
    }
    if (c.tipo === "calc" && c.calc[0] === "horas") {
      // [horas, entrada1, saida1, entrada2?, saida2?]: horas trabalhadas entre pares de horário
      var min = function (hh) { return /^\d{2}:\d{2}$/.test(hh || "") ? +hh.slice(0, 2) * 60 + +hh.slice(3) : null; };
      var tot = 0;
      for (var p = 1; p + 1 < c.calc.length; p += 2) {
        var a1 = min(r[c.calc[p]]), b1 = min(r[c.calc[p + 1]]);
        if (a1 !== null && b1 !== null) tot += b1 >= a1 ? b1 - a1 : b1 + 1440 - a1;
      }
      return Math.round(tot / 60 * 100) / 100;
    }
    if (c.tipo === "calc" && c.calc[0] === "somaRel") {
      // [somaRel, entidade, campoRef, campoValor, campoFiltro?, valorFiltro?]: soma dos registros ligados a este
      var q = c.calc, eR = ENT[q[1]];
      return regs(q[1]).reduce(function (a, x) {
        if (x[q[2]] !== r._id || (q[4] && x[q[4]] !== q[5])) return a;
        return a + (q[3] ? valorNum(eR.mapa[q[3]], x) : 1);
      }, 0);
    }
    if (c.tipo === "calc") {
      var op = c.calc[0], args = c.calc.slice(1).map(function (id) { return valorNum(ENT[c.ent].mapa[id], r); });
      if (op === "mult") return args.reduce(function (a, b) { return a * b; }, 1);
      if (op === "sub") return args[0] - args.slice(1).reduce(function (a, b) { return a + b; }, 0);
      if (op === "div") return args[1] ? args[0] / args[1] : 0;
      if (op === "pct") return args[0] * args[1] / 100;
      return args.reduce(function (a, b) { return a + b; }, 0);
    }
    var n = Number(r[c.id]);
    return isFinite(n) ? n : 0;
  }
  function rotuloRef(entId, id) {
    var e = ENT[entId];
    if (!e || !id) return "";
    var r = regs(entId).find(function (x) { return x._id === id; });
    return r ? String(r[e.titulo] || "") : "(removido)";
  }
  function texto(c, r) {
    var v = r[c.id];
    switch (c.tipo) {
      case "moeda": return v === "" || v === undefined ? "" : moeda(v);
      case "numero": return v === "" || v === undefined ? "" : fNum.format(v) + (c.sufixo ? " " + c.sufixo : "");
      case "data": return dataBR(v);
      case "simnao": return v ? "Sim" : "Não";
      case "ref": return rotuloRef(c.ref, v);
      case "itens": return Array.isArray(v) && v.length ? v.map(function (i) { return (i.q && i.q !== 1 ? fNum.format(i.q) + "× " : "") + i.d; }).join(", ") + " · " + moeda(totalItens(v)) : "";
      case "calc": return c.formato === "moeda" ? moeda(valorNum(c, r)) : fNum.format(valorNum(c, r)) + (c.sufixo ? " " + c.sufixo : "");
      default: return v === undefined || v === null ? "" : String(v);
    }
  }
  function celula(c, r) {
    if (c.tipo === "sel" && r[c.id]) return h("span", { class: "selo s" + (c.opcoes.indexOf(r[c.id]) % 6) }, r[c.id]);
    return texto(c, r);
  }
  function tituloReg(e, r) { if (e.titulo === "_n") return e.nome + " nº " + numero(r); var c = e.mapa[e.titulo]; return (c ? texto(c, r) : "") || e.nome + " " + r._n; }
  function numero(r) { var n = String(r._n || 0); while (n.length < 4) n = "0" + n; return n; }

  /* ---------- filtros e cálculos ---------- */
  function noPeriodo(v, p) {
    if (!v) return false;
    var hj = hoje();
    var mes = hj.slice(0, 7);
    switch (p) {
      case "hoje": return v === hj;
      case "semana": return v >= hj && v <= somaDias(hj, 6);
      case "mes": return v.slice(0, 7) === mes;
      case "mesPassado": { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return v.slice(0, 7) === iso(d).slice(0, 7); }
      case "ano": return v.slice(0, 4) === hj.slice(0, 4);
      case "futuro": return v >= hj;
      case "passado": return v < hj;
      case "ate_hoje": return v <= hj;
      case "3meses": return v >= somaDias(hj, -92) && v <= hj;
      case "aniversarioMes": return v.slice(5, 7) === hj.slice(5, 7);
      default: return true;
    }
  }
  function confere(e, r, cond) {
    var c = e.mapa[cond[0]], op = cond[1], val = cond[2];
    var v = c && (c.tipo === "itens" || c.tipo === "calc") ? valorNum(c, r) : r[cond[0]];
    switch (op) {
      case "=": return v === val;
      case "!=": return v !== val;
      case "em": return val.indexOf(v) >= 0;
      case "fora": return val.indexOf(v) < 0;
      case "vazio": return v === "" || v === undefined || v === null || v === false;
      case "cheio": return !(v === "" || v === undefined || v === null || v === false);
      case "<": return Number(v) < val;
      case ">": return Number(v) > val;
      case "<=campo": return v !== "" && Number(v) <= valorNum(e.mapa[val], r);
      default: return noPeriodo(v, op);
    }
  }
  function filtrar(e, onde) {
    var lista = regs(e.id);
    if (!onde || !onde.length) return lista.slice();
    return lista.filter(function (r) { return onde.every(function (cond) { return confere(e, r, cond); }); });
  }
  function calcularCartao(k) {
    var e = ENT[k.ent];
    var lista = filtrar(e, k.onde);
    var c = k.campo ? e.mapa[k.campo] : null;
    if (k.op === "contar") return lista.length;
    if (k.op === "somar") return lista.reduce(function (a, r) { return a + valorNum(c, r); }, 0);
    if (k.op === "media") return lista.length ? lista.reduce(function (a, r) { return a + valorNum(c, r); }, 0) / lista.length : 0;
    if (k.op === "saldo") {
      return lista.reduce(function (a, r) {
        var t = r[k.por];
        if (t === k.mais) return a + valorNum(c, r);
        if (t === k.menos) return a - valorNum(c, r);
        return a;
      }, 0);
    }
    return 0;
  }
  function agrupar(g, periodo) {
    var e = ENT[g.ent];
    var lista = filtrar(e, g.onde);
    var dataCampo = g.data || e.periodo;
    if (periodo && periodo !== "tudo" && dataCampo) lista = lista.filter(function (r) { return noPeriodo(r[dataCampo], periodo); });
    var c = g.somar ? e.mapa[g.somar] : null;
    var mapa = {}, ordem = [];
    lista.forEach(function (r) {
      var k;
      if (g.por === "mes") { var d = r[dataCampo]; k = d ? d.slice(0, 7) : "sem data"; }
      else if (g.por === "dsem") { var dd = r[dataCampo]; k = dd ? ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][new Date(dd + "T12:00").getDay()] : "sem data"; }
      else { var cc = e.mapa[g.por]; k = cc ? texto(cc, r) || "(sem " + cc.rotulo.toLowerCase() + ")" : "Total"; }
      if (!mapa[k]) { mapa[k] = { chave: k, qtd: 0, total: 0 }; ordem.push(k); }
      mapa[k].qtd += 1;
      if (g.saldo) {
        var t = r[g.saldo.por];
        mapa[k].total += t === g.saldo.mais ? valorNum(c, r) : t === g.saldo.menos ? -valorNum(c, r) : 0;
      } else if (c) mapa[k].total += valorNum(c, r);
    });
    var linhas = ordem.map(function (k) { return mapa[k]; });
    if (g.por === "mes") {
      linhas.sort(function (a, b) { return a.chave < b.chave ? -1 : 1; });
      linhas.forEach(function (l) { if (l.chave !== "sem data") l.rotulo = mesRotulo(l.chave); });
    } else if (g.por === "dsem") {
      var od = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
      linhas.sort(function (a, b) { return od.indexOf(a.chave) - od.indexOf(b.chave); });
    } else {
      var cs = e.mapa[g.por];
      if (cs && cs.tipo === "sel") linhas.sort(function (a, b) { return cs.opcoes.indexOf(a.chave) - cs.opcoes.indexOf(b.chave); });
      else linhas.sort(function (a, b) { return (c ? b.total - a.total : b.qtd - a.qtd); });
    }
    if (g.limite) linhas = linhas.slice(0, g.limite);
    linhas.forEach(function (l) { l.rotulo = l.rotulo || l.chave; l.valor = c ? l.total : l.qtd; });
    return { linhas: linhas, moeda: !!(c && (c.tipo === "moeda" || c.tipo === "itens" || c.formato === "moeda")), total: linhas.reduce(function (a, l) { return a + l.valor; }, 0), qtd: lista.length };
  }

  /* ---------- gráficos (SVG próprio) ---------- */
  var PALETA = ["#2563eb", "#d97706", "#16a34a", "#dc2626", "#7c3aed", "#0891b2", "#db2777", "#65a30d"];
  function fmtValor(v, emMoeda) { return emMoeda ? moeda(v) : fNum.format(v); }
  function grafico(g, dados) {
    var box = h("div", { class: "grafico" });
    var L = dados.linhas;
    if (!L.length) { box.appendChild(h("p", { class: "vazio" }, "Sem dados neste período.")); return box; }
    var tipo = g.tipo || (g.por === "mes" || g.por === "dsem" ? "colunas" : "barras");
    if (tipo === "pizza") {
      var tot = L.reduce(function (a, l) { return a + Math.max(0, l.valor); }, 0) || 1;
      var svgP = s("svg", { viewBox: "0 0 220 220", role: "img", "aria-label": g.titulo || "gráfico" });
      var ang = -Math.PI / 2;
      L.forEach(function (l, i) {
        var frac = Math.max(0, l.valor) / tot;
        if (frac <= 0) return;
        var a2 = ang + frac * Math.PI * 2;
        var cor = PALETA[i % PALETA.length];
        if (frac >= 0.9999) svgP.appendChild(s("circle", { cx: 110, cy: 110, r: 90, fill: "none", stroke: cor, "stroke-width": 36 }));
        else {
          var x1 = 110 + 90 * Math.cos(ang), y1 = 110 + 90 * Math.sin(ang), x2 = 110 + 90 * Math.cos(a2), y2 = 110 + 90 * Math.sin(a2);
          svgP.appendChild(s("path", { d: "M" + x1.toFixed(2) + " " + y1.toFixed(2) + " A90 90 0 " + (frac > 0.5 ? 1 : 0) + " 1 " + x2.toFixed(2) + " " + y2.toFixed(2), fill: "none", stroke: cor, "stroke-width": 36 }));
        }
        ang = a2;
      });
      svgP.appendChild(s("text", { x: 110, y: 106, "text-anchor": "middle", class: "rot", text: fmtValor(dados.total, dados.moeda) }));
      svgP.appendChild(s("text", { x: 110, y: 126, "text-anchor": "middle", text: "total" }));
      var w = h("div", { style: "max-width:240px;margin:0 auto" }, svgP);
      box.appendChild(w);
      box.appendChild(h("div", { class: "legenda" }, L.map(function (l, i) {
        var sp = h("span", null, l.rotulo + ": " + fmtValor(l.valor, dados.moeda));
        sp.style.setProperty("--c", PALETA[i % PALETA.length]);
        return sp;
      })));
      return box;
    }
    var max = Math.max.apply(null, L.map(function (l) { return Math.abs(l.valor); }).concat([1]));
    if (tipo === "colunas") {
      var W = Math.max(320, L.length * 56), H = 210, base = 170;
      var svgC = s("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": g.titulo || "gráfico" });
      svgC.appendChild(s("line", { x1: 0, y1: base, x2: W, y2: base, stroke: "currentColor", "stroke-opacity": 0.2 }));
      var bw = W / L.length;
      L.forEach(function (l) {
        var i = L.indexOf(l);
        var alt = Math.abs(l.valor) / max * 140;
        var x = i * bw + bw * 0.18;
        var y = l.valor >= 0 ? base - alt : base;
        svgC.appendChild(s("rect", { x: x.toFixed(1), y: y.toFixed(1), width: (bw * 0.64).toFixed(1), height: Math.max(alt, 1).toFixed(1), rx: 4, fill: l.valor >= 0 ? "var(--cor)" : "#dc2626" }));
        svgC.appendChild(s("text", { x: (i * bw + bw / 2).toFixed(1), y: 188, "text-anchor": "middle", text: String(l.rotulo).slice(0, 10) }));
        svgC.appendChild(s("text", { x: (i * bw + bw / 2).toFixed(1), y: Math.max(12, y - 5).toFixed(1), "text-anchor": "middle", class: "rot", text: dados.moeda ? "R$ " + fNum.format(Math.round(l.valor)) : fNum.format(l.valor) }));
      });
      box.appendChild(svgC);
      return box;
    }
    var linhaH = 34, Wb = 520, Hb = L.length * linhaH + 6, rotW = 150;
    var svgB = s("svg", { viewBox: "0 0 " + Wb + " " + Hb, role: "img", "aria-label": g.titulo || "gráfico" });
    L.forEach(function (l, i) {
      var y = i * linhaH + 4;
      var larg = Math.abs(l.valor) / max * (Wb - rotW - 110);
      svgB.appendChild(s("text", { x: 0, y: y + 19, class: "rot", text: String(l.rotulo).slice(0, 20) }));
      svgB.appendChild(s("rect", { x: rotW, y: y + 4, width: Math.max(larg, 2).toFixed(1), height: 22, rx: 5, fill: l.valor >= 0 ? PALETA[i % PALETA.length] : "#dc2626" }));
      svgB.appendChild(s("text", { x: (rotW + Math.max(larg, 2) + 8).toFixed(1), y: y + 20, text: fmtValor(l.valor, dados.moeda) }));
    });
    box.appendChild(svgB);
    return box;
  }

  /* ---------- tema e marca ---------- */
  function luminancia(hex) {
    var n = parseInt(hex.slice(1), 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  function aplicarTema() {
    var m = marca();
    var root = document.documentElement;
    var tema = estado.prefs.tema || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro");
    root.setAttribute("data-tema", tema);
    root.style.setProperty("--cor", m.cor);
    var lum = luminancia(m.cor);
    root.style.setProperty("--cor-texto", lum > 0.36 ? "#111111" : "#ffffff");
    // cor da marca usada como texto: escurece no claro e clareia no escuro até ter contraste
    var mistura = tema === "escuro" ? (lum < 0.18 ? "color-mix(in srgb, " + m.cor + " 45%, #ffffff)" : m.cor) : (lum > 0.2 ? "color-mix(in srgb, " + m.cor + " 55%, #000000)" : m.cor);
    root.style.setProperty("--cor-link", mistura);
    document.title = m.nome;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", m.cor);
  }

  /* ---------- estrutura da tela ---------- */
  var app = document.getElementById("app");
  var main, menuEl, topoNome, topoSub, topoLogo;
  var ui = { busca: {}, filtros: {}, ordem: {}, periodo: {}, mesAgenda: null, diaAgenda: null, relatorio: 0, periodoRel: "mes" };
  var promptInstalar = null;
  window.addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); promptInstalar = ev; });

  function rotas() {
    var r = [{ href: "#/painel", rot: "Painel", ic: "painel" }];
    C.entidades.forEach(function (e) { if (!e.oculta) r.push({ href: "#/e/" + e.id, rot: e.plural, ic: e.agenda ? "agenda" : e.kanban ? "kanban" : "lista" }); });
    if (C.relatorios && C.relatorios.length) r.push({ href: "#/relatorios", rot: "Relatórios", ic: "relatorio" });
    r.push({ sep: true });
    r.push({ href: "#/config", rot: "Marca e backup", ic: "config" });
    return r;
  }
  function montar() {
    app.textContent = "";
    var btnMenu = h("button", { class: "icone-btn so-celular", id: "btn-menu", "aria-label": "Abrir menu", "aria-expanded": "false", onclick: function () {
      var aberto = menuEl.classList.toggle("aberto");
      btnMenu.setAttribute("aria-expanded", aberto ? "true" : "false");
    } }, icone("menu", 24));
    topoLogo = h("span");
    topoNome = h("span", { class: "nome" });
    topoSub = h("span", { class: "sub" });
    var btnTema = h("button", { class: "icone-btn", id: "btn-tema", "aria-label": "Trocar tema claro ou escuro", title: "Tema claro ou escuro", onclick: function () {
      var atual = document.documentElement.getAttribute("data-tema");
      estado.prefs.tema = atual === "escuro" ? "claro" : "escuro";
      salvar();
      aplicarTema();
      atualizarTopo();
    } });
    var topo = h("header", { class: "topo" }, btnMenu, topoLogo, h("div", { class: "nomes" }, topoNome, topoSub), btnTema);
    menuEl = h("nav", { class: "menu", "aria-label": "Menu principal" });
    main = h("main", { id: "conteudo", tabindex: "-1" });
    app.appendChild(topo);
    app.appendChild(h("div", { class: "corpo" }, menuEl, main));
    app.appendChild(h("div", { id: "impressao", "aria-hidden": "true" }));
    rotas().forEach(function (r) {
      if (r.sep) { menuEl.appendChild(h("div", { class: "sep" })); return; }
      menuEl.appendChild(h("a", { href: r.href, onclick: function () { menuEl.classList.remove("aberto"); } }, icone(r.ic), r.rot));
    });
    atualizarTopo();
  }
  function atualizarTopo() {
    var m = marca();
    topoNome.textContent = m.nome;
    topoSub.textContent = m.sub;
    topoLogo.textContent = "";
    if (m.logo) topoLogo.appendChild(h("img", { class: "logo", src: m.logo, alt: "" }));
    else topoLogo.appendChild(h("span", { class: "monograma", "aria-hidden": "true" }, m.nome.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, "").split(" ").filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join("").toUpperCase() || "S"));
    var bt = document.getElementById("btn-tema");
    if (bt) { bt.textContent = ""; bt.appendChild(icone(document.documentElement.getAttribute("data-tema") === "escuro" ? "sol" : "lua", 22)); }
  }
  function marcarMenu() {
    var h0 = location.hash || "#/painel";
    menuEl.querySelectorAll("a").forEach(function (a) {
      var alvo = a.getAttribute("href");
      if (h0 === alvo || h0.indexOf(alvo + "/") === 0) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function cabeca(titulo, acoes) {
    return h("div", { class: "cabeca" }, h("h1", null, titulo), acoes ? h("div", { class: "acoes" }, acoes) : null);
  }
  function render() {
    var partes = (location.hash || "#/painel").replace(/^#\/?/, "").split("/");
    main.textContent = "";
    if (partes[0] === "e" && ENT[partes[1]]) {
      var e = ENT[partes[1]];
      var modo = partes[2] || (e.vista || "lista");
      if (modo === "kanban" && e.kanban) telaKanban(e);
      else if (modo === "agenda" && e.agenda) telaAgenda(e);
      else telaLista(e);
    } else if (partes[0] === "relatorios") telaRelatorios();
    else if (partes[0] === "config") telaConfig();
    else telaPainel();
    marcarMenu();
    window.scrollTo(0, 0);
  }

  /* ---------- painel ---------- */
  function avisoBackup() {
    var ult = estado.prefs.ultimoBackup;
    if (!totalRegistros()) return null;
    var dias = ult ? (Date.now() - Date.parse(ult)) / 864e5 : Infinity;
    if (dias < 7) return null;
    return h("div", { class: "aviso", role: "note" },
      h("p", null, ult ? "Último backup há " + Math.floor(dias) + " dias. Os dados ficam só neste aparelho: guarde uma cópia." : "Você ainda não fez backup. Os dados ficam só neste aparelho: guarde uma cópia."),
      h("button", { class: "btn peq", onclick: exportarJSON }, icone("baixar", 18), "Fazer backup agora"));
  }
  function telaPainel() {
    var P = C.painel || {};
    var prefer = P.novos ? P.novos.map(function (id) { return ENT[id]; }) : C.entidades.filter(function (e) { return e.agenda || e.kanban; }).concat(C.entidades).filter(function (e, i, a) { return !e.oculta && a.indexOf(e) === i; }).slice(0, 2);
    var novos = prefer.map(function (e, i) {
      return h("button", { class: "btn" + (i === 0 ? " primario" : ""), onclick: function () { abrirForm(e, null); } }, icone("mais", 18), novoRot(e));
    });
    main.appendChild(cabeca("Painel", novos));
    if (!totalRegistros()) {
      main.appendChild(h("div", { class: "aviso" },
        h("p", null, "Tudo pronto. Cadastre o primeiro registro ou carregue dados de exemplo para ver o sistema funcionando (dá para apagar depois em Marca e backup)."),
        h("button", { class: "btn primario", id: "btn-exemplos-painel", onclick: carregarExemplos }, "Carregar dados de exemplo")));
    }
    var ab = avisoBackup();
    if (ab) main.appendChild(ab);
    if (P.cartoes && P.cartoes.length) {
      var grade = h("div", { class: "grade-kpi" });
      P.cartoes.forEach(function (k) {
        var v = calcularCartao(k);
        var c = k.campo ? ENT[k.ent].mapa[k.campo] : null;
        var emMoeda = k.formato ? k.formato === "moeda" : !!(c && (c.tipo === "moeda" || c.tipo === "itens" || c.formato === "moeda"));
        var cls = "valor" + (k.op === "saldo" ? (v < 0 ? " neg" : " pos") : "");
        grade.appendChild(h("div", { class: "cartao kpi" }, h("span", { class: "rotulo" }, k.rotulo), h("span", { class: cls }, emMoeda ? moeda(v) : fNum.format(Math.round(v * 10) / 10) + (k.sufixo ? " " + k.sufixo : ""))));
      });
      main.appendChild(grade);
    }
    var blocos = [];
    (P.graficos || []).forEach(function (g) {
      blocos.push(h("section", { class: "cartao" }, h("h2", null, g.titulo), grafico(g, agrupar(g, g.periodo || "tudo"))));
    });
    (P.listas || []).forEach(function (l) {
      var e = ENT[l.ent];
      var lista = filtrar(e, l.onde);
      if (l.ordem) ordenar(e, lista, l.ordem.replace("-", ""), l.ordem[0] === "-" ? -1 : 1, l.ordem2);
      lista = lista.slice(0, l.limite || 6);
      var ul = h("ul", { class: "lista-mini" });
      lista.forEach(function (r) {
        var sub = (l.mostrar || []).map(function (id) { var c = e.mapa[id], v = texto(c, r); return v && (c.tipo === "numero" || c.tipo === "calc") ? c.rotulo + ": " + v : v; }).filter(Boolean).join(" · ");
        var direita = l.valor ? texto(e.mapa[l.valor], r) : "";
        ul.appendChild(h("li", { role: "button", tabindex: "0", style: "cursor:pointer", onclick: function () { abrirForm(e, r); }, onkeydown: function (ev) { if (ev.key === "Enter") abrirForm(e, r); } },
          h("div", null, h("div", { class: "t" }, tituloReg(e, r)), sub ? h("div", { class: "s" }, sub) : null), direita ? h("strong", null, direita) : null));
      });
      blocos.push(h("section", { class: "cartao" }, h("h2", null, l.titulo), lista.length ? ul : h("p", { class: "vazio" }, l.vazio || "Nada por aqui.")));
    });
    if (blocos.length) main.appendChild(h("div", { class: "grade-2" }, blocos));
  }

  /* ---------- lista ---------- */
  function ordenar(e, lista, campo, dir, campo2) {
    var c = e.mapa[campo], c2 = campo2 ? e.mapa[campo2] : null;
    function chave(cc, r) {
      if (!cc) return r._n;
      if (cc.tipo === "numero" || cc.tipo === "moeda" || cc.tipo === "itens" || cc.tipo === "calc") return valorNum(cc, r);
      if (cc.tipo === "sel") return cc.opcoes.indexOf(r[cc.id]);
      if (cc.tipo === "data" || cc.tipo === "hora") return r[cc.id] || "";
      return semAcento(texto(cc, r));
    }
    lista.sort(function (a, b) {
      var x = chave(c, a), y = chave(c, b);
      if (x === y && c2) { x = chave(c2, a); y = chave(c2, b); }
      if (x === "" && y !== "") return 1;
      if (y === "" && x !== "") return -1;
      return (x < y ? -1 : x > y ? 1 : 0) * dir;
    });
    return lista;
  }
  function listaFiltrada(e) {
    var lista = regs(e.id).slice();
    var termo = semAcento(ui.busca[e.id] || "").trim();
    var f = ui.filtros[e.id] || {};
    Object.keys(f).forEach(function (k) { if (f[k]) lista = lista.filter(function (r) { return r[k] === f[k]; }); });
    var p = ui.periodo[e.id];
    if (p && p !== "tudo" && e.periodo) lista = lista.filter(function (r) { return noPeriodo(r[e.periodo], p); });
    if (termo) {
      var partes = termo.split(/\s+/);
      lista = lista.filter(function (r) {
        var alvo = semAcento(e.campos.map(function (c) { return c.tipo === "itens" ? (r[c.id] || []).map(function (i) { return i.d; }).join(" ") : texto(c, r); }).join(" ") + " " + numero(r));
        return partes.every(function (p2) { return alvo.indexOf(p2) >= 0; });
      });
    }
    var o = ui.ordem[e.id] || e.ordem || (e.periodo ? "-" + e.periodo : "-_n");
    return ordenar(e, lista, o.replace(/^-/, ""), o[0] === "-" ? -1 : 1, e.ordem2);
  }
  function botoesVista(e, atual) {
    var b = [];
    if (!e.kanban && !e.agenda) return b;
    b.push(h("a", { class: "btn" + (atual === "lista" ? " primario" : ""), href: "#/e/" + e.id + "/lista" }, icone("lista", 18), h("span", { class: "rot-btn" }, "Lista")));
    if (e.agenda) b.push(h("a", { class: "btn" + (atual === "agenda" ? " primario" : ""), href: "#/e/" + e.id + "/agenda", id: "vista-agenda" }, icone("agenda", 18), h("span", { class: "rot-btn" }, "Agenda")));
    if (e.kanban) b.push(h("a", { class: "btn" + (atual === "kanban" ? " primario" : ""), href: "#/e/" + e.id + "/kanban", id: "vista-kanban" }, icone("kanban", 18), h("span", { class: "rot-btn" }, "Quadro")));
    return b;
  }
  function opcoesFiltro(c) {
    if (c.tipo === "ref") { var e2 = ENT[c.ref]; return ordenar(e2, regs(c.ref).slice(), e2.titulo, 1).map(function (r) { return [r._id, tituloReg(e2, r)]; }); }
    return c.opcoes.map(function (o) { return [o, o]; });
  }
  function telaLista(e) {
    var btnNovo = h("button", { class: "btn primario", id: "btn-novo", onclick: function () { abrirForm(e, null); } }, icone("mais", 18), novoRot(e));
    var arqCsv = h("input", { type: "file", accept: ".csv,text/csv", hidden: true, id: "arquivo-csv", onchange: function () { if (arqCsv.files[0]) importarCSV(e, arqCsv.files[0]); arqCsv.value = ""; } });
    main.appendChild(cabeca(e.plural, [btnNovo].concat(botoesVista(e, "lista"))));
    var tabelaBox = h("div");
    var buscaIn = h("input", { type: "search", id: "busca", placeholder: "Buscar em " + e.plural.toLowerCase(), "aria-label": "Buscar", value: ui.busca[e.id] || "", oninput: function () { ui.busca[e.id] = buscaIn.value; desenhar(); } });
    var ferr = h("div", { class: "ferramentas" }, h("label", { class: "busca" }, icone("busca", 18), buscaIn));
    e.filtros.forEach(function (fid) {
      var c = e.mapa[fid];
      var sel = h("select", { "aria-label": "Filtrar por " + c.rotulo, "data-filtro": fid, onchange: function () { ui.filtros[e.id] = ui.filtros[e.id] || {}; ui.filtros[e.id][fid] = sel.value; desenhar(); } },
        h("option", { value: "" }, c.rotulo + ": todos"), opcoesFiltro(c).map(function (o) { return h("option", { value: o[0], selected: (ui.filtros[e.id] || {})[fid] === o[0] }, o[1]); }));
      ferr.appendChild(sel);
    });
    if (e.periodo) {
      var per = h("select", { "aria-label": "Período", id: "filtro-periodo", onchange: function () { ui.periodo[e.id] = per.value; desenhar(); } },
        [["tudo", "Qualquer data"], ["hoje", "Hoje"], ["semana", "Próximos 7 dias"], ["mes", "Este mês"], ["mesPassado", "Mês passado"], ["3meses", "Últimos 3 meses"], ["ano", "Este ano"], ["futuro", "De hoje em diante"], ["passado", "Antes de hoje"]].map(function (o) {
          return h("option", { value: o[0], selected: (ui.periodo[e.id] || "tudo") === o[0] }, o[1]);
        }));
      ferr.appendChild(per);
    }
    ferr.appendChild(h("button", { class: "btn", id: "btn-csv-exportar", "aria-label": "Exportar CSV", title: "Exportar CSV", onclick: function () { exportarCSV(e, listaFiltrada(e)); } }, icone("baixar", 18), h("span", { class: "rot-btn" }, "Exportar CSV")));
    ferr.appendChild(h("button", { class: "btn", id: "btn-csv-importar", "aria-label": "Importar CSV", title: "Importar CSV", onclick: function () { arqCsv.click(); } }, icone("subir", 18), h("span", { class: "rot-btn" }, "Importar")));
    ferr.appendChild(arqCsv);
    main.appendChild(ferr);
    main.appendChild(tabelaBox);
    main.appendChild(h("button", { class: "btn primario fab", "aria-label": novoRot(e), onclick: function () { abrirForm(e, null); } }, icone("mais", 20), "Novo"));
    function desenhar() {
      tabelaBox.textContent = "";
      var lista = listaFiltrada(e);
      var total = regs(e.id).length;
      if (!total) {
        tabelaBox.appendChild(h("div", { class: "cartao vazio" }, h("p", null, (e.fem ? "Nenhuma " : "Nenhum ") + e.nome.toLowerCase() + (e.fem ? " cadastrada" : " cadastrado") + " ainda."),
          h("button", { class: "btn primario", onclick: function () { abrirForm(e, null); } }, icone("mais", 18), "Cadastrar agora"),
          " ", h("button", { class: "btn", onclick: carregarExemplos, id: "btn-exemplos-lista" }, "Carregar exemplos")));
        return;
      }
      var cols = e.colunas.map(function (id) { return e.mapa[id]; }).filter(Boolean);
      var o = ui.ordem[e.id] || e.ordem || (e.periodo ? "-" + e.periodo : "-_n");
      var thead = h("tr", null, cols.map(function (c) {
        var num = c.tipo === "moeda" || c.tipo === "numero" || c.tipo === "calc";
        var sort = o.replace(/^-/, "") === c.id ? (o[0] === "-" ? "descending" : "ascending") : null;
        return h("th", { class: num ? "num" : null, scope: "col", "aria-sort": sort, tabindex: "0", onclick: function () { ordenarPor(c.id); }, onkeydown: function (ev) { if (ev.key === "Enter") ordenarPor(c.id); } }, c.rotulo);
      }), h("th", { class: "acoes", scope: "col" }, h("span", { class: "sr" }, "")));
      function ordenarPor(id) {
        var at = ui.ordem[e.id] || e.ordem || "";
        ui.ordem[e.id] = at === id ? "-" + id : id;
        desenhar();
      }
      var tbody = h("tbody");
      lista.forEach(function (r) {
        var acoes = [];
        if (e.imprimir) acoes.push(h("button", { class: "btn icone peq", "data-acao": "imprimir", "aria-label": "Imprimir " + tituloReg(e, r), title: "Imprimir", onclick: function (ev) { ev.stopPropagation(); imprimirRegistro(e, r); } }, icone("imprimir", 18)));
        acoes.push(h("button", { class: "btn icone peq", "data-acao": "editar", "aria-label": "Editar " + tituloReg(e, r), title: "Editar", onclick: function (ev) { ev.stopPropagation(); abrirForm(e, r); } }, icone("lapis", 18)));
        acoes.push(h("button", { class: "btn icone peq perigo", "data-acao": "apagar", "aria-label": "Apagar " + tituloReg(e, r), title: "Apagar", onclick: function (ev) { ev.stopPropagation(); apagar(e, r); } }, icone("lixo", 18)));
        tbody.appendChild(h("tr", { class: "linha", "data-id": r._id, onclick: function () { abrirForm(e, r); } },
          cols.map(function (c) {
            var num = c.tipo === "moeda" || c.tipo === "numero" || c.tipo === "calc";
            return h("td", { class: num ? "num" : null, "data-rotulo": c.rotulo }, celula(c, r));
          }), h("td", { class: "acoes" }, acoes)));
      });
      var somas = cols.map(function (c) { return (c.tipo === "moeda" || c.tipo === "itens" || (c.tipo === "calc" && c.formato === "moeda")) ? lista.reduce(function (a, r) { return a + valorNum(c, r); }, 0) : null; });
      var tfoot = null;
      if (somas.some(function (x) { return x !== null; }) && lista.length) {
        tfoot = h("tfoot", null, h("tr", null, cols.map(function (c, i) {
          return h("td", { class: somas[i] !== null && c.tipo !== "itens" ? "num" : null, "data-rotulo": i === 0 ? "" : c.rotulo }, i === 0 && somas[0] === null ? "Total" : somas[i] !== null ? moeda(somas[i]) : "");
        }), h("td")));
      }
      tabelaBox.appendChild(h("p", { class: "contagem", id: "contagem", "aria-live": "polite" }, lista.length === total ? total + (total === 1 ? " registro" : " registros") : lista.length + " de " + total + " registros"));
      if (!lista.length) tabelaBox.appendChild(h("div", { class: "cartao vazio" }, "Nada encontrado com esse filtro."));
      else tabelaBox.appendChild(h("div", { class: "tabela-wrap" }, h("table", { class: "tabela" }, h("thead", null, thead), tbody, tfoot)));
    }
    desenhar();
  }

  /* ---------- kanban ---------- */
  function telaKanban(e) {
    var c = e.mapa[e.kanban];
    main.appendChild(cabeca(e.plural, [h("button", { class: "btn primario", id: "btn-novo", onclick: function () { abrirForm(e, null); } }, icone("mais", 18), novoRot(e))].concat(botoesVista(e, "kanban"))));
    var quadro = h("div", { class: "kanban", id: "quadro" });
    main.appendChild(quadro);
    var arrastando = null;
    function mover(r, op) {
      r[c.id] = op;
      r._alterado = new Date().toISOString();
      salvar();
      desenhar();
      toast("Movido para " + op);
    }
    function desenhar() {
      quadro.textContent = "";
      var lista = ordenar(e, regs(e.id).slice(), e.ordem ? e.ordem.replace(/^-/, "") : "_n", e.ordem && e.ordem[0] === "-" ? -1 : 1, e.ordem2);
      var LIMITE = 25;
      c.opcoes.forEach(function (op, idx) {
        var itens = lista.filter(function (r) { return r[c.id] === op; });
        var soma = e.valorKanban ? itens.reduce(function (a, r) { return a + valorNum(e.mapa[e.valorKanban], r); }, 0) : null;
        var col = h("section", { class: "coluna", "data-coluna": op, "aria-label": op,
          ondragover: function (ev) { ev.preventDefault(); col.classList.add("sobre"); },
          ondragleave: function () { col.classList.remove("sobre"); },
          ondrop: function (ev) { ev.preventDefault(); col.classList.remove("sobre"); if (arrastando && arrastando[c.id] !== op) mover(arrastando, op); } },
          h("h2", null, h("span", null, op), h("span", { class: "selo s" + (idx % 6) }, soma !== null ? moeda(soma) : String(itens.length))));
        var mostrar = itens.slice(0, LIMITE);
        mostrar.forEach(function (r) {
          var cv = e.valorKanban ? e.mapa[e.valorKanban] : null;
          var resumo = cv && cv.tipo === "itens" ? (r[cv.id] || []).map(function (i) { return (i.q && i.q !== 1 ? fNum.format(i.q) + "× " : "") + i.d; }).join(", ") : "";
          var valorK = cv ? (cv.tipo === "itens" ? moeda(totalItens(r[cv.id])) : texto(cv, r)) : "";
          var sub = (e.cartao || []).map(function (id) { return texto(e.mapa[id], r); }).filter(Boolean).join(" · ");
          var ant = c.opcoes[idx - 1], prox = c.opcoes[idx + 1];
          col.appendChild(h("article", { class: "cartao-k", draggable: "true", "data-id": r._id,
            ondragstart: function () { arrastando = r; }, ondragend: function () { arrastando = null; },
            onclick: function () { abrirForm(e, r); } },
            h("div", { class: "t" }, tituloReg(e, r)), sub ? h("div", { class: "s" }, sub) : null, resumo ? h("div", { class: "s resumo" }, resumo) : null,
            h("div", { class: "mover" },
              ant ? h("button", { class: "btn icone peq", "aria-label": "Mover para " + ant, title: "Mover para " + ant, onclick: function (ev) { ev.stopPropagation(); mover(r, ant); } }, icone("esq", 18)) : h("span"),
              valorK ? h("strong", null, valorK) : h("span"),
              prox ? h("button", { class: "btn icone peq", "data-mover": "prox", "aria-label": "Mover para " + prox, title: "Mover para " + prox, onclick: function (ev) { ev.stopPropagation(); mover(r, prox); } }, icone("dir", 18)) : h("span"))));
        });
        if (itens.length > LIMITE) col.appendChild(h("a", { class: "s", href: "#/e/" + e.id + "/lista" }, "e mais " + (itens.length - LIMITE) + " (veja na lista)"));
        if (!itens.length) col.appendChild(h("p", { class: "vazio" }, "Vazio"));
        quadro.appendChild(col);
      });
    }
    desenhar();
  }

  /* ---------- agenda ---------- */
  function telaAgenda(e) {
    var A = e.agenda;
    var hj = hoje();
    if (!ui.mesAgenda) ui.mesAgenda = hj.slice(0, 7);
    if (!ui.diaAgenda) ui.diaAgenda = hj;
    main.appendChild(cabeca(e.plural, [h("button", { class: "btn primario", id: "btn-novo", onclick: function () { abrirForm(e, null, preset()); } }, icone("mais", 18), novoRot(e))].concat(botoesVista(e, "agenda"))));
    function preset() { var p = {}; p[A.data] = ui.diaAgenda; return p; }
    var grade = h("div", { class: "agenda" });
    main.appendChild(grade);
    function desenhar() {
      grade.textContent = "";
      var p = ui.mesAgenda.split("-");
      var ano = +p[0], mes = +p[1] - 1;
      var primeiro = new Date(ano, mes, 1);
      var inicio = new Date(ano, mes, 1 - primeiro.getDay());
      var porDia = {};
      regs(e.id).forEach(function (r) { var d = r[A.data]; if (d) (porDia[d] = porDia[d] || []).push(r); });
      var cal = h("div", { class: "cal", role: "grid", "aria-label": "Calendário" });
      ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].forEach(function (d) { cal.appendChild(h("div", { class: "dsem" }, d)); });
      for (var i = 0; i < 42; i++) {
        var d = new Date(inicio); d.setDate(inicio.getDate() + i);
        var di = iso(d);
        var qt = (porDia[di] || []).length;
        (function (di2) {
          cal.appendChild(h("button", { class: (d.getMonth() !== mes ? "fora " : "") + (di2 === hj ? "hoje " : "") + (di2 === ui.diaAgenda ? "sel" : ""), "data-dia": di2, "aria-label": dataBR(di2) + (qt ? ", " + qt + " registros" : ""), onclick: function () { ui.diaAgenda = di2; ui.mesAgenda = di2.slice(0, 7); desenhar(); } },
            h("span", { class: "n" }, String(d.getDate())), qt ? h("span", { class: "qt" }, String(qt)) : null));
        })(di);
      }
      var mudar = function (n) { var dd = new Date(ano, mes + n, 1); ui.mesAgenda = iso(dd).slice(0, 7); desenhar(); };
      grade.appendChild(h("section", { class: "cartao" },
        h("div", { class: "mes-cab" }, h("button", { class: "btn icone", "aria-label": "Mês anterior", onclick: function () { mudar(-1); } }, icone("esq")),
          h("strong", null, MESES_LONGOS[mes].charAt(0).toUpperCase() + MESES_LONGOS[mes].slice(1) + " de " + ano),
          h("div", null, h("button", { class: "btn peq", onclick: function () { ui.mesAgenda = hj.slice(0, 7); ui.diaAgenda = hj; desenhar(); } }, "Hoje"), " ", h("button", { class: "btn icone", "aria-label": "Próximo mês", onclick: function () { mudar(1); } }, icone("dir")))),
        cal));
      var doDia = (porDia[ui.diaAgenda] || []).slice().sort(function (a, b) { return String(a[A.hora] || "").localeCompare(String(b[A.hora] || "")); });
      var ul = h("ul", { class: "lista-mini", id: "lista-dia" });
      doDia.forEach(function (r) {
        var sub = (A.mostrar || []).map(function (id) { return texto(e.mapa[id], r); }).filter(Boolean).join(" · ");
        ul.appendChild(h("li", { role: "button", tabindex: "0", style: "cursor:pointer;justify-content:flex-start", onclick: function () { abrirForm(e, r); }, onkeydown: function (ev) { if (ev.key === "Enter") abrirForm(e, r); } },
          A.hora ? h("span", { class: "hora" }, r[A.hora] || "--:--") : null,
          h("div", null, h("div", { class: "t" }, tituloReg(e, r)), sub ? h("div", { class: "s" }, sub) : null)));
      });
      grade.appendChild(h("section", { class: "cartao" }, h("h2", null, dataBR(ui.diaAgenda)),
        doDia.length ? ul : h("p", { class: "vazio" }, "Nada marcado neste dia."),
        h("button", { class: "btn primario", style: "margin-top:12px;width:100%", onclick: function () { abrirForm(e, null, preset()); } }, icone("mais", 18), "Marcar neste dia")));
    }
    desenhar();
  }

  /* ---------- formulário ---------- */
  var dlg;
  function dialogo(cls) {
    if (dlg) dlg.remove();
    dlg = h("dialog", { class: cls || "" });
    document.body.appendChild(dlg);
    dlg.addEventListener("close", function () { setTimeout(function () { if (dlg && !dlg.open) { dlg.remove(); dlg = null; } }, 0); });
    return dlg;
  }
  function campoEntrada(c, valor) {
    var nome = c.id, attrs = { name: nome, id: "f-" + nome };
    if (c.obrig) attrs.required = true;
    switch (c.tipo) {
      case "longo": return h("textarea", Object.assign(attrs, { maxlength: "4000", value: valor || "" }));
      case "numero": return h("input", Object.assign(attrs, { type: "number", step: "any", inputmode: "decimal", value: valor === "" || valor === undefined ? "" : String(valor) }));
      case "moeda": return h("input", Object.assign(attrs, { type: "text", inputmode: "decimal", placeholder: "0,00", value: valor === "" || valor === undefined ? "" : fNum.format(valor).replace(/\./g, "") }));
      case "data": return h("input", Object.assign(attrs, { type: "date", value: valor || "" }));
      case "hora": return h("input", Object.assign(attrs, { type: "time", value: valor || "" }));
      case "tel": return h("input", Object.assign(attrs, { type: "tel", inputmode: "tel", maxlength: "40", value: valor || "" }));
      case "email": return h("input", Object.assign(attrs, { type: "email", maxlength: "120", value: valor || "" }));
      case "sel": return h("select", attrs, h("option", { value: "" }, "Escolha"), c.opcoes.map(function (o) { return h("option", { value: o, selected: valor === o }, o); }));
      case "ref": {
        var e2 = ENT[c.ref];
        var opts = ordenar(e2, regs(c.ref).slice(), e2.titulo, 1);
        return h("select", attrs, h("option", { value: "" }, opts.length ? "Escolha" : "Cadastre em " + e2.plural + " primeiro"), opts.map(function (r) { return h("option", { value: r._id, selected: valor === r._id }, tituloReg(e2, r)); }));
      }
      case "simnao": return h("input", Object.assign(attrs, { type: "checkbox", checked: !!valor }));
      default: return h("input", Object.assign(attrs, { type: "text", maxlength: "300", value: valor || "" }));
    }
  }
  function editorItens(c, valor) {
    var linhas = (Array.isArray(valor) && valor.length ? valor : [{ d: "", q: 1, v: "" }]).map(function (x) { return { d: x.d, q: x.q, v: x.v }; });
    var box = h("div", { class: "itens-box", "data-itens": c.id });
    var tot = h("div", { class: "total-itens" });
    var tbody = h("tbody");
    var sugestoes = null;
    if (c.ex && c.ex.length) {
      sugestoes = h("datalist", { id: "sug-" + c.id }, c.ex.map(function (x) { return h("option", { value: x[0] }); }));
    }
    function recalcular() {
      tot.textContent = "Total: " + moeda(linhas.reduce(function (a, l) { return a + (Number(l.q) || 0) * (numBR(l.v) || 0); }, 0));
    }
    function desenhar() {
      tbody.textContent = "";
      linhas.forEach(function (l, i) {
        var tdTot = h("td", { class: "tot" });
        function atual() { tdTot.textContent = moeda((Number(l.q) || 0) * (numBR(l.v) || 0)); recalcular(); }
        var d = h("input", { type: "text", maxlength: "200", value: l.d || "", "aria-label": (c.colDesc || "Descrição") + " " + (i + 1), list: sugestoes ? "sug-" + c.id : null, "data-item": "d",
          oninput: function () {
            l.d = d.value;
            if (c.ex && !String(l.v)) { var m = c.ex.find(function (x) { return x[0] === d.value; }); if (m) { l.v = m[1]; v.value = fNum.format(m[1]).replace(/\./g, ""); atual(); } }
          } });
        var q = h("input", { type: "number", step: "any", min: "0", value: l.q === "" ? "" : String(l.q), "aria-label": "Quantidade " + (i + 1), style: "width:74px", "data-item": "q", oninput: function () { l.q = q.value; atual(); } });
        var v = h("input", { type: "text", inputmode: "decimal", placeholder: "0,00", value: l.v === "" ? "" : fNum.format(l.v).replace(/\./g, ""), "aria-label": "Valor unitário " + (i + 1), style: "width:110px", "data-item": "v", oninput: function () { l.v = v.value; atual(); } });
        tbody.appendChild(h("tr", null, h("td", null, d), h("td", null, q), h("td", null, v), tdTot,
          h("td", null, h("button", { type: "button", class: "btn icone peq perigo", "aria-label": "Remover linha " + (i + 1), onclick: function () { linhas.splice(i, 1); if (!linhas.length) linhas.push({ d: "", q: 1, v: "" }); desenhar(); } }, icone("fechar", 16)))));
        tdTot.textContent = moeda((Number(l.q) || 0) * (numBR(l.v) || 0));
      });
      recalcular();
    }
    desenhar();
    box.appendChild(h("table", { class: "itens" }, h("thead", null, h("tr", null, h("th", null, c.colDesc || "Descrição"), h("th", null, "Qtd."), h("th", null, "Valor"), h("th", null, "Total"), h("th"))), tbody));
    if (sugestoes) box.appendChild(sugestoes);
    box.appendChild(h("button", { type: "button", class: "btn peq", style: "margin-top:6px", onclick: function () { linhas.push({ d: "", q: 1, v: "" }); desenhar(); } }, icone("mais", 16), "Adicionar linha"));
    box.appendChild(tot);
    box.ler = function () {
      return linhas.map(function (l) { return { d: String(l.d || "").trim(), q: Number(l.q) || 0, v: numBR(l.v) || 0 }; }).filter(function (l) { return l.d || l.v; });
    };
    return box;
  }
  function abrirForm(e, r, preset) {
    var d = dialogo();
    var novo = !r;
    var base = r || {};
    var editores = {};
    var corpo = h("div", { class: "dlg-corpo" });
    e.campos.forEach(function (c) {
      if (c.tipo === "calc") return;
      var valor = novo ? (preset && preset[c.id] !== undefined ? preset[c.id] : c.padrao === "hoje" ? hoje() : c.padrao !== undefined ? c.padrao : c.tipo === "sel" && c.obrig ? c.opcoes[0] : "") : base[c.id];
      var rot = h("span", null, c.rotulo, c.obrig ? h("span", { class: "obrig", "aria-hidden": "true" }, " *") : null);
      if (c.tipo === "itens") {
        var ed = editorItens(c, valor);
        editores[c.id] = ed;
        corpo.appendChild(h("div", { class: "campo largo", "data-campo": c.id }, rot, ed));
        return;
      }
      var inp = campoEntrada(c, valor);
      editores[c.id] = inp;
      var largo = c.tipo === "longo" || c.largo;
      if (c.tipo === "simnao") corpo.appendChild(h("label", { class: "campo" + (largo ? " largo" : ""), "data-campo": c.id, style: "flex-direction:row;align-items:center;gap:10px" }, inp, rot));
      else corpo.appendChild(h("label", { class: "campo" + (largo ? " largo" : ""), "data-campo": c.id }, rot, inp, c.ajuda ? h("small", { class: "ajuda" }, c.ajuda) : null));
    });
    var form = h("form", { method: "dialog", novalidate: true, onsubmit: function (ev) {
      ev.preventDefault();
      var dados = {}, erros = 0;
      corpo.querySelectorAll(".campo").forEach(function (x) { x.classList.remove("invalido"); var er = x.querySelector(".erro"); if (er) er.remove(); });
      e.campos.forEach(function (c) {
        if (c.tipo === "calc") return;
        var ed = editores[c.id], v;
        if (c.tipo === "itens") v = ed.ler();
        else if (c.tipo === "simnao") v = ed.checked;
        else if (c.tipo === "moeda" || c.tipo === "numero") { v = ed.value.trim() === "" ? "" : numBR(ed.value); }
        else v = ed.value.trim();
        var erro = null;
        if (c.obrig && (v === "" || (Array.isArray(v) && !v.length))) erro = "Preencha este campo.";
        else if ((c.tipo === "moeda" || c.tipo === "numero") && v !== "" && !isFinite(v)) erro = "Número inválido.";
        else if (c.tipo === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) erro = "E-mail inválido.";
        if (erro) {
          erros++;
          var cx = corpo.querySelector('[data-campo="' + c.id + '"]');
          cx.classList.add("invalido");
          cx.appendChild(h("span", { class: "erro", role: "alert" }, erro));
        }
        dados[c.id] = v;
      });
      if (erros) { var pri = corpo.querySelector(".invalido input, .invalido select, .invalido textarea"); if (pri) pri.focus(); return; }
      var limpo = limparRegistro(e, Object.assign({}, base, dados));
      if (novo) {
        estado.seq[e.id] = (estado.seq[e.id] || 0) + 1;
        limpo._n = estado.seq[e.id];
        limpo._criado = limpo._alterado = new Date().toISOString();
        regs(e.id).push(limpo);
      } else {
        limpo._alterado = new Date().toISOString();
        var lista = regs(e.id);
        lista[lista.indexOf(r)] = limpo;
      }
      if (salvar()) {
        d.close();
        toast(novo ? e.nome + (e.fem ? " cadastrada." : " cadastrado.") : "Alterações salvas.");
        render();
      }
    } },
      h("div", { class: "dlg-cab" }, h("h2", null, (novo ? novoRot(e) : e.nome + " nº " + numero(r))),
        h("button", { type: "button", class: "btn icone", "aria-label": "Fechar", onclick: function () { d.close(); } }, icone("fechar"))),
      corpo,
      h("div", { class: "dlg-pe" },
        !novo && e.imprimir ? h("button", { type: "button", class: "btn", onclick: function () { d.close(); imprimirRegistro(e, r); } }, icone("imprimir", 18), "Imprimir") : null,
        !novo ? h("button", { type: "button", class: "btn perigo", onclick: function () { d.close(); apagar(e, r); } }, icone("lixo", 18), "Apagar") : null,
        h("button", { type: "button", class: "btn", onclick: function () { d.close(); } }, "Cancelar"),
        h("button", { type: "submit", class: "btn primario", id: "btn-salvar" }, "Salvar")));
    d.appendChild(form);
    d.showModal();
    var primeiro = corpo.querySelector("input,select,textarea");
    if (primeiro) primeiro.focus();
  }
  function confirmar(titulo, msg, rotuloSim) {
    return new Promise(function (ok) {
      var d = dialogo("pequeno");
      var resp = false;
      d.addEventListener("close", function () { ok(resp); });
      d.appendChild(h("form", { method: "dialog" },
        h("div", { class: "dlg-cab" }, h("h2", null, titulo)),
        h("div", { class: "dlg-corpo" }, h("p", null, msg)),
        h("div", { class: "dlg-pe" }, h("button", { type: "button", class: "btn", onclick: function () { d.close(); } }, "Cancelar"),
          h("button", { type: "button", class: "btn perigo cheio", id: "confirmar-sim", onclick: function () { resp = true; d.close(); } }, rotuloSim || "Confirmar"))));
      d.showModal();
    });
  }
  function apagar(e, r) {
    confirmar("Apagar " + e.nome.toLowerCase() + "?", "“" + tituloReg(e, r) + "” será " + (e.fem ? "apagada" : "apagado") + " deste aparelho. Esta ação não pode ser desfeita (a não ser por um backup).", "Apagar").then(function (sim) {
      if (!sim) return;
      var lista = regs(e.id);
      var i = lista.indexOf(r);
      if (i >= 0) lista.splice(i, 1);
      salvar();
      toast(e.nome + (e.fem ? " apagada." : " apagado."));
      render();
    });
  }

  /* ---------- impressão ---------- */
  function cabecalhoDoc() {
    var m = marca();
    var contato = [m.telefone, m.email, m.documento].filter(Boolean).join(" · ");
    return h("div", { class: "doc-cab" }, m.logo ? h("img", { src: m.logo, alt: "" }) : null,
      h("div", null, h("h1", null, m.nome), contato ? h("div", null, contato) : null, m.endereco ? h("div", null, m.endereco) : null));
  }
  function imprimir(conteudo) {
    var area = document.getElementById("impressao");
    area.textContent = "";
    area.appendChild(conteudo);
    window.print();
  }
  function imprimirRegistro(e, r) {
    var P = e.imprimir || {};
    var m = marca();
    var doc = h("div", null, cabecalhoDoc());
    doc.appendChild(h("h2", null, (P.titulo || e.nome) + " nº " + numero(r)));
    var linhas = e.campos.filter(function (c) { return c.tipo !== "itens" && (P.campos ? P.campos.indexOf(c.id) >= 0 : true) && texto(c, r) !== ""; });
    doc.appendChild(h("table", null, h("tbody", null, linhas.map(function (c) { return h("tr", null, h("th", { style: "width:32%" }, c.rotulo), h("td", null, texto(c, r))); }))));
    e.campos.filter(function (c) { return c.tipo === "itens"; }).forEach(function (c) {
      var it = r[c.id] || [];
      if (!it.length) return;
      doc.appendChild(h("h2", null, c.rotulo));
      doc.appendChild(h("table", null, h("thead", null, h("tr", null, h("th", null, c.colDesc || "Descrição"), h("th", { class: "num" }, "Qtd."), h("th", { class: "num" }, "Valor unit."), h("th", { class: "num" }, "Total"))),
        h("tbody", null, it.map(function (x) { return h("tr", null, h("td", null, x.d), h("td", { class: "num" }, fNum.format(x.q)), h("td", { class: "num" }, moeda(x.v)), h("td", { class: "num" }, moeda(x.q * x.v))); }))));
      doc.appendChild(h("div", { class: "total" }, "Total: " + moeda(totalItens(it))));
    });
    if (P.texto) doc.appendChild(h("p", { class: "rodape-doc" }, P.texto));
    if (m.rodape) doc.appendChild(h("p", { class: "rodape-doc" }, m.rodape));
    doc.appendChild(h("p", { class: "rodape-doc" }, "Emitido em " + dataBR(hoje())));
    if (P.assinaturas && P.assinaturas.length) doc.appendChild(h("div", { class: "assin" }, P.assinaturas.map(function (a) { return h("div", null, a); })));
    imprimir(doc);
  }

  /* ---------- relatórios ---------- */
  var PERIODOS = [["mes", "Este mês"], ["mesPassado", "Mês passado"], ["3meses", "Últimos 3 meses"], ["ano", "Este ano"], ["tudo", "Tudo"]];
  function telaRelatorios() {
    var R = C.relatorios;
    main.appendChild(cabeca("Relatórios"));
    var selR = h("select", { id: "rel-escolha", "aria-label": "Relatório", onchange: function () { ui.relatorio = +selR.value; desenhar(); } }, R.map(function (r, i) { return h("option", { value: String(i), selected: ui.relatorio === i }, r.titulo); }));
    var selP = h("select", { id: "rel-periodo", "aria-label": "Período", onchange: function () { ui.periodoRel = selP.value; desenhar(); } }, PERIODOS.map(function (p) { return h("option", { value: p[0], selected: ui.periodoRel === p[0] }, p[1]); }));
    var saida = h("div");
    var conteudoAtual = null;
    main.appendChild(h("div", { class: "ferramentas" }, selR, selP,
      h("button", { class: "btn", id: "rel-csv", onclick: function () { if (conteudoAtual) exportarRelatorio(conteudoAtual.g, conteudoAtual.dados); } }, icone("baixar", 18), "CSV"),
      h("button", { class: "btn", id: "rel-imprimir", onclick: function () {
        if (!conteudoAtual) return;
        var doc = h("div", null, cabecalhoDoc(), h("h2", null, conteudoAtual.g.titulo + " · " + PERIODOS.find(function (p) { return p[0] === ui.periodoRel; })[1]), conteudoAtual.no.cloneNode(true));
        imprimir(doc);
      } }, icone("imprimir", 18), "Imprimir")));
    main.appendChild(saida);
    function desenhar() {
      saida.textContent = "";
      var g = R[ui.relatorio] || R[0];
      var dados = agrupar(g, ENT[g.ent].periodo || g.data ? ui.periodoRel : "tudo");
      var e = ENT[g.ent];
      var rotGrupo = g.por === "mes" ? "Mês" : g.por === "dsem" ? "Dia da semana" : (e.mapa[g.por] ? e.mapa[g.por].rotulo : "Grupo");
      var tabela = h("table", { class: "tabela" },
        h("thead", null, h("tr", null, h("th", null, rotGrupo), h("th", { class: "num" }, "Quantidade"), g.somar || g.saldo ? h("th", { class: "num" }, g.rotuloValor || "Valor") : null)),
        h("tbody", null, dados.linhas.map(function (l) {
          return h("tr", null, h("td", { "data-rotulo": rotGrupo }, l.rotulo), h("td", { class: "num", "data-rotulo": "Quantidade" }, String(l.qtd)), g.somar || g.saldo ? h("td", { class: "num", "data-rotulo": g.rotuloValor || "Valor" }, fmtValor(l.total, dados.moeda)) : null);
        })),
        h("tfoot", null, h("tr", null, h("td", null, "Total"), h("td", { class: "num" }, String(dados.qtd)), g.somar || g.saldo ? h("td", { class: "num" }, fmtValor(dados.total, dados.moeda)) : null)));
      var no = h("div", null, h("section", { class: "cartao", style: "margin-bottom:14px" }, h("h2", null, g.titulo), grafico(g, dados)), dados.linhas.length ? h("div", { class: "tabela-wrap" }, tabela) : null);
      saida.appendChild(no);
      conteudoAtual = { g: g, dados: dados, no: no };
    }
    desenhar();
  }

  /* ---------- CSV ---------- */
  function celulaCsv(v) {
    var t = String(v === null || v === undefined ? "" : v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // evita fórmula ao abrir no Excel
    return /[";\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function valorCsv(c, r) {
    var v = r[c.id];
    if (c.tipo === "itens") return (v || []).map(function (i) { return [i.d, fNum.format(i.q), fNum.format(i.v)].join(" | "); }).join(" ; ");
    if (c.tipo === "moeda" || c.tipo === "numero") return v === "" ? "" : String(v).replace(".", ",");
    if (c.tipo === "calc") return String(Math.round(valorNum(c, r) * 100) / 100).replace(".", ",");
    return texto(c, r);
  }
  function exportarCSV(e, lista) {
    var cols = e.campos;
    var linhas = [["Nº"].concat(cols.map(function (c) { return c.rotulo; })).map(celulaCsv).join(";")];
    lista.forEach(function (r) { linhas.push([numero(r)].concat(cols.map(function (c) { return valorCsv(c, r); })).map(celulaCsv).join(";")); });
    baixar(slug(marca().nome) + "-" + e.id + "-" + hoje() + ".csv", "﻿" + linhas.join("\r\n"), "text/csv;charset=utf-8");
    toast("CSV de " + e.plural.toLowerCase() + " baixado.");
  }
  function exportarRelatorio(g, dados) {
    var linhas = [["Grupo", "Quantidade", "Valor"].join(";")];
    dados.linhas.forEach(function (l) { linhas.push([celulaCsv(l.rotulo), l.qtd, String(Math.round(l.total * 100) / 100).replace(".", ",")].join(";")); });
    baixar(slug(g.titulo) + "-" + hoje() + ".csv", "﻿" + linhas.join("\r\n"), "text/csv;charset=utf-8");
  }
  function lerCsv(txt) {
    txt = txt.replace(/^﻿/, "");
    var sep = (txt.split("\n")[0].match(/;/g) || []).length >= (txt.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
    var linhas = [], linha = [], campo = "", aspas = false;
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (aspas) {
        if (ch === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else aspas = false; }
        else campo += ch;
      } else if (ch === '"') aspas = true;
      else if (ch === sep) { linha.push(campo); campo = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && txt[i + 1] === "\n") i++;
        linha.push(campo); campo = "";
        if (linha.some(function (x) { return x !== ""; })) linhas.push(linha);
        linha = [];
      } else campo += ch;
    }
    linha.push(campo);
    if (linha.some(function (x) { return x !== ""; })) linhas.push(linha);
    return linhas;
  }
  function importarCSV(e, arq) {
    if (arq.size > 5e6) { toast("Arquivo grande demais (máximo 5 MB)."); return; }
    lerArquivo(arq).then(function (txt) {
      var L = lerCsv(txt);
      if (L.length < 2) { toast("CSV vazio ou sem cabeçalho."); return; }
      var cab = L[0].map(function (x) { return semAcento(x.trim()); });
      var mapa = cab.map(function (t) { return e.campos.find(function (c) { return semAcento(c.rotulo) === t || c.id.toLowerCase() === t; }) || null; });
      if (!mapa.some(Boolean)) { toast("Nenhuma coluna do CSV corresponde aos campos de " + e.plural.toLowerCase() + "."); return; }
      var novos = 0;
      L.slice(1).forEach(function (cel) {
        var r = {};
        mapa.forEach(function (c, i) {
          if (!c || c.tipo === "calc") return;
          var v = (cel[i] || "").trim().replace(/^'(?=[=+\-@])/, "");
          if (c.tipo === "data" && /^\d{2}\/\d{2}\/\d{4}$/.test(v)) v = v.split("/").reverse().join("-");
          else if (c.tipo === "ref") {
            var alvo = regs(c.ref).find(function (x) { return semAcento(x[ENT[c.ref].titulo] || "") === semAcento(v); });
            v = alvo ? alvo._id : "";
          } else if (c.tipo === "itens") {
            v = v ? v.split(" ; ").map(function (p) { var q = p.split(" | "); return { d: q[0], q: numBR(q[1]) || 1, v: numBR(q[2]) || 0 }; }) : [];
          }
          r[c.id] = v;
        });
        var limpo = limparRegistro(e, r);
        if (!limpo) return;
        limpo._id = novoId();
        estado.seq[e.id] = (estado.seq[e.id] || 0) + 1;
        limpo._n = estado.seq[e.id];
        regs(e.id).push(limpo);
        novos++;
      });
      salvar();
      toast(novos + " registros importados do CSV.");
      render();
    }).catch(function () { toast("Não consegui ler o arquivo."); });
  }

  /* ---------- backup JSON ---------- */
  function exportarJSON() {
    var pacote = { app: "sistemas-prontos", sistema: C.id, versao: VERSAO, exportadoEm: new Date().toISOString(), marca: estado.marca, seq: estado.seq, dados: estado.dados };
    baixar("backup-" + slug(marca().nome) + "-" + hoje() + ".json", JSON.stringify(pacote, null, 1), "application/json");
    estado.prefs.ultimoBackup = new Date().toISOString();
    salvar();
    toast("Backup baixado. Guarde o arquivo em local seguro.");
  }
  function importarJSON(arq) {
    if (arq.size > 25e6) { toast("Arquivo grande demais."); return; }
    lerArquivo(arq).then(function (txt) {
      var p;
      try { p = JSON.parse(txt); } catch (e) { toast("Arquivo inválido: não é um backup JSON."); return; }
      if (!p || p.app !== "sistemas-prontos" || !p.dados || typeof p.dados !== "object") { toast("Este arquivo não é um backup deste sistema."); return; }
      var outro = p.sistema !== C.id;
      confirmar("Restaurar backup?", (outro ? "Atenção: o backup é de outro sistema (" + String(p.sistema).slice(0, 40) + "); só os cadastros com o mesmo nome entram. " : "") + "Os dados atuais deste aparelho serão substituídos pelos do arquivo.", "Restaurar").then(function (sim) {
        if (!sim) return;
        var prefs = estado.prefs;
        estado = normalizarEstado({ dados: p.dados, seq: p.seq, marca: p.marca, prefs: prefs });
        if (salvar()) {
          aplicarTema();
          atualizarTopo();
          toast("Backup restaurado: " + totalRegistros() + " registros.");
          render();
        }
      });
    }).catch(function () { toast("Não consegui ler o arquivo."); });
  }

  /* ---------- dados de exemplo ---------- */
  function prng(seed) {
    var a = 0;
    for (var i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0;
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  var NOMES = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Fábio", "Gabriela", "Heitor", "Isabela", "João", "Larissa", "Marcos", "Natália", "Otávio", "Paula", "Rafael", "Sabrina", "Tiago", "Vanessa", "Wagner", "Yasmin", "Lucas", "Camila", "Renato"];
  var SOBRE = ["A.", "B.", "C.", "D.", "F.", "G.", "L.", "M.", "N.", "P.", "R.", "S.", "T.", "V."];
  function gerarExemplos() {
    var rnd = prng(C.id);
    function pega(a) { return a[Math.floor(rnd() * a.length)]; }
    function entre(a, b) { return a + rnd() * (b - a); }
    var hj = hoje();
    var dados = {}, seq = {};
    C.entidades.forEach(function (e) {
      var n = e.exN || 8;
      var lista = [];
      for (var i = 0; i < n; i++) {
        var r = { _id: novoId() + i, _n: i + 1 };
        e.campos.forEach(function (c) {
          if (c.tipo === "calc") return;
          var ex = c.ex;
          if (c.exFixo) { r[c.id] = c.exFixo[i % c.exFixo.length]; return; }
          switch (c.tipo) {
            case "texto":
              if (ex) r[c.id] = c.exSeq ? ex[i % ex.length] : pega(ex);
              else if (/nome|cliente|aluno|paciente|respons|contato|membro|morador|funcion|tutor|motorista|hospede|comprador|dono|titular|locat|inquil|propriet|corretor|tecnico|vendedor|lider|participante|convidado|doador|voluntario|professor|instrutor|segurado|noivo|leitor|solicitante|atendente/.test(c.id)) r[c.id] = NOMES[(i * 7 + e.id.length) % NOMES.length] + " " + pega(SOBRE);
              else r[c.id] = c.rotulo + " " + (i + 1);
              break;
            case "longo": r[c.id] = ex ? pega(ex) : ""; break;
            case "numero": { var f = c.faixa || [1, 20]; var v = entre(f[0], f[1]); r[c.id] = c.inteiro === false ? Math.round(v * 10) / 10 : Math.round(v); break; }
            case "moeda": { var fm = c.faixa || [30, 500]; var vm = entre(fm[0], fm[1]); r[c.id] = vm > 100 ? Math.round(vm / 5) * 5 : Math.round(vm); break; }
            case "data": { if (c.exApos && r[c.exApos[0]]) { r[c.id] = somaDias(r[c.exApos[0]], Math.round(entre(c.exApos[1], c.exApos[2]))); break; } var dd = c.exDias || [-25, 20]; r[c.id] = c.exHoje && rnd() < c.exHoje ? hj : somaDias(hj, Math.round(entre(dd[0], dd[1]))); break; }
            case "hora": r[c.id] = ex ? pega(ex) : pad(8 + Math.floor(rnd() * 10)) + ":" + (rnd() < 0.5 ? "00" : "30"); break;
            case "tel": r[c.id] = "(00) 9" + String(1000 + Math.floor(rnd() * 8999)) + "-" + String(1000 + Math.floor(rnd() * 8999)); break;
            case "email": r[c.id] = semAcento(NOMES[(i * 7 + e.id.length) % NOMES.length]) + (i + 1) + "@example.com"; break;
            case "sel": r[c.id] = c.exPeso ? (function () { var x = rnd(), acc = 0; for (var k = 0; k < c.opcoes.length; k++) { acc += c.exPeso[k] || 0; if (x < acc) return c.opcoes[k]; } return c.opcoes[c.opcoes.length - 1]; })() : pega(c.opcoes); break;
            case "simnao": r[c.id] = rnd() < (c.exProb === undefined ? 0.5 : c.exProb); break;
            case "ref": { var alvo = dados[c.ref] || []; r[c.id] = alvo.length ? pega(alvo)._id : ""; break; }
            case "itens": {
              var q = 1 + Math.floor(rnd() * (c.exMax || 3));
              var usados = {}, it = [];
              for (var k = 0; k < q && ex; k++) { var x = pega(ex); if (usados[x[0]]) continue; usados[x[0]] = 1; it.push({ d: x[0], q: x[2] || 1 + Math.floor(rnd() * (c.exQtd || 2)), v: x[1] }); }
              r[c.id] = it;
              break;
            }
            default: r[c.id] = ex ? pega(ex) : "";
          }
        });
        if (e.exAjuste) e.exAjuste.forEach(function (aj) { if ((Array.isArray(aj.se[0]) ? aj.se : [aj.se]).every(function (cd) { return confere(e, r, cd); })) r[aj.campo] = aj.valor === "hoje" ? hj : Array.isArray(aj.valor) ? pega(aj.valor) : aj.valor; });
        lista.push(limparRegistro(e, r));
      }
      dados[e.id] = lista;
      seq[e.id] = n;
    });
    return { dados: dados, seq: seq };
  }
  function carregarExemplos() {
    var vai = totalRegistros() ? confirmar("Carregar exemplos?", "Os dados de exemplo substituem os dados atuais deste aparelho.", "Carregar") : Promise.resolve(true);
    vai.then(function (sim) {
      if (!sim) return;
      var g = gerarExemplos();
      estado.dados = g.dados;
      estado.seq = g.seq;
      estado.prefs.ultimoBackup = estado.prefs.ultimoBackup || new Date().toISOString();
      salvar();
      toast("Dados de exemplo carregados.");
      render();
    });
  }

  /* ---------- pacote com a marca (ZIP gerado no navegador) ---------- */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xffffffff; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zip(arquivos) {
    var partes = [], central = [], ofs = 0, enc = new TextEncoder();
    arquivos.forEach(function (a) {
      var nome = enc.encode(a.nome), dados = a.dados, crc = crc32(dados);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 0x5921, true); lh.setUint32(14, crc, true); lh.setUint32(18, dados.length, true); lh.setUint32(22, dados.length, true);
      lh.setUint16(26, nome.length, true); lh.setUint16(28, 0, true);
      partes.push(new Uint8Array(lh.buffer), nome, dados);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true); ch.setUint16(14, 0x5921, true); ch.setUint32(16, crc, true); ch.setUint32(20, dados.length, true); ch.setUint32(24, dados.length, true);
      ch.setUint16(28, nome.length, true); ch.setUint32(42, ofs, true);
      central.push(new Uint8Array(ch.buffer), nome);
      ofs += 30 + nome.length + dados.length;
    });
    var tamC = central.reduce(function (a, p) { return a + p.length; }, 0);
    var fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true); fim.setUint32(12, tamC, true); fim.setUint32(16, ofs, true);
    return new Blob(partes.concat(central, [new Uint8Array(fim.buffer)]), { type: "application/zip" });
  }
  function iconePng(tam, m) {
    return new Promise(function (ok) {
      var cv = document.createElement("canvas"); cv.width = cv.height = tam;
      var g = cv.getContext("2d");
      function fim() { cv.toBlob(function (b) { b.arrayBuffer().then(function (ab) { ok(new Uint8Array(ab)); }); }, "image/png"); }
      if (m.logo) {
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, tam, tam);
        var img = new Image();
        img.onload = function () { var p = tam * 0.12, l = tam - 2 * p, esc = Math.min(l / img.width, l / img.height); var w = img.width * esc, hh = img.height * esc; g.drawImage(img, (tam - w) / 2, (tam - hh) / 2, w, hh); fim(); };
        img.onerror = fim;
        img.src = m.logo;
      } else {
        g.fillStyle = m.cor; g.fillRect(0, 0, tam, tam);
        g.fillStyle = luminancia(m.cor) > 0.36 ? "#111111" : "#ffffff";
        g.font = "800 " + Math.round(tam * 0.42) + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(m.nome.split(" ").filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join("").toUpperCase(), tam / 2, tam / 2 + tam * 0.02);
        fim();
      }
    });
  }
  function escHtml(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function gerarPacote() {
    if (!/^https?:$/.test(location.protocol)) {
      toast("Para gerar o pacote, abra o sistema pelo endereço publicado ou por um servidor local (veja o guia).");
      return;
    }
    var m = marca();
    var enc = new TextEncoder();
    var pasta = slug(m.nome) + "/";
    var cfg = JSON.parse(JSON.stringify(C));
    C.entidades.forEach(function (e, i) { cfg.entidades[i].campos.forEach(function (c) { delete c.ent; }); delete cfg.entidades[i].mapa; });
    cfg.marca = { nome: m.nome, sub: m.sub, cor: m.cor, telefone: m.telefone, email: m.email, endereco: m.endereco, documento: m.documento, rodape: m.rodape };
    if (m.logo) cfg.marca.logo = m.logo;
    var manifest = { name: m.nome, short_name: m.nome.slice(0, 24), description: C.descricao || "", start_url: "./index.html", scope: "./", display: "standalone", background_color: "#f4f6fa", theme_color: m.cor, lang: "pt-BR",
      icons: [{ src: "icone-192.png", sizes: "192x192", type: "image/png" }, { src: "icone-512.png", sizes: "512x512", type: "image/png" }, { src: "icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
    toast("Gerando o pacote...");
    Promise.all(["index.html", "app.js", "app.css", "sw.js"].map(function (f) { return fetch(f, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(f); return r.text(); }); }))
      .then(function (t) {
        var index = t[0].replace(/<title>[^<]*<\/title>/, "<title>" + escHtml(m.nome) + "</title>").replace(/(<meta name="theme-color" content=")[^"]*/, "$1" + m.cor);
        var sw = t[3].replace(/var CACHE = "[^"]*"/, 'var CACHE = "' + slug(m.nome) + "-" + Date.now().toString(36) + '"');
        return Promise.all([iconePng(192, m), iconePng(512, m), iconePng(64, m)]).then(function (ic) {
          var arquivos = [
            { nome: pasta + "index.html", dados: enc.encode(index) },
            { nome: pasta + "app.js", dados: enc.encode(t[1]) },
            { nome: pasta + "app.css", dados: enc.encode(t[2]) },
            { nome: pasta + "sw.js", dados: enc.encode(sw) },
            { nome: pasta + "config.js", dados: enc.encode("window.ZB_CONFIG = " + JSON.stringify(cfg) + ";\n") },
            { nome: pasta + "manifest.webmanifest", dados: enc.encode(JSON.stringify(manifest, null, 2)) },
            { nome: pasta + "icone-192.png", dados: ic[0] },
            { nome: pasta + "icone-512.png", dados: ic[1] },
            { nome: pasta + "favicon.png", dados: ic[2] },
            { nome: pasta + "LEIA-ME.txt", dados: enc.encode(m.nome + "\r\n\r\nAbra o index.html no navegador ou publique esta pasta (GitHub Pages, Netlify ou Cloudflare Pages).\r\nOs dados ficam no aparelho de quem usa: faça backup em Marca e backup.\r\n") },
          ];
          baixar(slug(m.nome) + ".zip", zip(arquivos));
          toast("Pacote com a marca baixado.");
        });
      })
      .catch(function () { toast("Não consegui ler os arquivos do sistema para montar o pacote."); });
  }

  /* ---------- configurações ---------- */
  function telaConfig() {
    var m = marca();
    main.appendChild(cabeca("Marca e backup"));
    var nome = h("input", { id: "marca-nome", maxlength: "80", value: estado.marca.nome || "" , placeholder: C.nome });
    var sub = h("input", { id: "marca-sub", maxlength: "80", value: estado.marca.sub || "", placeholder: C.titulo || "" });
    var cor = h("input", { id: "marca-cor", type: "color", value: m.cor });
    var tel = h("input", { id: "marca-telefone", type: "tel", maxlength: "80", value: estado.marca.telefone || "" });
    var email = h("input", { id: "marca-email", type: "email", maxlength: "80", value: estado.marca.email || "" });
    var doc = h("input", { id: "marca-documento", maxlength: "80", value: estado.marca.documento || "", placeholder: "CPF ou CNPJ (opcional)" });
    var end = h("input", { id: "marca-endereco", maxlength: "300", value: estado.marca.endereco || "" });
    var rod = h("textarea", { id: "marca-rodape", maxlength: "300", value: estado.marca.rodape || "", placeholder: "Ex.: Orçamento válido por 7 dias. Pix na chave do telefone." });
    var prev = h("img", { class: "logo-prev", alt: "Logo atual", src: m.logo || null, hidden: !m.logo });
    var logoNovo = estado.marca.logo || "";
    var arqLogo = h("input", { type: "file", id: "marca-logo", accept: "image/png,image/jpeg,image/webp", onchange: function () {
      var f = arqLogo.files[0];
      if (!f) return;
      if (f.size > 8e6) { toast("Imagem grande demais (máximo 8 MB)."); return; }
      var url = URL.createObjectURL(f);
      var img = new Image();
      img.onload = function () {
        var esc = Math.min(1, 256 / Math.max(img.width, img.height));
        var cv = document.createElement("canvas"); cv.width = Math.round(img.width * esc); cv.height = Math.round(img.height * esc);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        logoNovo = cv.toDataURL("image/png");
        prev.src = logoNovo; prev.hidden = false;
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { toast("Não consegui abrir essa imagem."); URL.revokeObjectURL(url); };
      img.src = url;
    } });
    var cartaoMarca = h("section", { class: "cartao" }, h("h2", null, "Sua marca"),
      h("div", { class: "linha-campos" },
        h("label", { class: "campo" }, h("span", null, "Nome do negócio ou do sistema"), nome),
        h("label", { class: "campo" }, h("span", null, "Frase abaixo do nome"), sub),
        h("div", { style: "display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap" },
          h("label", { class: "campo" }, h("span", null, "Cor principal"), cor),
          h("label", { class: "campo", style: "flex:1;min-width:200px" }, h("span", null, "Logo (PNG, JPG ou WebP)"), arqLogo), prev,
          h("button", { class: "btn peq", type: "button", onclick: function () { logoNovo = ""; prev.hidden = true; arqLogo.value = ""; } }, "Tirar logo")),
        h("label", { class: "campo" }, h("span", null, "Telefone ou WhatsApp (sai nos documentos)"), tel),
        h("label", { class: "campo" }, h("span", null, "E-mail"), email),
        h("label", { class: "campo" }, h("span", null, "Documento"), doc),
        h("label", { class: "campo" }, h("span", null, "Endereço"), end),
        h("label", { class: "campo" }, h("span", null, "Texto no fim dos documentos impressos"), rod)),
      h("div", { class: "acoes" }, h("button", { class: "btn primario", id: "marca-salvar", onclick: function () {
        estado.marca = limparMarca({ nome: nome.value, sub: sub.value, cor: cor.value, telefone: tel.value, email: email.value, documento: doc.value, endereco: end.value, rodape: rod.value, logo: logoNovo });
        if (salvar()) { aplicarTema(); atualizarTopo(); toast("Marca salva."); }
      } }, "Salvar marca"),
        h("button", { class: "btn", id: "btn-pacote", onclick: gerarPacote }, icone("baixar", 18), "Baixar pacote com esta marca")),
      h("p", { class: "ajuda" }, "O pacote é uma cópia do sistema com o nome, a cor e o logo desta tela já aplicados, pronta para publicar e entregar ao seu cliente. Os dados não vão junto."));
    var arqJson = h("input", { type: "file", id: "arquivo-json", accept: ".json,application/json", hidden: true, onchange: function () { if (arqJson.files[0]) importarJSON(arqJson.files[0]); arqJson.value = ""; } });
    var ult = estado.prefs.ultimoBackup;
    var cartaoBackup = h("section", { class: "cartao" }, h("h2", null, "Backup dos dados"),
      h("p", null, "Os dados ficam salvos só neste aparelho, neste navegador. Para não perder nada (celular trocado, navegador limpo), baixe um backup com frequência e guarde no seu e-mail ou na nuvem."),
      h("p", { class: "ajuda" }, ult ? "Último backup: " + dataBR(ult.slice(0, 10)) : "Nenhum backup feito ainda."),
      h("div", { class: "acoes" },
        h("button", { class: "btn primario", id: "btn-exportar-json", onclick: exportarJSON }, icone("baixar", 18), "Baixar backup (JSON)"),
        h("button", { class: "btn", id: "btn-importar-json", onclick: function () { arqJson.click(); } }, icone("subir", 18), "Restaurar backup"), arqJson),
      h("p", { class: "ajuda" }, "Cada cadastro também exporta e importa planilha (CSV) pela própria tela."));
    var cartaoDados = h("section", { class: "cartao" }, h("h2", null, "Dados de exemplo e limpeza"),
      h("p", null, "Use os exemplos para conhecer o sistema ou para demonstrar ao cliente. Antes de começar de verdade, apague tudo."),
      h("div", { class: "acoes" },
        h("button", { class: "btn", id: "btn-exemplos", onclick: carregarExemplos }, "Carregar dados de exemplo"),
        h("button", { class: "btn perigo", id: "btn-apagar-tudo", onclick: function () {
          confirmar("Apagar todos os dados?", "Todos os cadastros deste sistema serão apagados deste aparelho. A marca fica. Faça um backup antes se quiser guardar.", "Apagar tudo").then(function (sim) {
            if (!sim) return;
            estado.dados = {}; estado.seq = {};
            C.entidades.forEach(function (e) { estado.dados[e.id] = []; });
            salvar(); toast("Dados apagados."); render();
          });
        } }, icone("lixo", 18), "Apagar todos os dados")));
    var instalar = h("section", { class: "cartao" }, h("h2", null, "Instalar no celular ou no computador"),
      h("p", null, "Com o sistema publicado num endereço https, abra no navegador do celular e toque em “Adicionar à tela inicial” (no iPhone, pelo botão Compartilhar). Ele abre como aplicativo e funciona sem internet."),
      promptInstalar ? h("button", { class: "btn primario", onclick: function () { promptInstalar.prompt(); promptInstalar = null; } }, "Instalar agora") : null,
      h("p", { class: "ajuda" }, "Versão do motor: " + VERSAO + " · " + C.nome));
    main.appendChild(h("div", { class: "config" }, cartaoMarca, h("div", { style: "display:grid;gap:14px;align-content:start" }, cartaoBackup, cartaoDados, instalar)));
  }

  /* ---------- início ---------- */
  aplicarTema();
  montar();
  window.addEventListener("hashchange", render);
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (!estado.prefs.tema) { aplicarTema(); atualizarTopo(); } });
  render();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").catch(function () { /* sem offline, segue normal */ });
  }
  window.ZB = { versao: VERSAO, gerarExemplos: gerarExemplos, estado: function () { return estado; } };
})();
