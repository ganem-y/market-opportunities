const $ = id => document.getElementById(id);
const contracts = new Map([
  ["Stage / Internship", ["Stage", "stage"]],
  ["Summer Internship", ["Summer", "summer"]],
  ["Off-Cycle Internship", ["Off-cycle", "offcycle"]],
  ["Graduate Programme", ["Graduate", "graduate"]],
  ["VIE", ["VIE", "vie"]],
  ["CDI / Permanent", ["CDI", "cdi"]],
]);
const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const timestamp = new Intl.DateTimeFormat("fr-FR", {dateStyle:"medium", timeStyle:"short"});
const fold = value => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const recent = offer => Date.now() - Date.parse(offer.firstSeenAt) < 7 * 86400000;
const plural = (n, word) => n + " " + word + (n > 1 ? "s" : "");

function card(offer) {
  const node = $("offerTemplate").content.firstElementChild.cloneNode(true);
  const [label, type] = contracts.get(offer.category);
  node.dataset.type = type;
  const logo = node.querySelector(".logo");
  logo.textContent = offer.company.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  if (offer.logo) {
    const img = new Image();
    img.alt = "";
    img.onload = () => logo.replaceChildren(img);
    img.src = "logos/" + encodeURIComponent(offer.logo);
  }
  node.querySelector(".company").textContent = offer.company;
  node.querySelector(".programme").textContent = offer.programme;
  node.querySelector(".category").textContent = label;
  node.querySelector(".location").textContent = (offer.location || offer.market)
    .replace(", Ile-de-France, France", ", France").replace("La Defense", "La Défense");
  const seen = node.querySelector(".seen");
  const first = new Date(offer.firstSeenAt);
  seen.dateTime = offer.firstSeenAt;
  seen.title = "Première détection : " + timestamp.format(first);
  seen.textContent = "Détectée le " + date.format(first);
  if (Date.now() - first < 86400000) {
    seen.classList.add("fresh");
    seen.textContent = "Nouvelle · " + date.format(first);
  }
  const link = node.querySelector(".apply");
  link.href = offer.applicationUrl;
  link.setAttribute("aria-label", "Voir l’offre : " + offer.programme + " — " + offer.company);
  return node;
}

function start({ offers, generatedAt }) {
  const unique = key => [...new Set(offers.map(o => o[key]))].sort((a,b) => a.localeCompare(b,"fr"));
  for (const key of ["company", "market"]) {
    for (const value of unique(key)) $(key).add(new Option(value, value));
  }
  $("updated").textContent = "Mis à jour le " + timestamp.format(new Date(generatedAt));
  $("summary").textContent = plural(offers.length, "offre") + " · " + plural(unique("company").length, "entreprise");
  $("week").textContent = offers.filter(recent).length;
  for (const key of unique("category")) if (!contracts.has(key)) contracts.set(key, [key, "other"]);
  let category = "";
  const buttons = new Map();
  for (const [key, [label,type]] of [["", ["Tous", "all"]], ...contracts]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.type = type;
    button.append(label, document.createElement("span"));
    button.onclick = () => { category = category === key ? "" : key; render(); };
    buttons.set(key,button);
    $("contracts").append(button);
  }
  const cards = new Map(offers.map(offer => [offer, card(offer)]));
  function render() {
    const query = fold($("search").value.trim());
    const matches = offers.filter(o =>
      (!$("company").value || o.company === $("company").value)
      && (!$("market").value || o.market === $("market").value)
      && (!$("recentOnly").checked || recent(o))
      && fold([o.company, o.programme, o.location, o.category, contracts.get(o.category)[0]].join(" ")).includes(query));
    for (const [key, button] of buttons) {
      button.setAttribute("aria-pressed", key === category);
      button.lastElementChild.textContent = key ? matches.filter(o => o.category === key).length : matches.length;
    }
    const filtered = matches.filter(o => !category || o.category === category);
    $("reset").hidden = !(query || category || $("company").value || $("market").value || $("recentOnly").checked);
    $("resultCount").textContent = filtered.length ? plural(filtered.length, "offre") + " · Plus récentes en premier" : "Aucune offre pour ces filtres.";
    $("offers").replaceChildren(...filtered.map(o => cards.get(o)));
  }
  $("filters").onsubmit = event => event.preventDefault();
  $("filters").oninput = render;
  $("reset").onclick = () => { $("filters").reset(); category = ""; render(); };
  render();
}

try {
  const response = await fetch("data.json", {cache: "no-store"});
  if (!response.ok) throw new Error(response.status);
  start(await response.json());
} catch (error) {
  $("updated").textContent = "Offres indisponibles. Recharge la page.";
  console.error(error);
}
