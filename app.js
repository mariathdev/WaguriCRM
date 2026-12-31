const stages = ["Contato", "Qualificação", "Proposta", "Ganho"];
const views = ["Funil de vendas", "Acompanhamento"];
const money = (value) =>
  Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
const seed = [
  ["Estúdio Horizonte", 8500, 0, 0, "Confirmar o escopo do novo site."],
  ["Café do Cais", 3200, 0, 1, "Apresentar o cardápio digital."],
  ["Casa Pitanga", 4900, 0, 3, "Agendar conversa com a equipe."],
  ["Oficina Norte", 12000, 1, 0, "Mapear o fluxo de pedidos."],
  ["Editora Orla", 6800, 1, 2, "Revisar o catálogo com a editora."],
  ["Ateliê do Vale", 15400, 2, 1, "Enviar a revisão do orçamento."],
  ["Pousada Ipê", 7200, 2, 4, "Apresentar o protótipo das reservas."],
  ["Grão & Mar", 9600, 3, 0, "Marcar reunião de início."],
  ["Clínica Alameda", 11800, 3, 2, "Organizar os acessos do projeto."],
];
const filters = ["Todas", "Em aberto", "Ganhas"];
function render(rows) {
  rows = rows.filter(
    (r) => !filter || (filter === 1 ? r.stage !== 3 : r.stage === 3),
  );
  const total = (group) =>
    money(group.reduce((sum, r) => sum + Number(r.extra), 0));
  $("#summary").textContent = rows.length + " em exibição · " + total(rows);
  if (view === 1) {
    rows.sort((a, b) => a.day.localeCompare(b.day));
    return list(
      rows,
      (r) =>
        "<span>" +
        dateLabel(r.day) +
        "</span><strong>" +
        esc(r.subject) +
        "<small>" +
        esc(r.notes || "Sem próxima ação") +
        "</small></strong>" +
        status(r.stage) +
        "<span>" +
        money(r.extra) +
        "</span>",
    );
  }
  const board = el("div", "board");
  stages.forEach((name, i) => {
    if ((filter === 1 && i === 3) || (filter === 2 && i !== 3)) return;
    const group = rows.filter((r) => r.stage === i);
    const lane = el("div", "lane");
    lane.innerHTML =
      '<div class="laneTitle">' +
      status(i) +
      "<small>" +
      group.length +
      "</small></div><p>" +
      total(group) +
      "</p>";
    for (const r of group) {
      const card = el("button", "card");
      card.innerHTML =
        "<strong>" +
        esc(r.subject) +
        "</strong><div>" +
        money(r.extra) +
        "</div><p>" +
        esc(r.notes || "Sem próxima ação") +
        "</p><small>" +
        icon("date") +
        dateLabel(r.day) +
        "</small>";
      card.onclick = () => edit(r);
      card.draggable = true;
      card.ondragstart = (e) =>
        e.dataTransfer.setData("text/plain", String(items.indexOf(r)));
      lane.append(card);
    }
    lane.ondragover = (e) => e.preventDefault();
    lane.ondrop = (e) => {
      e.preventDefault();
      const index = e.dataTransfer.getData("text/plain");
      if (/^\d+$/.test(index) && items[index]) {
        items[index].stage = i;
        draw();
      }
    };
    const add = el("button", "inline");
    add.textContent = "＋ Adicionar";
    add.onclick = () => edit(null, i);
    lane.append(add);
    board.append(lane);
  });
  box.append(board);
}
const $ = (s) => document.querySelector(s);
const box = $("#workspace"),
  modal = $("dialog"),
  form = $("form");
const el = (tag, cls = "") => {
  const node = document.createElement(tag);
  node.className = cls;
  return node;
};
const esc = (text) => {
  const node = el("span");
  node.textContent = text;
  return node.innerHTML;
};
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
const dateLabel = (day) =>
  new Date(day + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    ...(day.slice(0, 4) !== String(new Date().getFullYear())
      ? { year: "numeric" }
      : {}),
  });
const status = (i) =>
  '<span class="status s' + i + '">' + stages[i] + "</span>";
function icon(name) {
  const paths = {
    date: "M4 5h16v15H4z M4 10h16M8 3v4M16 3v4",
    grid: "M3 4h18v16H3zM9 4v16M15 4v16",
    list: "M4 6h1m3 0h12M4 12h1m3 0h12M4 18h1m3 0h12",
    theme: "M12 3a9 9 0 1 0 .01 0M12 3v18A9 9 0 0 0 12 3",
  };
  return (
    '<svg width="16" height="16" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[name] +
    '"/></svg>'
  );
}
const items = seed.map(([subject, extra, stage, offset, notes]) => {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  return { subject, extra, stage, day: iso(day), notes };
});
let view = 0,
  filter = 0,
  editing = null;
function list(rows, template) {
  const group = el("div", "rows");
  if (!rows.length) group.textContent = "Nenhum resultado. Tente outro filtro.";
  for (const r of rows) {
    const row = el("button", "row");
    row.innerHTML = template(r);
    row.onclick = () => edit(r);
    group.append(row);
  }
  box.append(group);
}
function draw() {
  $("h1").textContent = views[view];
  document
    .querySelectorAll("nav button")
    .forEach((btn, i) => btn.setAttribute("aria-pressed", String(view === i)));
  document
    .querySelectorAll("#filters button")
    .forEach((btn, i) =>
      btn.setAttribute("aria-pressed", String(filter === i)),
    );
  const normalize = (s) =>
    s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = normalize($("input[type=search]").value.trim());
  box.replaceChildren();
  render(items.filter((r) => normalize(r.subject).includes(q)));
}
views.forEach((name, i) => {
  const btn = el("button");
  btn.innerHTML = icon(i ? "date" : "grid") + name;
  btn.onclick = () => {
    view = i;
    draw();
  };
  $("nav").append(btn);
});
filters.forEach((name, i) => {
  const btn = el("button");
  btn.textContent = name;
  btn.onclick = () => {
    filter = i;
    draw();
  };
  $("#filters").append(btn);
});
stages.forEach((name, i) => form.elements.stage.add(new Option(name, i)));
function edit(row = null, stage = 0, day = iso(new Date())) {
  editing = row;
  form.reset();
  $("#title").textContent = row
    ? "Editar detalhes"
    : $("#add").textContent.slice(2);
  for (const [key, value] of Object.entries(row || { stage, day }))
    form.elements[key].value = value;
  modal.showModal();
}
$("#add").onclick = () => edit();
$("#cancel").onclick = () => modal.close();
form.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.stage = Number(data.stage);
  if (editing) Object.assign(editing, data);
  else items.unshift(data);

  filter = 0;
  $("input[type=search]").value = "";
  modal.close();
  draw();
};
function theme() {
  $("#theme").innerHTML =
    icon("theme") +
    (document.body.classList.contains("dark") ? "Modo claro" : "Modo escuro");
}
$("#theme").onclick = () => {
  document.body.classList.toggle("dark");
  theme();
};
theme();
draw();
