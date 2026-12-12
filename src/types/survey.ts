export type SurveyLanguage = 'en' | 'fil';

export type SurveyRatingValue = 1 | 2 | 3 | 4 | 5;

export type SurveyFrequencyId =
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'yearly'
  | 'first_time'
  | 'never';

export type SurveySectorId =
  | 'health'
  | 'permits'
  | 'infrastructure'
  | 'sanitation'
  | 'safety'
  | 'transparency';

export type SurveyPriorityId =
  | 'roads_flood'
  | 'traffic_transport'
  | 'waste_canals'
  | 'public_health'
  | 'livelihood_msme'
  | 'disaster_response'
  | 'safety_streetlights'
  | 'digital_permits';

export type SurveyFrustrationId =
  | 'slow_queues'
  | 'flooding_drainage'
  | 'traffic_congestion'
  | 'garbage_delays'
  | 'unclear_fees'
  | 'road_potholes'
  | 'poor_communication'
  | 'none_satisfied';

export type SurveyCommentStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface BilingualText {
  en: string;
  fil: string;
}

export const SURVEY_EMOJIS: {
  value: SurveyRatingValue;
  emoji: string;
  label: BilingualText;
}[] = [
  { value: 1, emoji: '😡', label: { en: 'Very Poor', fil: 'Napakapangit' } },
  { value: 2, emoji: '😞', label: { en: 'Poor', fil: 'Hindi Nasiyahan' } },
  { value: 3, emoji: '😐', label: { en: 'Neutral', fil: 'Katamtaman' } },
  { value: 4, emoji: '🙂', label: { en: 'Satisfied', fil: 'Nasiyahan' } },
  { value: 5, emoji: '😍', label: { en: 'Excellent', fil: 'Napakahusay' } },
];

export const SURVEY_FREQUENCIES: {
  id: SurveyFrequencyId;
  label: BilingualText;
  hint: BilingualText;
}[] = [
  {
    id: 'weekly',
    label: { en: 'Weekly / Very Often', fil: 'Lingguhan / Napakadalas' },
    hint: { en: 'Public markets, clinics, or civic facilities', fil: 'Pamilihan, klinika, o pasilidad ng bayan' },
  },
  {
    id: 'monthly',
    label: { en: 'Monthly', fil: 'Buwan-buwan' },
    hint: { en: 'Regular transactions or barangay services', fil: 'Regular na transaksyon o serbisyo ng barangay' },
  },
  {
    id: 'quarterly',
    label: { en: 'Every few months', fil: 'Tuwing ilang buwan' },
    hint: { en: 'Occasional permits, health visits, or advisories', fil: 'Paminsan-minsang permit, pagkonsulta, o abiso' },
  },
  {
    id: 'yearly',
    label: { en: 'Once a year', fil: 'Minsan sa isang taon' },
    hint: { en: 'Annual tax (Amilyar), business renewal, or clearances', fil: 'Taunang buwis (Amilyar), renewal, o clearance' },
  },
  {
    id: 'first_time',
    label: { en: 'First time recently', fil: 'Unang beses kamakailan' },
    hint: { en: 'Recent certificate request or assistance', fil: 'Bagong kuha ng sertipiko o tulong' },
  },
  {
    id: 'never',
    label: { en: 'Rarely / Observer only', fil: 'Bihira / Tagamasid lamang' },
    hint: { en: 'Based on daily life in Santa Maria roads & neighborhoods', fil: 'Batay sa araw-araw na kalagayan sa kalsada at barangay' },
  },
];

export const SURVEY_SECTORS: {
  id: SurveySectorId;
  icon: string;
  label: BilingualText;
  description: BilingualText;
}[] = [
  {
    id: 'health',
    icon: 'bi-heart-pulse-fill',
    label: { en: 'Health & Clinics', fil: 'Kalusugan at Klinika' },
    description: {
      en: 'District hospital, Rural Health Units, and free medicines',
      fil: 'Ospital ng distrito, RHU, at libreng gamot',
    },
  },
  {
    id: 'permits',
    icon: 'bi-file-earmark-check-fill',
    label: { en: 'Permits & Certificates', fil: 'Permit at Sertipiko' },
    description: {
      en: 'Civil registry speed, business licensing, and tax counter service',
      fil: 'Bilis ng Civil Registry, business permit, at bayaran ng buwis',
    },
  },
  {
    id: 'infrastructure',
    icon: 'bi-cone-striped',
    label: { en: 'Roads, Bridges & Drainage', fil: 'Kalsada, Tulay at Daluyan ng Tubig' },
    description: {
      en: 'Road upkeep, potholes, sidewalks, and flood drainage',
      fil: 'Pagkumpuni ng kalsada, bangketa, at daluyan ng baha',
    },
  },
  {
    id: 'sanitation',
    icon: 'bi-recycle',
    label: { en: 'Waste & Cleanliness', fil: 'Basura at Kalinisan' },
    description: {
      en: 'Garbage truck schedule, public markets, and canal clearing',
      fil: 'Koleksyon ng basura, palengke, at paglilinis ng kanal',
    },
  },
  {
    id: 'safety',
    icon: 'bi-shield-check',
    label: { en: 'Peace, Traffic & Disaster', fil: 'Kapayapaan, Trapiko at Sakuna' },
    description: {
      en: 'Traffic enforcers, streetlights, police visibility, and MDRRMO readiness',
      fil: 'Trapiko, ilaw-kalsada, seguridad, at kahandaan sa sakuna',
    },
  },
  {
    id: 'transparency',
    icon: 'bi-bank2',
    label: { en: 'Transparency & Responsiveness', fil: 'Transparensiya at Aksyon' },
    description: {
      en: 'Clear public budget use, fair service, and accessible hotlines',
      fil: 'Malinaw na paggamit ng pondo, patas na serbisyo, at hotline',
    },
  },
];

export const SURVEY_PRIORITIES: {
  id: SurveyPriorityId;
  icon: string;
  label: BilingualText;
}[] = [
  {
    id: 'roads_flood',
    icon: 'bi-tsunami',
    label: { en: 'Road Repair & Flood Control', fil: 'Kalsada at Kontrol sa Baha' },
  },
  {
    id: 'traffic_transport',
    icon: 'bi-sign-turn-right-fill',
    label: { en: 'Traffic Flow & Public Transport', fil: 'Daloy ng Trapiko at Transportasyon' },
  },
  {
    id: 'waste_canals',
    icon: 'bi-trash3-fill',
    label: { en: 'Consistent Garbage & Canal Cleanup', fil: 'Maayos na Basura at Linis-Kanal' },
  },
  {
    id: 'public_health',
    icon: 'bi-hospital-fill',
    label: { en: 'Better Clinics & Medicine Supply', fil: 'Mas Maayos na Klinika at Gamot' },
  },
  {
    id: 'livelihood_msme',
    icon: 'bi-shop',
    label: { en: 'Jobs, Livelihood & Small Business Aid', fil: 'Trabaho, Kabuhayan at Tulong sa MSME' },
  },
  {
    id: 'disaster_response',
    icon: 'bi-life-preserver',
    label: { en: 'Faster Disaster & Emergency Response', fil: 'Mabilis na Tugon sa Sakuna' },
  },
  {
    id: 'safety_streetlights',
    icon: 'bi-lightbulb-fill',
    label: { en: 'Working Streetlights & Barangay Safety', fil: 'Ilaw-Kalsada at Seguridad sa Barangay' },
  },
  {
    id: 'digital_permits',
    icon: 'bi-laptop',
    label: { en: 'Faster Digital Permits & Less Red Tape', fil: 'Mas Mabilis na Online Permit' },
  },
];

export const SURVEY_FRUSTRATIONS: {
  id: SurveyFrustrationId;
  label: BilingualText;
}[] = [
  {
    id: 'slow_queues',
    label: { en: 'Long queues or slow permit/office processing', fil: 'Mahabang pila o mabagal na proseso sa opisina' },
  },
  {
    id: 'flooding_drainage',
    label: { en: 'Recurring flooding and clogged drainage canals', fil: 'Paulit-ulit na pagbaha at baradong kanal' },
  },
  {
    id: 'traffic_congestion',
    label: { en: 'Heavy traffic congestion and bottlenecks', fil: 'Matinding trapiko sa mga pangunahing kalsada' },
  },
  {
    id: 'garbage_delays',
    label: { en: 'Irregular garbage pickup or uncollected waste', fil: 'Huli o hindi regular na koleksyon ng basura' },
  },
  {
    id: 'road_potholes',
    label: { en: 'Potholes, rough roads, or dark streets at night', fil: 'Lubak-lubak na kalsada o madilim na kalye sa gabi' },
  },
  {
    id: 'unclear_fees',
    label: { en: 'Unclear requirements, fees, or inconsistent rules', fil: 'Hindi malinaw na rekisitos, bayarin, o patakaran' },
  },
  {
    id: 'poor_communication',
    label: { en: 'Hard to reach hotlines or lack of real-time updates', fil: 'Mahirap tawagan ang hotline o kulang sa anunsyo' },
  },
  {
    id: 'none_satisfied',
    label: { en: 'No major frustration / Generally satisfied', fil: 'Walang malaking reklamo / Nasiyahan sa kasalukuyan' },
  },
];

export const SANTA_MARIA_BARANGAYS: { slug: string; name: string }[] = [
  { slug: 'bagbaguin', name: 'Bagbaguin' },
  { slug: 'balasing', name: 'Balasing' },
  { slug: 'buenavista', name: 'Buenavista' },
  { slug: 'bulac', name: 'Bulac' },
  { slug: 'camangyanan', name: 'Camangyanan' },
  { slug: 'catmon', name: 'Catmon' },
  { slug: 'caypombo', name: 'Caypombo' },
  { slug: 'caysio', name: 'Caysio' },
  { slug: 'guyong', name: 'Guyong' },
  { slug: 'lalakhan', name: 'Lalakhan' },
  { slug: 'mag-asawang-sapa', name: 'Mag-asawang Sapa' },
  { slug: 'mahabang-parang', name: 'Mahabang Parang' },
  { slug: 'manggahan', name: 'Manggahan' },
  { slug: 'parada', name: 'Parada' },
  { slug: 'poblacion', name: 'Poblacion' },
  { slug: 'pulong-buhangin', name: 'Pulong Buhangin' },
  { slug: 'san-gabriel', name: 'San Gabriel' },
  { slug: 'san-jose-patag', name: 'San Jose Patag' },
  { slug: 'san-vicente', name: 'San Vicente' },
  { slug: 'santa-clara', name: 'Santa Clara' },
  { slug: 'santa-cruz', name: 'Santa Cruz' },
  { slug: 'silangan', name: 'Silangan' },
  { slug: 'tabing-bakod', name: 'Tabing Bakod' },
  { slug: 'tumana', name: 'Tumana' },
];

export type SectorRatings = Record<SurveySectorId, SurveyRatingValue>;

export interface SurveySubmissionPayload {
  barangaySlug: string | null;
  serviceFrequency: SurveyFrequencyId;
  overallRating: SurveyRatingValue;
  sectorRatings: SectorRatings;
  priorities: SurveyPriorityId[];
  topFrustration: SurveyFrustrationId;
  comment: string;
  language: SurveyLanguage;
  turnstileToken: string;
}

export interface ApprovedSurveyComment {
  id: string;
  createdAt: string;
  barangayName: string | null;
  overallRating: number;
  topFrustration: SurveyFrustrationId;
  comment: string;
}

export interface SurveySummaryResponse {
  totalResponses: number;
  overallAverage: number;
  lastUpdated: string | null;
  ratingDistribution: { rating: SurveyRatingValue; count: number }[];
  sectorAverages: { id: SurveySectorId; average: number; count: number }[];
  priorityBreakdown: { id: SurveyPriorityId; count: number; sharePct: number }[];
  frustrationBreakdown: { id: SurveyFrustrationId; count: number; sharePct: number }[];
  frequencyBreakdown: { id: SurveyFrequencyId; count: number; sharePct: number }[];
  barangayBreakdown: { slug: string; name: string; count: number; avgOverall: number }[];
  approvedComments: ApprovedSurveyComment[];
}
