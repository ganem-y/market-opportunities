const response = await fetch("data.json", { cache: "no-store" });
if (!response.ok) throw new Error("Les données du dashboard sont indisponibles.");
const data = await response.json();
const offers = data.offers || [];

const elements = Object.fromEntries([
  "updated", "activeCount", "newWeekCount", "companyCount", "search", "company",
  "category", "market", "recentOnly", "resultCount", "reset", "offers", "offerTemplate",
].map((id) => [id, document.getElementById(id)]));

const formatDate = (value) => value ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "date inconnue";
const daysSince = (value) => value ? Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000) : Infinity;
const unique = (key) => [...new Set(offers.map((offer) => offer[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));

for (const [id, key] of [["company", "company"], ["category", "category"], ["market", "market"]]) {
  for (const value of unique(key)) elements[id].add(new Option(value, value));
}

elements.updated.textContent = `Dernier passage : ${formatDate(data.generatedAt)}`;
elements.activeCount.textContent = offers.length;
elements.newWeekCount.textContent = offers.filter((offer) => daysSince(offer.firstSeenAt) < 7).length;
elements.companyCount.textContent = new Set(offers.map((offer) => offer.company)).size;

function render() {
  const query = elements.search.value.trim().toLocaleLowerCase("fr-FR");
  const filtered = offers.filter((offer) => {
    const haystack = `${offer.company} ${offer.programme} ${offer.location} ${offer.category}`.toLocaleLowerCase("fr-FR");
    return (!query || haystack.includes(query))
      && (!elements.company.value || offer.company === elements.company.value)
      && (!elements.category.value || offer.category === elements.category.value)
      && (!elements.market.value || offer.market === elements.market.value)
      && (!elements.recentOnly.checked || daysSince(offer.firstSeenAt) < 7);
  });

  elements.resultCount.textContent = `${filtered.length} offre${filtered.length > 1 ? "s" : ""}`;
  elements.offers.replaceChildren(...filtered.map((offer) => {
    const node = elements.offerTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".company").textContent = offer.company;
    node.querySelector(".programme").textContent = offer.programme;
    node.querySelector(".category").textContent = offer.category;
    node.querySelector(".location").textContent = offer.location || offer.market;
    node.querySelector(".seen").textContent = `Détectée le ${formatDate(offer.firstSeenAt)}`;
    const freshness = node.querySelector(".freshness");
    const age = daysSince(offer.firstSeenAt);
    freshness.textContent = age <= 0 ? "Nouveau" : age + " j";
    if (age < 7) freshness.classList.add("new");
    const link = node.querySelector(".apply");
    link.href = offer.applicationUrl;
    return node;
  }));

  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Aucune offre ne correspond à ces filtres.";
    elements.offers.append(empty);
  }
}

for (const element of [elements.search, elements.company, elements.category, elements.market, elements.recentOnly]) {
  element.addEventListener("input", render);
}
elements.reset.addEventListener("click", () => {
  elements.search.value = "";
  elements.company.value = "";
  elements.category.value = "";
  elements.market.value = "";
  elements.recentOnly.checked = false;
  render();
});
render();
