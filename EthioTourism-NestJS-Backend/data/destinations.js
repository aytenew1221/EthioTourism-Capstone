export const destinationGroups = [
  { id: "amhara", name: "Amhara Region" },
  { id: "afar", name: "Afar Region" },
  { id: "oromia", name: "Oromia Region" },
  { id: "sidama", name: "Sidama Region" },
  { id: "south-ethiopia", name: "South Ethiopia Region" },
  { id: "central-ethiopia", name: "Central Ethiopia Region" },
  { id: "southwest-ethiopia", name: "South West Ethiopia Peoples' Region" },
  { id: "somali", name: "Somali Region" },
  { id: "tigray", name: "Tigray Region" },
  { id: "benishangul-gumuz", name: "Benishangul-Gumuz Region" },
  { id: "gambella", name: "Gambella Region" },
  { id: "harari-dire-dawa", name: "Harari and Dire Dawa" },
];

export const destinations = [
  // AMHARA
  {
    id: "bahir-dar",
    name: "Bahir Dar and Lake Tana",
    group: "amhara",
    region: "Amhara",
    category: "Lake and culture",
    coordinates: [11.5936, 37.3908],
    tagline: "Discover the islands and shores of Lake Tana",
    description:
      "Explore Lake Tana, lakeside scenery, boat excursions, and historic monasteries where visitor access is permitted.",
    duration: "2–3 days",
    bestTime: "Check seasonal weather and local access",
    price: 6500,
    image: "/images/lake-tana.jpg",
    highlights: ["Lake Tana", "Lakeside views", "Historic monasteries"],
    itinerary: [
      "Explore Bahir Dar",
      "Arrange a guided lake excursion",
      "Visit local markets",
    ],
  },
  {
    id: "blue-nile-falls",
    name: "Blue Nile Falls (Tis Abay)",
    group: "amhara",
    region: "Amhara",
    category: "Nature",
    coordinates: [11.487, 37.589],
    tagline: "Experience the power of the Blue Nile",
    description:
      "Visit the Blue Nile Falls area and its viewpoints, subject to current conditions and access.",
    duration: "Half to 1 day",
    bestTime: "Check seasonal flow and road conditions",
    price: 2500,
    image: "/images/blue-nile-falls.jpg",
    highlights: ["Waterfall viewpoints", "River scenery", "Local guiding"],
    itinerary: [
      "Travel to Tis Abay",
      "Walk with a local guide",
      "Return to Bahir Dar",
    ],
  },
  {
    id: "gondar",
    name: "Gondar and Fasil Ghebbi",
    group: "amhara",
    region: "Amhara",
    category: "History",
    coordinates: [12.603, 37.452],
    tagline: "Explore Ethiopia's historic royal enclosure",
    description:
      "Discover Gondar's castles, historic buildings, and cultural heritage with a knowledgeable local guide.",
    duration: "1–2 days",
    bestTime: "Confirm site access before travel",
    price: 5000,
    image: "/images/gondar.jpg",
    highlights: ["Fasil Ghebbi", "Fasilides' Castle", "Historic architecture"],
    itinerary: [
      "Explore the royal enclosure",
      "Visit local heritage sites",
      "Discover Gondar's markets",
    ],
  },
  {
    id: "debre-markos",
    name: "Debre Markos",
    group: "amhara",
    region: "Amhara",
    category: "Highlands and culture",
    coordinates: [10.34, 37.72],
    tagline: "Discover the East Gojjam highlands",
    description:
      "Use Debre Markos as a starting point for exploring highland scenery, local markets, and nearby communities.",
    duration: "1–2 days",
    bestTime: "Check local weather",
    price: 3500,
    image: "/images/debre-markos.jpg",
    highlights: ["Highland scenery", "Local markets", "Regional culture"],
    itinerary: [
      "Explore the town",
      "Arrange a local excursion",
      "Sample regional food",
    ],
  },
  {
    id: "debre-dima",
    name: "Debre Dima Monastery",
    group: "amhara",
    region: "Amhara",
    category: "Monastery",
    coordinates: null,
    tagline: "Ethiopian Orthodox Tewahedo monastic heritage",
    description:
      "Ethiopian Orthodox Tewahedo monastery. Confirm the precise location, route, and visitor access with local authorities before travelling.",
    duration: "Flexible",
    bestTime: "Confirm locally",
    price: 3000,
    image: "/images/debre-dima.jpg",
    highlights: ["Orthodox Tewahedo heritage", "Monastic tradition", "Amhara region"],
    itinerary: [
      "Confirm the exact monastery location",
      "Arrange local guidance and visitor permission",
      "Respect monastery rules and sacred areas",
    ],
  },
  {
    id: "gish-abay",
    name: "Gish Abay and Gish Abay River",
    group: "amhara",
    region: "Amhara",
    category: "Nature and spirituality",
    coordinates: [10.97, 37.77],
    tagline: "Explore the Gish Abay area in Sekela",
    description:
      "Discover the Gish Abay area and nearby river landscapes. Verify access, road conditions, and culturally sensitive sites locally.",
    duration: "1–2 days",
    bestTime: "Check local conditions",
    price: 3500,
    image: "/images/gish-abay.jpg",
    highlights: ["River landscapes", "Highland scenery", "Local heritage"],
    itinerary: [
      "Travel with local advice",
      "Explore approved viewpoints",
      "Respect local customs",
    ],
  },
  {
    id: "lalibela",
    name: "Lalibela Rock-Hewn Churches",
    group: "amhara",
    region: "Amhara",
    category: "World heritage",
    coordinates: [12.0319, 39.0419],
    tagline: "Discover remarkable churches carved from rock",
    description:
      "Explore Lalibela's extraordinary rock-hewn churches and living religious traditions respectfully.",
    duration: "2–3 days",
    bestTime: "Confirm ceremonies and site access",
    price: 8500,
    image: "/images/lalibela.jpg",
    highlights: ["Rock-hewn churches", "Local guides", "Religious heritage"],
    itinerary: [
      "Meet a local guide",
      "Explore permitted church sites",
      "Discover local crafts",
    ],
  },
  {
    id: "simien-mountains",
    name: "Simien Mountains National Park",
    group: "amhara",
    region: "Amhara",
    category: "Adventure",
    coordinates: [13.18, 38.05],
    tagline: "Walk among dramatic mountain landscapes",
    description:
      "Plan a guided visit to the Simien Mountains, checking park rules, trail conditions, and safety advice.",
    duration: "2–5 days",
    bestTime: "Confirm conditions with park authorities",
    price: 12500,
    image: "/images/simien.jpg",
    highlights: ["Mountain viewpoints", "Guided hikes", "Highland wildlife"],
    itinerary: [
      "Check in with park staff",
      "Hike with an authorized guide",
      "Return according to trail conditions",
    ],
  },
  {
    id: "menz-guassa",
    name: "Menz and Guassa Highlands",
    group: "amhara",
    region: "Amhara",
    category: "Nature and community",
    coordinates: [10.75, 39.75],
    tagline: "Discover highland landscapes and community conservation",
    description:
      "Explore the Menz highlands and Guassa community conservation area with local guidance and respect for conservation rules.",
    duration: "2–3 days",
    bestTime: "Check local and conservation guidance",
    price: 7000,
    image: "/images/menz-guassa.jpg",
    highlights: [
      "Highland landscapes",
      "Community conservation",
      "Guided walks",
    ],
    itinerary: [
      "Arrange local guidance",
      "Visit permitted conservation areas",
      "Learn about local conservation",
    ],
  },
  {
    id: "debre-birhan",
    name: "Debre Birhan",
    group: "amhara",
    region: "Amhara",
    category: "Highlands",
    coordinates: [9.68, 39.53],
    tagline: "Explore cool highland landscapes",
    description:
      "Discover Debre Birhan and the surrounding highlands, checking transport and weather before setting out.",
    duration: "1–2 days",
    bestTime: "Check local weather",
    price: 3500,
    image: "/images/debre-birhan.jpg",
    highlights: ["Highland scenery", "Local culture", "Nearby excursions"],
    itinerary: [
      "Explore the town",
      "Plan a nearby excursion",
      "Visit local markets",
    ],
  },
  {
    id: "dessie-kombolcha",
    name: "Dessie and Kombolcha",
    group: "amhara",
    region: "Amhara",
    category: "Cities and highlands",
    coordinates: [11.13, 39.63],
    tagline: "Explore towns surrounded by highland scenery",
    description:
      "Discover local culture, markets, and regional routes around Dessie and Kombolcha.",
    duration: "1–2 days",
    bestTime: "Check transport and local conditions",
    price: 4000,
    image: "/images/dessie.jpg",
    highlights: ["Regional markets", "Highland scenery", "Local food"],
    itinerary: [
      "Explore the towns",
      "Ask local guides about nearby sites",
      "Plan the onward journey",
    ],
  },
  {
    id: "lake-hayq",
    name: "Lake Hayq and Istifanos Monastery",
    group: "amhara",
    region: "Amhara",
    category: "Lake and heritage",
    coordinates: [11.33, 39.95],
    tagline: "Discover a lakeside heritage destination",
    description:
      "Visit the Lake Hayq area and inquire locally about monastery access, visitor etiquette, and boat or walking options.",
    duration: "1 day",
    bestTime: "Confirm local access",
    price: 3000,
    image: "/images/lake-hayq.jpg",
    highlights: ["Lake views", "Religious heritage", "Local guidance"],
    itinerary: [
      "Travel to the lake",
      "Visit accessible sites respectfully",
      "Return with local transport",
    ],
  },

  // AFAR
  {
    id: "danakil",
    name: "Danakil Depression",
    group: "afar",
    region: "Afar",
    category: "Geology and adventure",
    coordinates: [14.24, 40.3],
    tagline: "Explore extraordinary geological landscapes",
    description:
      "A remote and extreme environment that should only be visited with qualified operators and current safety advice.",
    duration: "3–4 days",
    bestTime: "Check current safety and weather guidance",
    price: 18000,
    image: "/images/danakil.jpg",
    highlights: [
      "Geological formations",
      "Salt landscapes",
      "Guided expedition",
    ],
    itinerary: [
      "Confirm current travel advice",
      "Travel with an experienced operator",
      "Follow guide and safety instructions",
    ],
  },

  // OROMIA
  {
    id: "bale-mountains",
    name: "Bale Mountains National Park",
    group: "oromia",
    region: "Oromia",
    category: "Nature and wildlife",
    coordinates: [6.85, 39.75],
    tagline: "Discover high-altitude habitats and wildlife",
    description:
      "Plan a responsible nature visit, following park guidance and staying on permitted trails.",
    duration: "2–4 days",
    bestTime: "Confirm park and weather conditions",
    price: 9500,
    image: "/images/bale-mountains.jpg",
    highlights: ["Highland habitats", "Wildlife viewing", "Guided walks"],
    itinerary: [
      "Check in with park staff",
      "Explore permitted trails",
      "Leave wildlife undisturbed",
    ],
  },
  {
    id: "sof-omer",
    name: "Sof Omar Caves",
    group: "oromia",
    region: "Oromia",
    category: "Caves and geology",
    coordinates: [6.9, 40.85],
    tagline: "Explore a remarkable cave system",
    description:
      "Visit the Sof Omar area with local guidance and check current access and cave safety requirements.",
    duration: "1–2 days",
    bestTime: "Check local conditions",
    price: 5000,
    image: "/images/sof-omar.jpg",
    highlights: ["Cave formations", "River scenery", "Local guiding"],
    itinerary: [
      "Arrange an authorized guide",
      "Follow cave safety instructions",
      "Explore the surrounding area",
    ],
  },

  // SIDAMA
  {
    id: "hawassa",
    name: "Hawassa",
    group: "sidama",
    region: "Sidama",
    category: "Lake and city",
    coordinates: [7.05, 38.48],
    tagline: "Enjoy lakeside views and regional food",
    description:
      "Discover Hawassa's lakeside setting, markets, and food culture while respecting wildlife and local communities.",
    duration: "1–2 days",
    bestTime: "Check weather and local events",
    price: 4500,
    image: "/images/hawassa.jpg",
    highlights: ["Lake Hawassa", "Lakeside walks", "Local food"],
    itinerary: [
      "Explore the lakeside",
      "Visit a local market",
      "Try regional dishes",
    ],
  },

  // SOUTH ETHIOPIA
  {
    id: "omo-valley",
    name: "Omo Valley",
    group: "south-ethiopia",
    region: "South Ethiopia",
    category: "Culture and landscapes",
    coordinates: [5.3, 36.6],
    tagline: "Travel thoughtfully through southern landscapes",
    description:
      "Arrange community-led experiences through trusted local guides, prioritizing consent and respect for privacy and traditions.",
    duration: "4–6 days",
    bestTime: "Confirm local conditions",
    price: 16500,
    image: "/images/omo-valley.jpg",
    highlights: ["Local guiding", "Regional markets", "Southern landscapes"],
    itinerary: [
      "Plan with local guides",
      "Join pre-arranged activities with consent",
      "Follow community guidance",
    ],
  },

  // CENTRAL ETHIOPIA
  {
    id: "wenchi",
    name: "Wenchi Crater Lake",
    group: "central-ethiopia",
    region: "Central Ethiopia",
    category: "Lake and nature",
    coordinates: [8.78, 37.88],
    tagline: "Discover a crater lake and surrounding highlands",
    description:
      "Explore the Wenchi area with local guidance and verify walking, riding, and lake-access arrangements before travel.",
    duration: "1 day",
    bestTime: "Check local weather",
    price: 4500,
    image: "/images/wenchi.jpg",
    highlights: ["Crater lake", "Highland walks", "Local guides"],
    itinerary: [
      "Arrange local transport",
      "Explore approved routes",
      "Respect community and environmental guidance",
    ],
  },

  // SOUTHWEST ETHIOPIA
  {
    id: "kaffa",
    name: "Kaffa Coffee Landscapes",
    group: "southwest-ethiopia",
    region: "South West Ethiopia",
    category: "Nature and coffee heritage",
    coordinates: [7.25, 36.25],
    tagline: "Explore forest landscapes and coffee heritage",
    description:
      "Discover the region's coffee-growing landscapes through locally arranged visits and responsible forest tourism.",
    duration: "2–3 days",
    bestTime: "Confirm local access",
    price: 6500,
    image: "/images/kaffa.jpg",
    highlights: ["Coffee heritage", "Forest landscapes", "Local producers"],
    itinerary: [
      "Arrange a local host",
      "Learn about coffee cultivation",
      "Follow forest conservation guidance",
    ],
  },

  // SOMALI
  {
    id: "kebri-dehar",
    name: "Kebri Dehar and Somali Region",
    group: "somali",
    region: "Somali",
    category: "Regional culture",
    coordinates: [6.73, 44.27],
    tagline: "Learn about eastern Ethiopia's landscapes and culture",
    description:
      "Plan carefully with local advice and verify security, transport, accommodation, and access before travelling.",
    duration: "Flexible",
    bestTime: "Confirm current travel advice",
    price: 6000,
    image: "/images/somali-region.jpg",
    highlights: ["Regional culture", "Local markets", "Landscape discovery"],
    itinerary: [
      "Check current travel guidance",
      "Arrange local transport",
      "Follow local advice",
    ],
  },

  // TIGRAY
  {
    id: "axum",
    name: "Axum",
    group: "tigray",
    region: "Tigray",
    category: "History and archaeology",
    coordinates: [14.12, 38.72],
    tagline: "Trace the history of an ancient kingdom",
    description:
      "Explore Aksumite heritage and archaeological sites only where access is currently permitted.",
    duration: "1–2 days",
    bestTime: "Confirm current travel advice and site access",
    price: 7000,
    image: "/images/axum.jpg",
    highlights: ["Ancient stelae", "Archaeological heritage", "Local history"],
    itinerary: [
      "Verify access before travel",
      "Visit open heritage sites",
      "Consult local guides",
    ],
  },

  // BENISHANGUL-GUMUZ
  {
    id: "assosa",
    name: "Assosa",
    group: "benishangul-gumuz",
    region: "Benishangul-Gumuz",
    category: "Regional discovery",
    coordinates: [10.07, 34.55],
    tagline: "Discover western Ethiopia",
    description:
      "Use Assosa as a starting point for learning about regional landscapes and cultures, subject to current travel advice.",
    duration: "1–2 days",
    bestTime: "Check current local conditions",
    price: 5000,
    image: "/images/assosa.jpg",
    highlights: ["Regional landscapes", "Local markets", "Cultural discovery"],
    itinerary: [
      "Confirm transport and access",
      "Explore accessible local sites",
      "Follow community guidance",
    ],
  },

  // GAMBELLA
  {
    id: "gambella",
    name: "Gambella National Park Area",
    group: "gambella",
    region: "Gambella",
    category: "Nature and wildlife",
    coordinates: [8.25, 34.6],
    tagline: "Discover western Ethiopia's natural landscapes",
    description:
      "Wildlife trips require current park information, appropriate permits, experienced guides, and careful seasonal planning.",
    duration: "2–4 days",
    bestTime: "Confirm seasonal and park conditions",
    price: 10000,
    image: "/images/gambella.jpg",
    highlights: [
      "Natural landscapes",
      "Wildlife habitats",
      "Guided excursions",
    ],
    itinerary: [
      "Check park status and permits",
      "Arrange an experienced guide",
      "Follow conservation rules",
    ],
  },

  // HARARI AND DIRE DAWA
  {
    id: "harar",
    name: "Harar Jugol",
    group: "harari-dire-dawa",
    region: "Harari",
    category: "History and culture",
    coordinates: [9.31, 42.12],
    tagline: "Explore a historic walled city",
    description:
      "Discover Harar's lanes, markets, architecture, and cultural history with respectful local guidance.",
    duration: "1–2 days",
    bestTime: "Check local conditions",
    price: 6500,
    image: "/images/harar.jpg",
    highlights: [
      "Historic old town",
      "Markets and crafts",
      "Local food and coffee",
    ],
    itinerary: [
      "Walk the old town with a guide",
      "Visit accessible heritage sites",
      "Explore local markets",
    ],
  },
  {
    id: "dire-dawa",
    name: "Dire Dawa",
    group: "harari-dire-dawa",
    region: "Dire Dawa",
    category: "City and architecture",
    coordinates: [9.6, 41.85],
    tagline: "Discover a distinctive eastern Ethiopian city",
    description:
      "Explore Dire Dawa's urban character, markets, and architecture while checking local conditions and transport options.",
    duration: "1–2 days",
    bestTime: "Check local weather",
    price: 4500,
    image: "/images/dire-dawa.jpg",
    highlights: ["City architecture", "Local markets", "Regional food"],
    itinerary: [
      "Explore central areas",
      "Visit local markets",
      "Plan the next journey",
    ],
  },

  // MONASTERIES AND RELIGIOUS HERITAGE (verify local access before travel)
  { id: "uda-ki-dane-mihret", name: "Ura Kidane Mihret Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.70, 37.28], tagline: "Lake Tana monastic heritage", description: "Historic monastery on the Zege Peninsula of Lake Tana. Confirm boat access, opening hours and visitor rules locally.", descriptionAm: 'በጣና ሐይቅ የዜጌ ባሕረ ገብ መሬት ላይ የሚገኝ ታሪካዊ ገዳም ነው። የጀልባ መጓጓዣን፣ የጉብኝት ሰዓትን እና የገዳሙን የጎብኚ ደንቦች ከመሄድዎ በፊት ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/lake-tana.jpg", highlights: ["Lake Tana", "Religious art", "Monastic heritage"], itinerary: ["Arrange a licensed local boat", "Confirm monastery access", "Respect religious customs"] },
  { id: "debre-mariam", name: "Debre Maryam Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.60, 37.36], tagline: "Historic Lake Tana monastery", description: "Historic Lake Tana island monastery. Arrange access with local guides and respect religious restrictions.", descriptionAm: 'በጣና ሐይቅ ደሴት ላይ የሚገኝ ጥንታዊ ገዳም ነው። በአካባቢው ካሉ መሪዎች ጋር የጉዞ ዝግጅት ያድርጉ እና የሃይማኖታዊ ሥርዓቶችን ያክብሩ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/lake-tana.jpg", highlights: ["Lake Tana", "Monastic heritage"], itinerary: ["Arrange boat transport", "Confirm visitor eligibility", "Follow monastery guidance"] },
  { id: "kebran-gabriel", name: "Kebran Gabriel Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.62, 37.48], tagline: "Historic monastery on Lake Tana", description: "Lake Tana monastery; access may be restricted by religious custom. Confirm eligibility and schedules before travel.", descriptionAm: 'በጣና ሐይቅ ላይ የሚገኝ በታሪክና በሃይማኖታዊ ቅርሶች የታወቀ ገዳም ነው። የጎብኚዎች መግቢያ በልማድ ሊገደብ ስለሚችል የመግቢያ ፈቃድን አስቀድመው ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/lake-tana.jpg", highlights: ["Lake Tana", "Religious heritage"], itinerary: ["Confirm access rules", "Arrange local transport", "Respect monastic customs"] },
  { id: "tana-qirqos", name: "Tana Qirqos Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [12.02, 37.28], tagline: "Lake Tana island heritage", description: "Historic monastery on Lake Tana. Confirm visitor access and local arrangements in advance.", descriptionAm: 'በጣና ሐይቅ ውስጥ የሚገኝ ታሪካዊ የሃይማኖት ማዕከል ነው። ቦታውን ለመጎብኘት የጀልባ መጓጓዣን እና የአካባቢውን የመግቢያ መመሪያ ቀድመው ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/lake-tana.jpg", highlights: ["Island scenery", "Religious heritage"], itinerary: ["Check local access", "Arrange boat transport", "Follow visitor guidance"] },
  { id: "debresina-mariam", name: "Debre Sina Maryam Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.76, 37.30], tagline: "Lake Tana religious heritage", description: "Lake Tana religious heritage site. Confirm boat route and visitor access locally.", descriptionAm: 'በጣና ሐይቅ አካባቢ የሚገኝ ታሪካዊ የኢትዮጵያ ኦርቶዶክስ ቅርስ ነው። የጀልባ መስመርንና የጎብኚዎችን መግቢያ ከአካባቢው ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/lake-tana.jpg", highlights: ["Lake Tana", "Monastery visit"], itinerary: ["Check boat availability", "Confirm visitor access", "Respect local customs"] },
  { id: "debre-libanos", name: "Debre Libanos Monastery", group: "oromia", region: "Oromia", category: "Monastery", coordinates: [9.71, 38.86], tagline: "Historic monastery near Jemma Gorge", description: "Important Ethiopian Orthodox monastery north of Addis Ababa, near the Jemma Gorge. Confirm current access and etiquette.", descriptionAm: 'ደብረ ሊባኖስ ከአዲስ አበባ በስተሰሜን በጀማ ሸለቆ አቅራቢያ የሚገኝ ታዋቂ ገዳም ነው። በኢትዮጵያ የመንፈሳዊ ትምህርትና የገዳማዊ ባህል ታሪክ ውስጥ ትልቅ ቦታ አለው።', duration: "1 day", bestTime: "Confirm locally", price: 2500, image: "/images/debre-libanos.jpg", highlights: ["Monastic history", "Jemma Gorge", "Highland scenery"], itinerary: ["Visit with local guidance", "Explore permitted areas", "Respect religious customs"] },
  { id: "zeway-mariam", name: "Zeway Mariam Monastery", group: "oromia", region: "Oromia", category: "Monastery", coordinates: [7.93, 38.72], tagline: "Religious heritage near Lake Ziway", description: "Monastery in the Lake Ziway area. Verify transport and permitted visitor areas locally.", descriptionAm: 'በዝዋይ ሐይቅ አካባቢ የሚገኝ የሃይማኖት ቅርስ ነው። የመጓጓዣ አማራጮችንና ለጎብኚዎች የተፈቀዱ ቦታዎችን በአካባቢው ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1200, image: "/images/lake-tana.jpg", highlights: ["Lake landscape", "Religious heritage"], itinerary: ["Confirm location and access", "Arrange local guidance", "Respect site rules"] },
  { id: "gishen-mariam", name: "Gishen Mariam Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.12, 39.77], tagline: "Highland pilgrimage site", description: "Pilgrimage site in the Amhara highlands. Check pilgrimage dates, road conditions and access before travelling.", descriptionAm: 'ግሸን ማርያም በአማራ ክልል የሚገኝ የሐጅና የጸሎት ስፍራ ነው። የበዓል ቀናትን፣ የመንገድ ሁኔታን እና የጉብኝት ደንቦችን ከመጓዝዎ በፊት ያረጋግጡ።', duration: "1–2 days", bestTime: "Check pilgrimage calendar", price: 2500, image: "/images/lalibela.jpg", highlights: ["Pilgrimage", "Highland scenery"], itinerary: ["Check festival dates", "Confirm route and access", "Follow religious etiquette"] },
  { id: "waldiba", name: "Waldiba Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [12.10, 38.20], tagline: "Remote monastic heritage", description: "Remote monastic site with access constraints. Arrange travel with local authorities and respect monastic rules.", descriptionAm: 'ዋልድባ ገዳም በጥልቅ ገዳማዊ ሕይወትና በረጅም መንፈሳዊ ታሪክ የሚታወቅ ስፍራ ነው። መንገድን፣ ፈቃድንና የገዳሙን ሕጎች ከአካባቢው ባለሥልጣናት ጋር ያረጋግጡ።', duration: "Confirm locally", bestTime: "Confirm locally", price: 3000, image: "/images/lalibela.jpg", highlights: ["Monastic tradition", "Remote highlands"], itinerary: ["Contact local authorities", "Confirm route and permissions", "Travel with local guidance"] },
  { id: "debredamo", name: "Debre Damo Monastery", group: "tigray", region: "Tigray", category: "Monastery", coordinates: [14.37, 39.29], tagline: "Historic mountaintop monastery", description: "Historic mountaintop monastery; access is traditionally restricted to men and requires a rope ascent. Verify current rules and safety before planning.", descriptionAm: 'ደብረ ዳሞ በትግራይ ክልል በጠፍጣፋ የተራራ ጫፍ ላይ የሚገኝ ጥንታዊ ገዳም ነው። መድረሻው ገደል ላይ በገመድ መውጣትን ይጠይቃል፤ የመግቢያ ገደቦችንና የደህንነት ሁኔታን በቅድሚያ ያረጋግጡ።', duration: "Confirm locally", bestTime: "Confirm access and safety", price: 3000, image: "/images/axum.jpg", highlights: ["Ancient monastery", "Mountain setting"], itinerary: ["Verify eligibility and current access", "Use qualified local guidance", "Do not attempt unsafe ascent"] },
  { id: "abuna-yemata-guh", name: "Abuna Yemata Guh", group: "tigray", region: "Tigray", category: "Rock-hewn church and monastery", coordinates: [13.93, 39.10], tagline: "Cliffside rock-hewn church", description: "Rock-hewn church in the Gheralta area involving exposed climbing. Use qualified local guides and assess safety and access.", descriptionAm: 'አቡነ የማታ ጉህ በገራልታ አካባቢ በገደል ውስጥ የተቀረጸ ታሪካዊ ቤተ ክርስቲያን ነው። መድረሻው አደገኛ መውጣት ሊኖረው ስለሚችል ብቃት ካለው የአካባቢ መሪ ጋር ብቻ ይጓዙ እና የደህንነት ሁኔታን ያረጋግጡ።', duration: "1 day", bestTime: "Confirm safety and access", price: 2500, image: "/images/axum.jpg", highlights: ["Rock-hewn architecture", "Gheralta landscape"], itinerary: ["Confirm local security and route", "Use an experienced guide", "Avoid unsafe climbing conditions"] },
  { id: "aksum-tsion", name: "Church of Our Lady Mary of Zion", group: "tigray", region: "Tigray", category: "Church and monastery", coordinates: [14.13, 38.72], tagline: "Major religious site in Axum", description: "Major Ethiopian Orthodox religious site in Axum. Visitor access to individual buildings is restricted; confirm current rules.", descriptionAm: 'በአክሱም የሚገኘው የጽዮን ቅድስት ማርያም ቤተ ክርስቲያን በኢትዮጵያ ኦርቶዶክስ ታሪክ ውስጥ ታላቅ ሃይማኖታዊ ቦታ አለው። የተወሰኑ ሕንፃዎች መግቢያ ሊገደብ ስለሚችል የጎብኚ ደንቦችን ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/axum.jpg", highlights: ["Axum heritage", "Religious history"], itinerary: ["Check permitted visitor areas", "Visit with local guidance", "Respect religious restrictions"] },
  { id: "genete-mariam", name: "Genete Maryam Church", group: "amhara", region: "Amhara", category: "Rock-hewn church", coordinates: [12.05, 39.12], tagline: "Historic rock-hewn church", description: "Historic rock-hewn church in the Lalibela area. Confirm access and guide arrangements locally.", descriptionAm: 'ገነተ ማርያም በላሊበላ አካባቢ የሚገኝ ታሪካዊ የድንጋይ ቤተ ክርስቲያን ነው። የቦታውን መግቢያና የመሪ አገልግሎት በአካባቢው ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/lalibela.jpg", highlights: ["Rock-hewn architecture", "Religious heritage"], itinerary: ["Arrange a local guide", "Confirm site access", "Respect religious customs"] },
  { id: "yeha-temple", name: "Yeha Archaeological Site", group: "tigray", region: "Tigray", category: "Ancient heritage", coordinates: [14.28, 39.02], tagline: "Ancient pre-Aksumite heritage", description: "Ancient pre-Aksumite heritage site. Check current access and local security guidance before travel.", descriptionAm: 'የይሐ ጥንታዊ ቅርስ ከአክሱማዊ ሥልጣኔ በፊት የነበረውን ታሪክ ያሳያል። የጉብኝት ፈቃድን፣ የአካባቢ ደህንነትንና የቅርስ ጥበቃ መመሪያዎችን ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/axum.jpg", highlights: ["Ancient architecture", "Archaeological heritage"], itinerary: ["Check access and safety", "Arrange local guidance", "Follow site preservation rules"] },
  { id: "entoto-mariam", name: "Entoto Maryam Church", group: "harari-dire-dawa", region: "Addis Ababa", category: "Church and heritage", coordinates: [9.07, 38.77], tagline: "Historic church in the Entoto hills", description: "Historic church and heritage site in the Entoto hills. Check opening hours and local visitor guidance.", descriptionAm: 'እንጦጦ ማርያም በአዲስ አበባ እንጦጦ ኮረብታዎች ላይ የሚገኝ ታሪካዊ ቤተ ክርስቲያን ነው። የአካባቢውን ታሪክ ለማወቅ የጉብኝት ሰዓትንና የመግቢያ መመሪያዎችን ያረጋግጡ።', duration: "Half day", bestTime: "Confirm locally", price: 1000, image: "/images/ethiopia.jpg", highlights: ["Entoto hills", "Religious heritage"], itinerary: ["Check opening hours", "Explore permitted areas", "Respect site rules"] },
  { id: "medhane-alem-adigrat", name: "Medhane Alem Church, Adigrat area", group: "tigray", region: "Tigray", category: "Church and heritage", coordinates: [14.28, 39.46], tagline: "Religious heritage in the Adigrat area", description: "Religious heritage listing; confirm exact site, current access and local safety conditions before visiting.", descriptionAm: 'በአድግራት አካባቢ ያለው መድኃኔ ዓለም የሃይማኖት ቅርስ ነው። ትክክለኛውን ቦታ፣ የአሁኑን የመዳረሻ ሁኔታና የአካባቢ ደህንነት ከመጓዝዎ በፊት ያረጋግጡ።', duration: "Confirm locally", bestTime: "Confirm locally", price: 1200, image: "/images/axum.jpg", highlights: ["Religious heritage", "Local culture"], itinerary: ["Confirm exact site locally", "Check access and safety", "Follow local guidance"] },


  { id: "narga-selassie", name: "Narga Selassie Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.85, 37.25], tagline: "Island monastery on Lake Tana", description: "A historic monastery on Dek Island in Lake Tana, known for its religious heritage and forested island setting. Confirm boat access and visitor rules locally.", descriptionAm: "ናርጋ ሥላሴ በጣና ሐይቅ ደቅ ደሴት ላይ የሚገኝ ታሪካዊ ገዳም ነው። በሃይማኖታዊ ቅርሶቹና በደን የተከበበው የደሴት አካባቢ ይታወቃል። የጀልባ መጓጓዣንና የጎብኚ ደንቦችን ያረጋግጡ።", duration: "Half to full day", bestTime: "Confirm locally", price: 1800, image: "/images/lake-tana.jpg", highlights: ["Lake Tana", "Island heritage", "Historic church"], itinerary: ["Arrange a boat with a local operator", "Confirm access with local guides", "Respect sacred areas"] },
  { id: "dega-estifanos", name: "Dega Estifanos Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.72, 37.25], tagline: "Historic monastery on a Lake Tana island", description: "A monastery associated with the historic religious and royal heritage of Lake Tana. Access is subject to local religious customs and should be confirmed in advance.", descriptionAm: "ደጋ እስጢፋኖስ ከጣና ሐይቅ ታሪካዊ የሃይማኖትና የንጉሣዊ ቅርስ ጋር የተያያዘ ገዳም ነው። የመግቢያ ሁኔታ በአካባቢው ልማድ ሊወሰን ስለሚችል ቀድመው ያረጋግጡ።", duration: "Full day", bestTime: "Confirm locally", price: 2000, image: "/images/lake-tana.jpg", highlights: ["Lake island", "Religious history", "Royal heritage"], itinerary: ["Arrange boat transport", "Confirm visitor eligibility", "Follow monastery guidance"] },
  { id: "azwa-mariam", name: "Azwa Mariam Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.70, 37.29], tagline: "Sacred heritage on Zege Peninsula", description: "A historic monastery in the Lake Tana and Zege Peninsula heritage landscape. Confirm the route, access, and local visitor guidance before travel.", descriptionAm: "አዝዋ ማርያም በጣና ሐይቅና በዜጌ ባሕረ ገብ መሬት የቅርስ አካባቢ የሚገኝ ገዳም ነው። መንገዱን፣ መግቢያውንና የአካባቢ መመሪያዎችን ያረጋግጡ።", duration: "Half day", bestTime: "Confirm locally", price: 1500, image: "/images/lake-tana.jpg", highlights: ["Zege Peninsula", "Religious art", "Forest setting"], itinerary: ["Confirm the walking route", "Ask about access rules", "Respect sacred spaces"] },
  { id: "debre-sina-mariam-gorgora", name: "Debre Sina Maryam, Gorgora", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [12.25, 37.30], tagline: "Historic church on Lake Tana's northern shore", description: "A historic round church and monastic site near Gorgora, associated with traditional church architecture and mural heritage. Confirm current access locally.", descriptionAm: "ደብረ ሲና ማርያም በጎርጎራ አቅራቢያ የሚገኝ ታሪካዊ ክብ ቤተ ክርስቲያንና የገዳም ቅርስ ነው። ከባህላዊ የቤተ ክርስቲያን ሕንፃ አሠራርና ከግድግዳ ሥዕሎች ጋር ይያያዛል። የአሁኑን መግቢያ ያረጋግጡ።", duration: "Half day", bestTime: "Confirm locally", price: 1400, image: "/images/lake-tana.jpg", highlights: ["Traditional architecture", "Historic murals", "Lake Tana"], itinerary: ["Arrange local transport", "Confirm opening arrangements", "Respect church customs"] },
  { id: "ashetan-mariam", name: "Ashetan Maryam Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [12.02, 39.05], tagline: "Mountain monastery near Lalibela", description: "A highland monastery above the Lalibela area, visited for its religious significance and mountain views. Check trail conditions and access with local guides.", descriptionAm: "አሸተን ማርያም በላሊበላ አካባቢ ከፍ ባለ ተራራ ላይ የሚገኝ ገዳም ነው። በመንፈሳዊ አስፈላጊነቱና በተራራ እይታው ይታወቃል። የእግር መንገድንና የመግቢያ ሁኔታን ከአካባቢ መሪዎች ጋር ያረጋግጡ።", duration: "Half to full day", bestTime: "Check weather and trail", price: 2200, image: "/images/lalibela.jpg", highlights: ["Mountain views", "Pilgrimage", "Highland heritage"], itinerary: ["Arrange a local guide", "Check trail conditions", "Respect religious customs"] },
  { id: "yemrehanna-kristos", name: "Yemrehanna Kristos Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [12.12, 38.02], tagline: "Historic church in a cave setting", description: "A celebrated historic church and monastery in the Lalibela region, known for its distinctive construction and religious heritage. Verify route and opening arrangements before travelling.", descriptionAm: "ይምርሃነ ክርስቶስ በላሊበላ አካባቢ የሚገኝ ታዋቂ ታሪካዊ ቤተ ክርስቲያንና ገዳም ነው። በልዩ የሕንፃ አሠራሩና በመንፈሳዊ ቅርሱ ይታወቃል። መንገዱንና የጉብኝት ሁኔታን አስቀድመው ያረጋግጡ።", duration: "Half to full day", bestTime: "Confirm locally", price: 2200, image: "/images/lalibela.jpg", highlights: ["Historic architecture", "Religious heritage", "Lalibela region"], itinerary: ["Arrange local transport", "Confirm site access", "Follow site rules"] },
  { id: "dima-giyorgis", name: "Dima Giyorgis Monastery", group: "amhara", region: "Amhara", category: "Monastery", coordinates: [11.45, 36.85], tagline: "Northwestern Ethiopian monastic heritage", description: "A historic Ethiopian Orthodox monastic heritage site in the northwest. Confirm the exact route, current access, and visitor arrangements with local authorities before travel.", descriptionAm: "ዲማ ጊዮርጊስ በሰሜን ምዕራብ ኢትዮጵያ የሚገኝ የኢትዮጵያ ኦርቶዶክስ ገዳማዊ ቅርስ ነው። ከመጓዝዎ በፊት ትክክለኛውን መንገድ፣ የአሁኑን የመግቢያ ሁኔታና የጎብኚ ዝግጅቶችን ከአካባቢ ባለሥልጣናት ያረጋግጡ።", duration: "Confirm locally", bestTime: "Confirm locally", price: 1800, image: "/images/lake-tana.jpg", highlights: ["Monastic heritage", "Northwestern Ethiopia"], itinerary: ["Confirm exact location", "Arrange local guidance", "Respect sacred spaces"] },
  { id: "aba-garima", name: "Aba Garima Monastery", group: "tigray", region: "Tigray", category: "Monastery", coordinates: [14.28, 38.86], tagline: "Ancient monastic heritage near Adwa", description: "Aba Garima Monastery near Adwa is associated with early Ethiopian Christian monastic history and ancient manuscript traditions. Confirm current access and local conditions.", descriptionAm: "አባ ገሪማ ገዳም በአድዋ አካባቢ የሚገኝ ከጥንታዊ የኢትዮጵያ ክርስትናና ከብራና መጻሕፍት ባህል ጋር የተያያዘ ቅርስ ነው። የአሁኑን የመግቢያ ሁኔታና የአካባቢ ሁኔታ ያረጋግጡ።", duration: "Half day", bestTime: "Confirm locally", price: 1800, image: "/images/axum.jpg", highlights: ["Ancient manuscripts", "Monastic history", "Tigray heritage"], itinerary: ["Arrange local guidance", "Confirm site access", "Respect sacred spaces"] },
  { id: "ziquala-mariam", name: "Mount Zuqualla / Zuquala Maryam Monastery", group: "oromia", region: "Oromia", category: "Monastery", coordinates: [8.55, 38.82], tagline: "Mountain monastery south of Addis Ababa", description: "A monastic and pilgrimage landscape on Mount Zuqualla, known for its crater lake and spiritual traditions. Confirm route, weather, and local access before travel.", descriptionAm: "ዙቋላ ተራራ በአዲስ አበባ ደቡብ አቅጣጫ የሚገኝ የገዳምና የሐጅ ስፍራ ነው። በጉድጓድ ሐይቁና በመንፈሳዊ ባህሉ ይታወቃል። መንገድን፣ የአየር ሁኔታንና የመግቢያ ፈቃድን ያረጋግጡ።", duration: "1 day", bestTime: "Check weather", price: 2000, image: "/images/wenchi.jpg", highlights: ["Mountain landscape", "Crater lake", "Pilgrimage"], itinerary: ["Check route and weather", "Use local guidance", "Respect sacred areas"] },
  { id: "kidanemehret-ziway", name: "Kidane Mihret Monastery, Lake Ziway area", group: "oromia", region: "Oromia", category: "Monastery", coordinates: [7.93, 38.72], tagline: "Monastic heritage around Lake Ziway", description: "A religious heritage listing in the Lake Ziway area. Confirm the exact site, transport, and permitted visitor access with local sources.", descriptionAm: "በዝዋይ ሐይቅ አካባቢ የሚገኝ የሃይማኖት ቅርስ ነው። ትክክለኛውን ቦታ፣ መጓጓዣንና ለጎብኚዎች የተፈቀደውን መግቢያ ከአካባቢው ምንጮች ያረጋግጡ።", duration: "Half day", bestTime: "Confirm locally", price: 1200, image: "/images/lake-tana.jpg", highlights: ["Lake landscape", "Local religious heritage"], itinerary: ["Confirm exact location", "Arrange local guidance", "Respect site rules"] },
  { id: "medhane-alem-bale", name: "Medhane Alem Monastery, Bale Highlands", group: "oromia", region: "Oromia", category: "Monastery", coordinates: [7.1, 39.8], tagline: "Religious heritage in the Bale highlands", description: "A regional religious-heritage listing in the Bale highlands. Confirm the precise location and visitor access with local authorities before making travel plans.", descriptionAm: "በባሌ ደጋማ አካባቢ የሚገኝ የሃይማኖት ቅርስ መዳረሻ ነው። ጉዞ ከማቀድዎ በፊት ትክክለኛውን ቦታና የጎብኚ መግቢያ ከአካባቢ ባለሥልጣናት ያረጋግጡ።", duration: "Confirm locally", bestTime: "Confirm locally", price: 1500, image: "/images/bale-mountains.jpg", highlights: ["Bale highlands", "Local heritage"], itinerary: ["Verify exact location", "Check road conditions", "Follow local guidance"] },
  { id: "mihur-eyasus", name: "Mihur Eyesus Monastery", group: "south-ethiopia", region: "South Ethiopia", category: "Monastery", coordinates: [7.2, 37.8], tagline: "Religious heritage in southern Ethiopia", description: "A southern Ethiopian religious heritage site included for discovery; confirm the exact location, access, and local guidance before travelling.", descriptionAm: "ምሁር ኢየሱስ በደቡብ ኢትዮጵያ የሚገኝ የሃይማኖት ቅርስ መዳረሻ ነው። ከመጓዝዎ በፊት ትክክለኛውን ቦታ፣ የመግቢያ ሁኔታንና የአካባቢ መመሪያን ያረጋግጡ።", duration: "Confirm locally", bestTime: "Confirm locally", price: 1500, image: "/images/omo-valley.jpg", highlights: ["Southern Ethiopia", "Religious heritage"], itinerary: ["Confirm exact site", "Ask local authorities", "Respect local customs"] },
  { id: "birbra-mariam", name: "Birbra Maryam Monastery", group: "south-ethiopia", region: "South Ethiopia", category: "Monastery", coordinates: [6.9, 37.6], tagline: "A southern pilgrimage and heritage site", description: "A southern Ethiopian Orthodox heritage listing. Verify the exact location and current visitor arrangements with local sources.", descriptionAm: "ብርብራ ማርያም በደቡብ ኢትዮጵያ የሚገኝ የኦርቶዶክስ ቅርስ መዳረሻ ነው። ትክክለኛውን ቦታና የጎብኚ ዝግጅቶችን ከአካባቢው ምንጮች ያረጋግጡ።", duration: "Confirm locally", bestTime: "Confirm locally", price: 1500, image: "/images/omo-valley.jpg", highlights: ["Regional heritage", "Pilgrimage tradition"], itinerary: ["Verify location", "Check visitor access", "Follow local guidance"] },
  { id: "entoto-st-mary", name: "Entoto Maryam Heritage Site", group: "harari-dire-dawa", region: "Addis Ababa", category: "Monastery and church heritage", coordinates: [9.07, 38.77], tagline: "Historic church in the Entoto hills", description: "A historic religious heritage site in the Entoto hills above Addis Ababa. Check opening hours and visitor guidance locally.", descriptionAm: "እንጦጦ ማርያም ከአዲስ አበባ በላይ በእንጦጦ ኮረብታዎች ላይ የሚገኝ ታሪካዊ የሃይማኖት ቅርስ ነው። የመክፈቻ ሰዓትንና የጎብኚ መመሪያዎችን በአካባቢው ያረጋግጡ።", duration: "Half day", bestTime: "Confirm locally", price: 1000, image: "/images/ethiopia.jpg", highlights: ["Entoto hills", "History", "City views"], itinerary: ["Check opening hours", "Explore permitted areas", "Respect sacred spaces"] },

];

/**
 * Find a destination by ID.
 * Returns null when the ID is invalid or not found.
 */
export function getDestination(id) {
  if (typeof id !== "string" || !id.trim()) {
    return null;
  }

  return destinations.find((destination) => destination.id === id) ?? null;
}

/**
 * Find a destination group by ID.
 * Returns null when the ID is invalid or not found.
 */
export function getGroup(groupId) {
  if (typeof groupId !== "string" || !groupId.trim()) {
    return null;
  }

  return destinationGroups.find((group) => group.id === groupId) ?? null;
}

/**
 * Get destinations for a specific group.
 * Returns an empty array for an invalid or unknown group ID.
 */
export function getDestinationsByGroup(groupId) {
  if (typeof groupId !== "string" || !groupId.trim()) {
    return [];
  }

  return destinations.filter((destination) => destination.group === groupId);
}

/**
 * Validate destination IDs, groups, prices, coordinates, and image paths.
 * Returns an array of error messages. An empty array means the checks passed.
 */
export function validateDestinations() {
  const errors = [];
  const groupIds = new Set();
  const destinationIds = new Set();

  for (const group of destinationGroups) {
    if (
      typeof group.id !== "string" ||
      !group.id.trim() ||
      typeof group.name !== "string" ||
      !group.name.trim()
    ) {
      errors.push("Every destination group must have a valid ID and name.");
      continue;
    }

    if (groupIds.has(group.id)) {
      errors.push(`Duplicate destination group ID: ${group.id}`);
    }

    groupIds.add(group.id);
  }

  for (const destination of destinations) {
    const label = destination?.id || destination?.name || "Unknown destination";

    if (
      !destination ||
      typeof destination.id !== "string" ||
      !destination.id.trim() ||
      typeof destination.name !== "string" ||
      !destination.name.trim()
    ) {
      errors.push(`${label}: missing or invalid destination ID or name.`);
      continue;
    }

    if (destinationIds.has(destination.id)) {
      errors.push(`Duplicate destination ID: ${destination.id}`);
    }

    destinationIds.add(destination.id);

    if (!groupIds.has(destination.group)) {
      errors.push(
        `${label}: unknown destination group "${destination.group}".`,
      );
    }

    if (
      typeof destination.price !== "number" ||
      !Number.isFinite(destination.price) ||
      destination.price <= 0
    ) {
      errors.push(`${label}: price must be a positive number.`);
    }

    // Unknown or disputed coordinates may remain null; never invent a map pin.
    // If coordinates are supplied, validate both values and their geographic ranges.
    if (
      destination.coordinates !== null &&
      (!Array.isArray(destination.coordinates) ||
        destination.coordinates.length !== 2 ||
        !destination.coordinates.every(
          (coordinate) =>
            typeof coordinate === "number" && Number.isFinite(coordinate),
        ) ||
        destination.coordinates[0] < -90 ||
        destination.coordinates[0] > 90 ||
        destination.coordinates[1] < -180 ||
        destination.coordinates[1] > 180)
    ) {
      errors.push(`${label}: invalid latitude or longitude.`);
    }

    if (
      typeof destination.image !== "string" ||
      !destination.image.startsWith("/images/") ||
      destination.image.length <= "/images/".length
    ) {
      errors.push(`${label}: image must be a valid /images/ path.`);
    }

    if (!Array.isArray(destination.highlights)) {
      errors.push(`${label}: highlights must be an array.`);
    }

    if (!Array.isArray(destination.itinerary)) {
      errors.push(`${label}: itinerary must be an array.`);
    }
  }

  return errors;
}


// Amharic descriptions are part of each destination record and are copied into PostgreSQL by prisma/seed.mjs.
const destinationDescriptionsAm = {
  "bahir-dar": "ባሕር ዳር በጣና ሐይቅ ዳርቻ የምትገኝ ውብ ከተማ ናት። ጎብኚዎች የሐይቁን ደሴቶች፣ ባህላዊ ቅርሶችንና የውሃ ዳርቻ እይታዎችን በአካባቢ መመሪያ ሊያዩ ይችላሉ።",
  "blue-nile-falls": "የጥቁር አባይ ፏፏቴ (ጢስ አባይ) በውሃ ፍሰቱና በተፈጥሮ ውበቱ የሚታወቅ መዳረሻ ነው። የውሃ መጠንን፣ የመንገድ ሁኔታንና የመግቢያ መመሪያዎችን ከጉዞ በፊት ያረጋግጡ።",
  "gondar": "ጎንደር በፋሲል ግቢና በንጉሣዊ ቤተ መንግሥቶቿ የምትታወቅ ታሪካዊ ከተማ ናት። ጎብኚዎች የኢትዮጵያን የንጉሥ ዘመን ሕንፃዎች፣ ባህልና የአካባቢ ገበያዎች ሊያስሱ ይችላሉ።",
  "debre-markos": "ደብረ ማርቆስ በምሥራቅ ጎጃም የምትገኝ የደጋማ አካባቢ ከተማ ናት። ለአካባቢው ተፈጥሮ፣ ገበያዎችና ባህላዊ ሕይወት ጉብኝት መነሻ ልትሆን ትችላለች።",
  "debre-dima": "ደብረ ዲማ የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ገዳም ነው። ከመጓዝዎ በፊት ትክክለኛውን ቦታ፣ መንገድና የጎብኚ ፈቃድ ከአካባቢ ምንጮች ያረጋግጡ።",
  "gish-abay": "ግሽ አባይ በወንዝ ምንጭና በደጋማ መልክዓ ምድር የሚታወቅ አካባቢ ነው። ተፈጥሮንና የአካባቢ ቅርሶችን ሲጎበኙ የአካባቢውን ልማድ ያክብሩ እና የመንገድ ሁኔታን ያረጋግጡ።",
  "lalibela": "ላሊበላ ከድንጋይ ተቆርጠው በተሠሩ ታሪካዊ አብያተ ክርስቲያናትና በሕያው መንፈሳዊ ባህሏ የታወቀች ከተማ ናት። በባለሙያ መሪ የተፈቀዱ ቦታዎችን በአክብሮት ይጎብኙ።",
  "simien-mountains": "የስሜን ተራሮች ብሔራዊ ፓርክ አስደናቂ ገደላማ እይታዎች፣ የእግር ጉዞ መንገዶችና የደጋ ዱር እንስሳት ያሉበት ተፈጥሯዊ ሀብት ነው። የፓርኩን ሕጎች፣ የአየር ሁኔታና የደህንነት ምክር ያረጋግጡ።",
  "menz-guassa": "የመንዝና ጉዋሳ ደጋማ አካባቢ በሰፊ ሣር ሜዳዎች፣ በተራራማ እይታና በአካባቢ የጥበቃ ባህል ይታወቃል። የጉዞ መንገድንና የአካባቢ መመሪያን አስቀድመው ያረጋግጡ።",
  "debre-birhan": "ደብረ ብርሃን በቀዝቃዛ የደጋ አየር ሁኔታና በዙሪያዋ ያሉ የተፈጥሮ መልክዓ ምድሮች የምትታወቅ ከተማ ናት። የአካባቢ ገበያዎችንና የደጋ ጉዞ መንገዶችን ለማወቅ ጥሩ መነሻ ናት።",
  "dessie-kombolcha": "ደሴና ኮምቦልቻ በዋና የንግድ መንገድ ላይ ያሉ ከተሞች ሲሆኑ የደጋ እይታዎችን፣ የአካባቢ ገበያዎችንና የባህል ሕይወትን ለማወቅ ያግዛሉ። የአሁኑን የመንገድና የደህንነት ሁኔታ ያረጋግጡ።",
  "lake-hayq": "ሐይቅ ሐይቅ በውሃ ዳርቻውና በኢስጢፋኖስ ገዳም ቅርስ የሚታወቅ ሰላማዊ መዳረሻ ነው። የገዳሙን የጎብኚ ሕጎች፣ የመግቢያ ሁኔታና የአካባቢ መመሪያ ያክብሩ።",
  "danakil": "የዳናኪል ዝቅተኛ ስፍራ በጨው ሜዳዎች፣ በእሳተ ገሞራ መልክዓ ምድርና በልዩ የተፈጥሮ ቀለማት ይታወቃል። ከፍተኛ ሙቀትና የርቀት ሁኔታ ስላለ በተፈቀደ መሪ ብቻ ይጓዙ እና የደህንነት መመሪያን ያረጋግጡ።",
  "bale-mountains": "የባሌ ተራሮች ብሔራዊ ፓርክ በደጋማ ሜዳዎች፣ በደመና ደኖችና በልዩ የዱር እንስሳት የታወቀ ነው። ለእግር ጉዞ እና ለተፈጥሮ ፎቶግራፍ ተስማሚ ሲሆን የፓርኩን ደንብና የአየር ሁኔታ ያረጋግጡ።",
  "sof-omer": "ሶፍ ዑመር ዋሻዎች በተፈጥሮ የተፈጠሩ ረጅም የዋሻ መስመሮችና በወንዝ መልክዓ ምድር የሚታወቁ ናቸው። ወደ ዋሻው ከመግባት በፊት የውሃ ሁኔታን፣ የመንገድ ደህንነትንና ባለሙያ መሪን ያረጋግጡ።",
  "hawassa": "ሐዋሳ በሐይቅ ዳርቻዋ፣ በዓሣ ገበያዋና በእረፍት ቦታዎቿ የምትታወቅ ከተማ ናት። ጎብኚዎች የሐይቁን እይታ፣ የአካባቢ ምግብና ባህል ሊያጣጥሙ ይችላሉ።",
  "omo-valley": "የኦሞ ሸለቆ በተለያዩ ብሔረሰቦች፣ በባህላዊ ልማዶችና በተፈጥሮ መልክዓ ምድር የታወቀ ክልል ነው። ማህበረሰቦችን ሲጎበኙ ፈቃድ ይጠይቁ፣ ፎቶ ከማንሳት በፊት ይስማሙ እና የአካባቢ መሪ ይጠቀሙ።",
  "wenchi": "ወንጪ የእሳተ ገሞራ ጉድጓድ ሐይቅ፣ አረንጓዴ ተራሮችና የእግር ጉዞ መንገዶች ያሉበት ውብ ቦታ ነው። የአካባቢ መመሪያን ይከተሉ፣ የመጓጓዣ ሁኔታን ያረጋግጡ እና ተፈጥሮን አይበክሉ።",
  "kaffa": "ከፋ የቡና መነሻ ታሪክና በለምለም ደኖች የሚታወቅ አካባቢ ነው። ጎብኚዎች የቡና ባህልን፣ የአካባቢ ማምረቻንና የደን ሀብትን ሊያውቁ ይችላሉ።",
  "kebri-dehar": "ቀብሪደሃርና በሶማሌ ክልል ያሉ መዳረሻዎች የአካባቢ ባህልን፣ የከተማ ሕይወትንና ሰፊ የደረቅ መሬት መልክዓ ምድርን ለማወቅ ዕድል ይሰጣሉ። የመንገድና የደህንነት ሁኔታን ከአካባቢ ምንጮች ያረጋግጡ።",
  "axum": "አክሱም በጥንታዊ አክሱማዊ ሥልጣኔ፣ በሐውልቶችና በታሪካዊ ቅርሶች የታወቀች ከተማ ናት። የቅርስ ቦታዎችን ሲጎበኙ የመግቢያ ሕጎችን ያክብሩ እና የአካባቢ መሪ ይጠቀሙ።",
  "assosa": "አሶሳ በቤኒሻንጉል ጉሙዝ ክልል የምትገኝ ከተማ ሲሆን የአካባቢ ባህልን፣ ገበያዎችንና የምዕራብ ኢትዮጵያን መልክዓ ምድር ለማወቅ መነሻ ናት። የአሁኑን የጉዞ ምክር ያረጋግጡ።",
  "gambella": "ጋምቤላ አካባቢ በወንዞች፣ በረግረጋማ መሬቶችና በዱር እንስሳት የተለየ ተፈጥሯዊ ሀብት አለው። በፓርክ ወይም በጥበቃ ቦታ ለመጎብኘት የተፈቀደ መሪ ይጠቀሙ እና የአካባቢ ደንቦችን ያክብሩ።",
  "harar": "ሐረር ጁጎል በጥንታዊ ግንብ፣ በጠባብ መንገዶች፣ በባህላዊ ቤቶችና በባህል ቅርሷ የታወቀ ታሪካዊ ከተማ ነው። የአካባቢ ገበያዎችንና ቅርሶችን ሲጎበኙ የማህበረሰቡን ልማድ ያክብሩ።",
  "dire-dawa": "ድሬዳዋ በባቡር ታሪክ፣ በንግድና በተለያዩ የባህል ተጽዕኖዎች የምትታወቅ ከተማ ናት። የታሪካዊ ከተማ አካባቢዎችን፣ ገበያዎችንና የአካባቢ ምግብን ለማወቅ ጊዜ ይውሰዱ።"
};

destinations.forEach((destination) => {
  if (destinationDescriptionsAm[destination.id]) destination.descriptionAm = destinationDescriptionsAm[destination.id];
});
