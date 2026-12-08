const CACHE_KEY = "adaptstock-feed-v5";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAILTO = "adaptstock@research.local";
const OPENALEX = "https://api.openalex.org/works";

/** Core top economics & finance outlets (ISSN-L / common ISSN forms). */
const TOP_JOURNAL_ISSNS = [
  "0002-8282", // AER
  "1944-7981", // AER (alt)
  "0033-5533", // QJE
  "1531-4650", // QJE
  "0012-9682", // Econometrica
  "1468-0262", // Econometrica
  "0022-3808", // JPE
  "1537-534X", // JPE
  "0034-6527", // REStud
  "1467-937X", // REStud
  "0022-1082", // JF
  "1540-6261", // JF
  "0304-405X", // JFE
  "0893-9454", // RFS
  "1465-7368", // RFS
  "1042-9573", // JFI / JFQA sometimes mapped differently
  "0022-1090", // JFQA
  "1756-6916", // JFQA
  "1945-7782", // AEJ: Applied
  "1945-7731", // AEJ: Macro
  "1945-7707", // AEJ: Micro
  "1945-7685", // AEJ: Policy
  "1945-7693", // AEJ alt
  "0898-2937", // J Monetary Economics
  "0304-3932", // J Monetary Economics alt
  "0022-1996", // J International Economics
  "0047-2727", // J Public Economics
  "0740-624X", // Review of Finance
  "1572-3097", // Review of Finance
  "1572-3089", // Review of Finance alt
  "1542-4774", // JEEA
  "1530-9140", // JEEA
];

const TOP_JOURNAL_NAME_RE =
  /american economic review|^the quarterly journal of economics|quarterly journal of economics|econometrica|journal of political economy|review of economic studies|journal of finance\b|journal of financial economics|review of financial studies|journal of financial and quantitative analysis|american economic journal|journal of the european economic association|review of finance\b|journal of monetary economics|journal of international economics|journal of public economics/i;

const QUERIES = [
  {
    id: "top-journals",
    search:
      '"climate change" firm OR "climate risk" firm OR "climate adaptation" firm OR "extreme weather" firm OR heat firm capital',
    topicBoost: { extreme: 2, maintenance: 2, macro: 1 },
    sort: "publication_date:desc",
    journalFilter: true,
    looseTopic: true,
  },
  {
    id: "adaptation",
    search: 'firm "climate change adaptation" OR "corporate adaptation" climate OR "firms adapt" climate',
    topicBoost: { extreme: 1, developing: 1 },
    sort: null,
  },
  {
    id: "adaptation-recent",
    search: '"firm-level" climate adaptation OR "firm adaptation" climate',
    topicBoost: { developing: 2, extreme: 1 },
    sort: "publication_date:desc",
  },
  {
    id: "maintenance",
    search:
      '"capital deepening" climate firm OR maintenance capital climate firm OR "capital stock" climate depreciation firm',
    topicBoost: { maintenance: 4 },
    sort: null,
  },
  {
    id: "extreme",
    search: '"extreme weather" firm investment OR hurricane firm capital OR flood firm resilience investment',
    topicBoost: { extreme: 4, maintenance: 1 },
    sort: "publication_date:desc",
  },
  {
    id: "developing",
    search: '"enterprise survey" climate firms OR "firm-level adaptation" developing',
    topicBoost: { developing: 4 },
    sort: null,
  },
];

const DATA_PATTERNS = [
  { re: /\bcompustat\b/i, label: "Compustat" },
  { re: /\borbis\b/i, label: "Orbis" },
  { re: /\bworld bank enterprise survey|wbes\b/i, label: "World Bank Enterprise Survey" },
  { re: /\bcru\b|climatic research unit/i, label: "CRU" },
  { re: /\bera[- ]?5\b/i, label: "ERA5" },
  { re: /\bnoaa\b/i, label: "NOAA" },
  { re: /\bghcn\b/i, label: "GHCN" },
  { re: /\bberkeley earth\b/i, label: "Berkeley Earth" },
  { re: /\bncep\b/i, label: "NCEP" },
  { re: /\bshepherd|noaa storm|hurricane track/i, label: "Storm track data" },
  { re: /\bproperty tax\b/i, label: "Property tax / local fiscal" },
  { re: /\bfacility[- ]level|establishment[- ]level|plant[- ]level\b/i, label: "Facility-level data" },
  { re: /\bannual reports?|10[- ]?k|sustainability report/i, label: "Firm disclosures / reports" },
  { re: /\besg\b/i, label: "ESG ratings" },
  { re: /\bpanel (of|data)|firm[- ]year panel\b/i, label: "Firm-year panel" },
  { re: /\bcensus\b/i, label: "Census / admin microdata" },
  { re: /\bsatellite|remote sensing|night[- ]?lights\b/i, label: "Satellite / remote sensing" },
  { re: /\bsurvey\b/i, label: "Survey data" },
];

const METHOD_PATTERNS = [
  { re: /\bdifference[- ]in[- ]differences|\bDID\b|\bevent study\b/i, label: "Difference-in-differences" },
  { re: /\bfixed effects?\b|\bfirm FE\b|\btwo[- ]way fixed/i, label: "Panel fixed effects" },
  { re: /\binstrumental variables?|\bIV\b|\b2SLS\b/i, label: "Instrumental variables" },
  { re: /\bstructural model|general equilibrium|quantitative model|calibrat/i, label: "Structural / GE model" },
  { re: /\breduced[- ]form\b/i, label: "Reduced form" },
  { re: /\bprobit|logit|hazard model\b/i, label: "Discrete choice / hazard" },
  { re: /\bmatching|propensity score\b/i, label: "Matching" },
  { re: /\bmachine learning|random forest|lasso\b/i, label: "Machine learning" },
  { re: /\bsurvey of the literature|literature review|we survey\b/i, label: "Literature survey" },
  { re: /\bresponse function|dose[- ]response\b/i, label: "Response function" },
  { re: /\bpanel data\b/i, label: "Panel estimation" },
];

const TOPIC_RULES = {
  maintenance:
    /maintenance|depreciation|capital stock|capital deepening|capex|pp&e|physical capital|organizational capital|durability|upkeep|replenish/i,
  extreme: /hurricane|extreme weather|flood|storm|disaster|heat shock|wildfire|cyclone/i,
  developing: /developing|low- and middle-income|emerging|enterprise survey|134 countr|world bank/i,
  macro: /general equilibrium|macro|aggregate|growth model|quantitative model|equilibrium/i,
  top: TOP_JOURNAL_NAME_RE,
  replication: /./, // applied via flag, not text
};

const REPLICATION_HOST_RE =
  /github\.com|zenodo\.org|openicpsr\.org|dataverse|figshare\.com|osf\.io|mendeley\.com\/datasets|harvard\.dataverse|icpsr\.umich|sciencedb|zenodo/i;

const CURATED = [
  {
    id: "curated-bunten-kahn",
    title: "Optimal real estate capital durability and localized climate change disaster risk",
    year: 2017,
    authors: ["Devin Michelle Bunten", "Matthew E. Kahn"],
    affiliations: ["Devin Michelle Bunten: California State Polytechnic University", "Matthew E. Kahn: University of Southern California"],
    venue: "Journal of Housing Economics",
    url: "https://doi.org/10.1016/j.jhe.2017.12.001",
    abstract:
      "The durability of the real estate capital stock could hinder climate change adaptation because past construction anchors populations in increasingly risky coastal areas. The paper models increasingly destructive storms and sea-level rise risk, studying how forward-looking developers choose location, capital durability, modular mobility, and maintenance of existing properties. Anticipated climate risk reduces incentives to maintain existing capital, accelerating depreciation of the quality of the coastal stock.",
    data: ["Theoretical / quantitative model"],
    methods: ["Structural urban / real-estate model", "Endogenous maintenance & durability"],
    topics: ["maintenance", "macro"],
    curated: true,
    topJournal: false,
    replication: null,
  },
  {
    id: "curated-benincasa-betz-gattini",
    title: "How do firms cope with losses from extreme weather events?",
    year: 2024,
    authors: ["Emanuela Benincasa", "Frank Betz", "Luca Gattini"],
    affiliations: ["European Investment Bank"],
    venue: "Journal of Corporate Finance",
    url: "https://doi.org/10.1016/j.jcorpfin.2023.102508",
    abstract:
      "Documents investment and financing decisions of firms that experience monetary losses from extreme weather across 41 mostly emerging and developing economies. Weather-loss firms are more likely to invest in long-term assets and integrate climate-friendly measures into production, while also showing higher bank credit needs and leverage — consistent with capital replenishment and adaptation under balance-sheet pressure.",
    data: ["EIB Investment Survey / firm survey", "41-economy sample"],
    methods: ["Firm-level microeconometrics", "Cross-country comparison"],
    topics: ["extreme", "developing", "maintenance"],
    curated: true,
    topJournal: false,
    replication: null,
  },
  {
    id: "curated-xiao-heat-capital",
    title: "Labor exposure to climate risk, productivity loss, and capital deepening",
    year: 2026,
    authors: ["Zhanbing Xiao"],
    affiliations: ["City University of Hong Kong"],
    venue: "Journal of Financial and Quantitative Analysis",
    url: "https://doi.org/10.1017/S0022109026103251",
    abstract:
      "Finds that heat-exposed firms shift toward more capital-intensive production, raising capital expenditures and R&D, acquiring robotics-related human capital, and developing automation technologies. Reduced labor efficiency relative to capital is a mechanism for capital deepening; these responses mitigate heat-induced productivity losses, and markets appear to value adaptation capacity.",
    data: ["Public firm financials", "Labor climate exposure measures"],
    methods: ["Panel fixed effects", "Event / shock design around heat"],
    topics: ["maintenance", "extreme", "top"],
    curated: true,
    topJournal: true,
    replication: null,
  },
  {
    id: "curated-input-sourcing",
    title: "Input Sourcing under Climate Risk: Evidence from U.S. Manufacturing Firms",
    year: 2026,
    authors: ["Joaquin Blaum", "Federico Esposito", "Sebastian Heise"],
    affiliations: [
      "Joaquin Blaum: Boston University",
      "Federico Esposito: Fordham University",
      "Sebastian Heise: Federal Reserve Bank of New York",
    ],
    venue: "The Review of Economic Studies",
    url: "https://doi.org/10.1093/restud/rdag031",
    abstract:
      "Studies how U.S. manufacturing firms adjust input sourcing when climate risk reshapes supply relationships — a top-journal window into firm adaptation through production networks, with a public replication package.",
    data: ["U.S. manufacturing microdata", "Climate risk measures"],
    methods: ["Firm-level empirical design"],
    topics: ["extreme", "maintenance", "top", "replication"],
    curated: true,
    topJournal: true,
    replication: {
      label: "Zenodo replication package",
      url: "https://doi.org/10.5281/zenodo.18510746",
    },
  },
  {
    id: "curated-mateen-hurricanes",
    title: "Hurricanes, adaptation and capital formation",
    year: 2024,
    authors: ["Haaris Mateen"],
    affiliations: ["Haaris Mateen"],
    venue: "Working paper",
    url: "https://haarismat.github.io/haarismateen.com/hm_draft_latest.pdf",
    abstract:
      "Combines U.S. local property tax responses with facility-level hurricane exposure for Compustat firms. Firms cut investment immediately after impact and raise it in the second year, consistent with recovery plus preparatory adaptation investment. Provides stylized facts linking disaster shocks to the dynamics of firm capital formation.",
    data: ["Compustat quarterly", "Facility-level hurricane impact", "Statutory property tax rates"],
    methods: ["Event study", "Panel fixed effects"],
    topics: ["extreme", "maintenance"],
    curated: true,
    topJournal: false,
    replication: null,
  },
  {
    id: "curated-wb-134",
    title: "Firm-Level Climate Change Adaptation: Micro Evidence from 134 Nations",
    year: 2025,
    authors: ["World Bank research team"],
    affiliations: ["World Bank"],
    venue: "World Bank Policy Research Working Paper",
    url: "https://doi.org/10.1596/1813-9450-11081",
    abstract:
      "Combines geocoded World Bank Enterprise Survey data with granular weather to estimate temperature response functions for nearly 160,000 firms in 134 countries. Market imperfections in lower-income settings constrain adaptation; SMEs in low- and lower-middle-income countries are most vulnerable, with revenues falling when temperatures run above historical averages via labor productivity and wage channels.",
    data: ["World Bank Enterprise Survey", "Spatially granular weather"],
    methods: ["Temperature response functions", "Cross-country micro panel"],
    topics: ["developing", "extreme"],
    curated: true,
    topJournal: false,
    replication: null,
  },
];

const state = {
  papers: [],
  topic: "all",
  query: "",
};

function reconstructAbstract(inverted) {
  if (!inverted || typeof inverted !== "object") return "";
  let max = -1;
  for (const positions of Object.values(inverted)) {
    for (const i of positions) if (i > max) max = i;
  }
  if (max < 0) return "";
  const words = Array(max + 1).fill("");
  for (const [word, positions] of Object.entries(inverted)) {
    for (const i of positions) words[i] = word;
  }
  return words.join(" ").replace(/\s+/g, " ").trim();
}

function uniqueLabels(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item) continue;
    const key = String(item).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function inferTags(text, patterns) {
  if (!text) return [];
  const hits = [];
  for (const { re, label } of patterns) {
    if (re.test(text)) hits.push(label);
  }
  return uniqueLabels(hits);
}

function inferTopics(text) {
  const topics = [];
  for (const [topic, re] of Object.entries(TOPIC_RULES)) {
    if (topic === "replication" || topic === "top") continue;
    if (re.test(text || "")) topics.push(topic);
  }
  return topics;
}

function authorNames(authorships = []) {
  return authorships
    .slice(0, 8)
    .map((a) => a?.author?.display_name)
    .filter(Boolean);
}

function cleanAffiliationText(value) {
  return String(value || "")
    .replace(/\(?\s*e-?mails?:\s*[^)]*\)?/gi, "")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .trim();
}

function authorAffiliations(authorships = []) {
  const byAuthor = [];
  for (const a of authorships.slice(0, 8)) {
    const name = a?.author?.display_name;
    if (!name) continue;
    const fromInstitutions = (a.institutions || [])
      .map((i) => cleanAffiliationText(i.display_name))
      .filter(Boolean);
    const fromRaw = (a.raw_affiliation_strings || [])
      .map(cleanAffiliationText)
      .filter(Boolean);
    // Prefer structured institutions; fall back to cleaned raw strings.
    const insts = uniqueLabels(fromInstitutions.length ? fromInstitutions : fromRaw);
    if (insts.length) byAuthor.push(`${name}: ${insts.slice(0, 2).join("; ")}`);
  }
  if (byAuthor.length) return byAuthor;

  const flat = uniqueLabels(
    authorships.flatMap((a) => [
      ...(a.institutions || []).map((i) => cleanAffiliationText(i.display_name)),
      ...(a.raw_affiliation_strings || []).map(cleanAffiliationText),
    ]),
  );
  return flat.filter(Boolean).slice(0, 8);
}

function workUrl(work) {
  if (work.doi)
    return work.doi.startsWith("http")
      ? work.doi
      : `https://doi.org/${work.doi.replace(/^https?:\/\/doi\.org\//, "")}`;
  const loc = work.primary_location || {};
  return loc.landing_page_url || loc.pdf_url || work.id || "#";
}

function venueName(work) {
  return (
    work.primary_location?.source?.display_name ||
    work.type?.replaceAll("-", " ") ||
    "OpenAlex record"
  );
}

function venueIssns(work) {
  const source = work.primary_location?.source || {};
  return [...(source.issn || []), source.issn_l].filter(Boolean);
}

function isTopJournal(workOrVenue, issns = []) {
  const venue = typeof workOrVenue === "string" ? workOrVenue : venueName(workOrVenue);
  if (/journal of financial stability|journal of corporate finance|journal of housing economics/i.test(venue || "")) {
    return false;
  }
  if (issns.some((issn) => TOP_JOURNAL_ISSNS.includes(issn))) return true;
  return TOP_JOURNAL_NAME_RE.test(venue || "");
}

function normalizeReplicationUrl(url) {
  if (!url) return "";
  let out = String(url).trim();
  const osfApi = out.match(/https?:\/\/api\.osf\.io\/v2\/nodes\/([a-z0-9]+)/i);
  if (osfApi) out = `https://osf.io/${osfApi[1]}/`;
  out = out.replace(/^http:\/\//i, "https://");
  return out;
}

function detectReplicationFromWork(work, abstract) {
  const blob = `${work.display_name || ""} ${abstract || ""}`;
  const locations = work.locations || [];
  for (const loc of locations) {
    const rawUrl = loc.landing_page_url || loc.pdf_url || "";
    const url = normalizeReplicationUrl(rawUrl);
    const host = loc.source?.display_name || "";
    if (REPLICATION_HOST_RE.test(`${url} ${host}`)) {
      return {
        label:
          /github/i.test(`${host} ${url}`)
            ? "Code repository"
            : /osf\.io/i.test(url)
              ? "OSF project"
              : "Replication / data deposit",
        url,
      };
    }
  }
  if (/replication package|data and code availability|replication files|code availability statement/i.test(blob)) {
    return { label: "Mentions replication / code", url: workUrl(work) };
  }
  return null;
}

function isOnTopic(title, abstract, { loose = false } = {}) {
  const blob = `${title} ${abstract}`;
  const firm =
    /\bfirms?\b|\bfirm-level\b|\bcorporate\b|\benterprises?\b|\bcompanies\b|\bbusinesses\b/i.test(
      blob,
    );
  const climate =
    /\bclimate\b|\btemperature\b|\bheat\b|\bhurricane|\bflood|\bextreme weather|\bstorm|\bsea[- ]level|\bphysical (?:climate )?risk\b|\bcarbon[- ]pricing\b/i.test(
      blob,
    );
  const adaptation = loose
    ? /\badapt(?:ation|ing|ive)?\b|\bresilien|\bcoping\b|\binvest(?:ment|ing)\b|\bcapital\b|\bexposure\b|\brisk\b|\bsupply[- ]chain\b|\bproducti/i.test(
        blob,
      )
    : /\badapt(?:ation|ing|ive)?\b|\bresilien|\bcoping\b|\bself-protection\b|\bcapital (?:deepening|stock|expenditure|formation|investment)\b|\bmaintenance\b|\bdepreciation\b|\breplenish|\bcapex\b/i.test(
        blob,
      );
  const noise =
    /\bblockchain\b|\bcapture CO2 from the atmosphere\b|\bare ideas getting harder\b|\bcryptocurrency\b|\bdesign thinking\b|\bcoconut communities\b|\bclean finance economics\b|\benergy access economics\b|\bboard gender diversity\b|\bspice industry\b|\brural alaska\b|\bfiscal policies for development\b/i.test(
      blob,
    );
  return firm && climate && adaptation && !noise;
}

function titleKey(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function extractTitleFromReplicationDataset(datasetTitle) {
  const patterns = [
    /replication package for:?\s*[""](.+?)[""]\s*$/i,
    /replication package\s*[-–—:]\s*[""]?(.+?)[""]?\s*$/i,
    /which climate policies reprice carbon-intensive firms\??/i,
  ];
  for (const re of patterns) {
    const m = String(datasetTitle || "").match(re);
    if (m?.[1]) return m[1].trim();
    if (m && !m[1] && /which climate policies/i.test(datasetTitle)) {
      return "Which Climate Policies Reprice Carbon-Intensive Firms?";
    }
  }
  return null;
}

function normalizeOpenAlex(work, boost = {}, { looseTopic = false } = {}) {
  const abstract = reconstructAbstract(work.abstract_inverted_index);
  const title = work.display_name || "Untitled";
  const blob = `${title} ${abstract}`;
  const venue = venueName(work);
  const issns = venueIssns(work);
  const topJournal = isTopJournal(venue, issns);
  const topics = uniqueLabels([
    ...inferTopics(blob),
    ...Object.keys(boost).filter((k) => (boost[k] || 0) > 0 && TOPIC_RULES[k]?.test?.(blob)),
    ...(topJournal ? ["top"] : []),
  ]);
  const year = work.publication_year || 0;
  const cited = work.cited_by_count || 0;
  const topicScore = Object.entries(boost).reduce(
    (sum, [k, v]) => sum + (topics.includes(k) ? v : 0),
    0,
  );
  const maintBonus = /maintenance|depreciation|capital stock|capital deepening|pp&e|capex/i.test(blob)
    ? 12
    : 0;
  const adaptBonus = /\badapt(?:ation|ing)?\b/i.test(blob) ? 10 : 0;
  const firmBonus = /\bfirm-level\b|\bfirms?\b/i.test(title) ? 8 : 3;
  const journalBonus = topJournal ? 18 : 0;
  const recency = Math.max(0, year - 2019) * 6;
  const citeSoft = Math.log10((cited || 0) + 1) * 2;
  const replication = detectReplicationFromWork(work, abstract);
  if (replication) topics.push("replication");
  const replicationBonus = replication ? 14 : 0;
  const score =
    recency +
    citeSoft +
    topicScore +
    maintBonus +
    adaptBonus +
    firmBonus +
    journalBonus +
    replicationBonus;

  return {
    id: work.id,
    title,
    year,
    authors: authorNames(work.authorships),
    affiliations: authorAffiliations(work.authorships),
    venue,
    url: workUrl(work),
    abstract: abstract || "Abstract not available in OpenAlex for this record.",
    data: inferTags(abstract, DATA_PATTERNS),
    methods: inferTags(abstract, METHOD_PATTERNS),
    topics: uniqueLabels(topics),
    curated: false,
    topJournal,
    replication,
    score,
    cited,
    _loose: looseTopic,
  };
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchOpenAlexPage({
  search,
  sort,
  extraFilter = "",
  corpus = null,
  typeFilter = "article|preprint|review|report",
}) {
  const baseFilter = `from_publication_date:2015-01-01,type:${typeFilter}${
    extraFilter ? `,${extraFilter}` : ""
  }`;
  const params = new URLSearchParams({
    search,
    filter: baseFilter,
    per_page: "25",
    select:
      "id,doi,title,display_name,publication_year,publication_date,primary_location,locations,authorships,abstract_inverted_index,cited_by_count,type,open_access",
    mailto: MAILTO,
  });
  if (sort) params.set("sort", sort);
  if (corpus) params.set("corpus", corpus);

  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await fetch(`${OPENALEX}?${params.toString()}`);
    if (res.ok) return res.json();
    lastError = new Error(`OpenAlex ${res.status}`);
    if (res.status !== 429 && res.status < 500) break;
    await sleep(700 * (attempt + 1) ** 2);
  }
  throw lastError || new Error("OpenAlex request failed");
}

async function fetchQuery(query) {
  const extraFilter = query.journalFilter
    ? `primary_location.source.issn:${TOP_JOURNAL_ISSNS.join("|")}`
    : "";
  const json = await fetchOpenAlexPage({
    search: query.search,
    sort: query.sort,
    extraFilter,
  });
  return (json.results || []).map((w) =>
    normalizeOpenAlex(w, query.topicBoost, { looseTopic: Boolean(query.looseTopic) }),
  );
}

async function fetchReplicationPackages() {
  const searches = [
    '"replication package" climate firm OR "replication package" climate corporate',
    '"replication package" "climate risk" OR "replication package" "climate change" firm',
    '"Input Sourcing under Climate Risk" replication',
  ];
  const map = new Map();
  for (const search of searches) {
    try {
      const json = await fetchOpenAlexPage({
        search,
        sort: "publication_date:desc",
        typeFilter: "dataset",
        corpus: "all",
      });
      for (const w of json.results || []) {
        const paperTitle = extractTitleFromReplicationDataset(w.display_name || "");
        if (!paperTitle) continue;
        const key = titleKey(paperTitle);
        if (map.has(key)) continue;
        map.set(key, {
          label: "Replication package",
          url: normalizeReplicationUrl(workUrl(w)),
          paperTitle,
        });
      }
    } catch (err) {
      console.warn("Replication search failed", search, err);
    }
    await sleep(220);
  }
  return map;
}

async function fetchAllQueries() {
  const batches = [];
  for (const query of QUERIES) {
    try {
      batches.push(await fetchQuery(query));
    } catch (err) {
      console.warn(`Query ${query.id} failed`, err);
    }
    await sleep(250);
  }
  let replicationIndex = new Map();
  try {
    replicationIndex = await fetchReplicationPackages();
  } catch (err) {
    console.warn("Replication package index failed", err);
  }
  return { batches, replicationIndex };
}

function attachReplication(paper, replicationIndex) {
  if (paper.replication?.url && !/mentions replication/i.test(paper.replication.label || "")) {
    return {
      ...paper,
      topics: uniqueLabels([...(paper.topics || []), "replication"]),
    };
  }
  const hit = replicationIndex.get(titleKey(paper.title));
  if (!hit) return paper;
  return {
    ...paper,
    replication: { label: hit.label, url: hit.url },
    topics: uniqueLabels([...(paper.topics || []), "replication"]),
    score: (paper.score || 0) + 14,
  };
}

function mergePapers(lists, replicationIndex) {
  const curatedTitles = new Set(CURATED.map((p) => titleKey(p.title)));
  const map = new Map();
  for (const paper of lists.flat()) {
    const loose = Boolean(paper._loose) || paper.topJournal;
    if (!isOnTopic(paper.title, paper.abstract, { loose })) continue;
    const key = titleKey(paper.title);
    if (curatedTitles.has(key)) continue;
    const enriched = attachReplication(paper, replicationIndex);
    const prev = map.get(key);
    if (!prev || enriched.score > prev.score) {
      map.set(key, {
        ...enriched,
        topics: uniqueLabels([...(prev?.topics || []), ...(enriched.topics || [])]),
        data: uniqueLabels([...(prev?.data || []), ...(enriched.data || [])]),
        methods: uniqueLabels([...(prev?.methods || []), ...(enriched.methods || [])]),
        affiliations: uniqueLabels([
          ...(prev?.affiliations || []),
          ...(enriched.affiliations || []),
        ]).slice(0, 10),
        replication: enriched.replication || prev?.replication || null,
        topJournal: Boolean(enriched.topJournal || prev?.topJournal),
        score: Math.max(prev?.score || 0, enriched.score || 0),
      });
    }
  }
  return [...map.values()]
    .map(({ _loose, ...rest }) => rest)
    .sort((a, b) => b.score - a.score || b.year - a.year || (b.cited || 0) - (a.cited || 0))
    .slice(0, 70);
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.savedAt || !Array.isArray(parsed.papers)) return null;
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(papers) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), papers }),
    );
  } catch {
    /* ignore quota */
  }
}

async function loadLiveFeed({ force = false } = {}) {
  const status = document.getElementById("feed-status");
  if (!force) {
    const cached = readCache();
    if (cached) {
      state.papers = cached.papers;
      const ageMin = Math.round((Date.now() - cached.savedAt) / 60000);
      status.textContent = `Showing cached OpenAlex feed (${ageMin} min old). Auto-refreshes every 6 hours.`;
      renderLibrary();
      return;
    }
  }

  status.textContent = "Refreshing live feed from OpenAlex…";
  try {
    const { batches, replicationIndex } = await fetchAllQueries();
    const live = mergePapers(batches, replicationIndex);
    // Keep curated anchors in the filterable library (incl. top-journal + replication demos).
    const curatedKeys = new Set(CURATED.map((p) => titleKey(p.title)));
    const papers = [
      ...CURATED.map((p) => ({ ...p, score: (p.score || 120) + (p.replication ? 20 : 0) })),
      ...live.filter((p) => !curatedKeys.has(titleKey(p.title))),
    ];
    if (!papers.length) throw new Error("Empty feed");
    state.papers = papers;
    writeCache(papers);
    const now = new Date();
    const topN = papers.filter((p) => p.topJournal).length;
    const repN = papers.filter((p) => p.replication).length;
    status.textContent = `Updated ${now.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    })} · ${papers.length} papers (${topN} top-journal · ${repN} with replication link)`;
    renderLibrary();
  } catch (err) {
    console.error(err);
    const onlyCurated =
      state.papers.length > 0 && state.papers.every((p) => p.curated);
    if (!state.papers.length || onlyCurated) {
      state.papers = CURATED.map((p) => ({ ...p, score: 100 }));
      status.textContent =
        "Live feed unavailable right now — showing curated sample papers. Retry with Refresh.";
      renderLibrary();
    } else {
      status.textContent = "Refresh failed; keeping the last successful OpenAlex feed.";
    }
  }
}

function formatAuthors(authors) {
  if (!authors?.length) return "Authors unavailable";
  if (authors.length <= 3) return authors.join(", ");
  return `${authors.slice(0, 3).join(", ")} et al.`;
}

function tagRow(label, values, className) {
  const tags = values?.length
    ? values.map((v) => `<span class="tag ${className}">${escapeHtml(v)}</span>`).join("")
    : `<span class="tag muted">Not stated in abstract</span>`;
  return `<div class="tag-row"><span class="tag-label">${label}</span>${tags}</div>`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function paperTemplate(paper, { forceOpen = false } = {}) {
  const hasAbstract = Boolean(
    paper.abstract && paper.abstract !== "Abstract not available in OpenAlex for this record.",
  );
  const collapsed = !forceOpen && hasAbstract;
  const affiliations = (paper.affiliations || []).slice(0, 6);
  return `
    <article class="paper" data-id="${escapeHtml(paper.id)}">
      <div class="paper-meta">
        ${paper.curated ? `<span class="badge">Curated</span>` : ""}
        ${paper.topJournal ? `<span class="badge journal">Top journal</span>` : ""}
        ${paper.replication ? `<span class="badge code">Replication</span>` : ""}
        <span>${escapeHtml(String(paper.year || "n.d."))}</span>
        <span>${escapeHtml(paper.venue || "")}</span>
        ${paper.cited ? `<span>${paper.cited} cites</span>` : ""}
      </div>
      <h3><a href="${escapeHtml(paper.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(paper.title)}</a></h3>
      <p class="authors">${escapeHtml(formatAuthors(paper.authors))}</p>
      ${
        affiliations.length
          ? `<p class="affiliations"><span class="aff-label">Affiliations</span> ${escapeHtml(
              affiliations.join(" · "),
            )}</p>`
          : `<p class="affiliations muted">Affiliations not listed in OpenAlex</p>`
      }
      <p class="abstract ${collapsed ? "collapsed" : ""}">${escapeHtml(paper.abstract)}</p>
      ${
        hasAbstract
          ? `<button type="button" class="toggle-abstract" data-expanded="${forceOpen ? "true" : "false"}">${
              forceOpen ? "Show less" : "Show full abstract"
            }</button>`
          : ""
      }
      <div class="tags">
        ${tagRow("Data", paper.data, "")}
        ${tagRow("Method", paper.methods, "method")}
        ${
          paper.replication
            ? `<div class="tag-row"><span class="tag-label">Code</span><a class="tag code-link" href="${escapeHtml(
                paper.replication.url,
              )}" target="_blank" rel="noopener noreferrer">${escapeHtml(
                paper.replication.label || "Replication package",
              )}</a></div>`
            : `<div class="tag-row"><span class="tag-label">Code</span><span class="tag muted">No package linked in OpenAlex</span></div>`
        }
      </div>
    </article>
  `;
}

function matchesFilters(paper) {
  if (state.topic === "top") {
    if (!paper.topJournal && !(paper.topics || []).includes("top")) return false;
  } else if (state.topic === "replication") {
    if (!paper.replication && !(paper.topics || []).includes("replication")) return false;
  } else if (state.topic !== "all" && !(paper.topics || []).includes(state.topic)) {
    return false;
  }
  const q = state.query.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    paper.title,
    formatAuthors(paper.authors),
    ...(paper.affiliations || []),
    paper.venue,
    paper.abstract,
    ...(paper.data || []),
    ...(paper.methods || []),
    paper.replication?.label || "",
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function renderSpotlight() {
  const root = document.getElementById("spotlight-list");
  root.innerHTML = CURATED.map((p) => paperTemplate(p, { forceOpen: false })).join("");
}

function renderLibrary() {
  const root = document.getElementById("paper-list");
  const empty = document.getElementById("empty-state");
  const filtered = state.papers.filter(matchesFilters);
  root.innerHTML = filtered.map((p) => paperTemplate(p)).join("");
  empty.classList.toggle("hidden", filtered.length > 0);
}

function bindUi() {
  document.getElementById("search").addEventListener("input", (e) => {
    state.query = e.target.value;
    renderLibrary();
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.topic = chip.dataset.topic;
      renderLibrary();
      document.getElementById("library")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.getElementById("refresh").addEventListener("click", () => {
    loadLiveFeed({ force: true });
  });

  document.body.addEventListener("click", (e) => {
    const btn = e.target.closest(".toggle-abstract");
    if (!btn) return;
    const article = btn.closest(".paper");
    const abstract = article.querySelector(".abstract");
    const expanded = btn.dataset.expanded === "true";
    abstract.classList.toggle("collapsed", expanded);
    btn.dataset.expanded = expanded ? "false" : "true";
    btn.textContent = expanded ? "Show full abstract" : "Show less";
  });
}

bindUi();
renderSpotlight();
loadLiveFeed();
