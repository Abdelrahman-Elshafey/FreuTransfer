import type { Messages } from "./en.ts";

/** French (Switzerland). */
export const fr: Messages = {
  title: "FreuTransfer — Comparateur de coûts",
  language: "Langue",
  headline: "Qu’est-ce qui arrive vraiment ?",
  intro:
    "Vous envoyez de l’argent entre la Suisse et la zone euro ? Découvrez ce qui arrive vraiment, et combien est caché dans le taux de change.",
  form: {
    direction: "Sens",
    iPay: "Je paie",
    amountLabel: (currency) => `Montant en ${currency}`,
    compare: "Comparer",
    comparing: "Comparaison…",
    invalidAmount: (example) => `Saisissez un montant supérieur à 0, par exemple ${example}.`,
  },
  table: {
    rank: "#",
    provider: "Prestataire",
    arrives: "Montant reçu",
    fee: "Frais",
    hidden: "Caché dans le taux",
    totalCost: "Coût total",
    source: "Source",
  },
  source: {
    ruleBased: "Selon les tarifs publiés",
    manual: "Manuel",
    manualApproximate: "Manuel · approximatif",
    checked: (date, ago) => `vérifié le ${date} · ${ago}`,
    measuredAgainst: (rate, bank, day) =>
      `estimé d’après l’écart au taux moyen ${rate} (${bank}, ${day}) lors du relevé`,
  },
  rateSources: { ecb: "BCE" },
  results: {
    cheapest: "Le moins cher",
    midRate: (p) =>
      `Comparé au taux moyen du marché 1 ${p.from} = ${p.rate} ${p.to} (${p.bank}, ${p.day}) ; les taux manuels gardent leur écart au taux du jour où ils ont été relevés.`,
    midRateTooOld: (p) =>
      `Le taux de référence date du ${p.day}, il y a plus de ${p.days} jours : les nouveaux taux n'arrivent pas en ce moment, ces résultats peuvent donc être dépassés.`,
    none: "Pas encore de données vérifiées.",
    staleHeading: (days) => `Pas revérifié depuis plus de ${days} jours`,
    unavailableHeading: "Absents de cette comparaison",
    customers: "Les prix sont ceux destinés aux clients en Suisse.",
    notIncluded:
      "Non inclus : les éventuels frais de la banque du bénéficiaire pour un paiement entrant.",
  },
  unavailable: {
    no_reference_rate: "pas de taux de référence pour le jour où le taux a été relevé",
    amount_not_supported:
      "les frais dépassent ce montant, ou il est hors des limites du prestataire",
    implausible_cost: "ses données de prix semblent erronées et sont en cours de vérification",
  },
  myProvider: {
    label: "Mon prestataire",
    choose: "Choisir…",
    cheapest: (mine) => `${mine} est le moins cher pour ce montant.`,
    difference: (p) =>
      `Avec ${p.mine}, vous payez ${p.extraCost} de plus qu’avec ${p.best} (${p.lessReceived} de moins à l’arrivée) : ${p.perYear} par an si vous envoyez ce montant chaque mois.`,
  },
  chart: {
    costTitle: "Coût selon le montant",
    costSubtitle: (from, to) =>
      `Coût total par rapport au montant payé, de ${from} à ${to}. Une interruption : non disponible pour ce montant.`,
    amount: "Montant",
    notAvailable: "non disponible",
    showTable: "Afficher sous forme de tableau",
    unavailable: "Le graphique « Coût selon le montant » ne peut pas être affiché pour le moment.",
  },
  rateChart: {
    title: (from, to) => `Taux de référence : 1 ${from} en ${to}`,
    subtitle: (bank, first, last) =>
      `Taux moyen publié par la ${bank} les jours ouvrables, du ${first} au ${last}.`,
    none: "Aucun taux de référence n’est encore enregistré pour cette période.",
    day: "Jour",
    rate: "Taux",
    keyboard: "Taux de référence par jour : flèches gauche et droite",
    unavailable: "Le graphique du taux de référence ne peut pas être affiché pour le moment.",
  },
  nav: { home: "Comparaison", methodology: "Comment ça marche", privacy: "Confidentialité" },
  site: {
    rates: (bank) => `Taux de référence : ${bank} via Frankfurter`,
  },
  notFound: {
    title: "Page introuvable",
    text: "Cette adresse n’existe pas (ou plus).",
    home: "Vers la comparaison",
  },
  apiPage: {
    title: "API",
    intro:
      "Le comparateur repose sur une API HTTP. Cette page est construite à partir de sa description OpenAPI :",
    english: "Les descriptions propres à l’API sont en anglais.",
    endpoints: "Points d’accès",
    parameters: "Paramètres",
    answers: "Réponses",
    dataTypes: "Types de données",
    field: "Champ",
    type: "Type",
    required: "obligatoire",
    optional: "facultatif",
    description: "Description",
    status: "Statut",
    oneOf: "L’une de ces formes :",
    loading: "Chargement de la description de l’API…",
    unavailable:
      "La description de l’API ne peut pas être chargée pour le moment. Veuillez réessayer plus tard.",
  },
  caveats: {
    monthly_allowance: (amount) =>
      `Aucune majoration sur les premiers ${amount} changés par mois ; les changes effectués plus tôt dans le mois en sont déduits.`,
    weekend_markup: (percent) =>
      `Les changes effectués le week-end coûtent ${percent} ; le prix affiché vaut en semaine.`,
    amount_limit: (amount) => `Au maximum ${amount} par virement.`,
  },
  errors: {
    unreachable: "Le service est injoignable pour le moment. Veuillez réessayer plus tard.",
    notJson: (status) =>
      `Le service a donné une réponse inattendue (HTTP ${status}). Veuillez réessayer plus tard.`,
    http: (status) =>
      `Le service rencontre un problème (HTTP ${status}). Veuillez réessayer plus tard.`,
    invalidQuery: "La demande a été refusée. Vérifiez le montant.",
    corridorNotAvailable: "Il n’y a pas encore de taux de référence pour ces devises.",
  },
  disclaimer: "Estimations à titre indicatif, pas un conseil financier.",
};
