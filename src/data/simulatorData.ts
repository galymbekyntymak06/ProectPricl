export type GlobeNodeKind = 'user' | 'adNetwork' | 'tracker' | 'broker';

export interface GlobeNodeConfig {
  id: string;
  kind: GlobeNodeKind;
  lat: number;
  lon: number;
  colorHex: string;
  labelKey: string;
  regionKey: string;
  roleKey: string;
}

export type SimulatedSiteId = 'news' | 'shop' | 'social' | 'travel' | 'gaming';

export type TrackerNodeId =
  | 'adx-eu'
  | 'metric-us'
  | 'retarget-cdn'
  | 'social-graph'
  | 'travel-bid'
  | 'game-telemetry';

export interface SimulatedSiteConfig {
  id: SimulatedSiteId;
  domain: string;
  titleKey: string;
  descKey: string;
  trackerIds: readonly TrackerNodeId[];
  trackerNames: readonly string[];
  interestIds: readonly string[];
  ageHint: '18-24' | '25-34' | '35-44';
  incomeScore: number;
  purchaseIds: readonly string[];
}

export type NewsTopic = 'tech' | 'science' | 'ecology' | 'culture' | 'sports';

export interface NewsItemConfig {
  id: string;
  topic: NewsTopic;
  titleKey: string;
  summaryKey: string;
  readMinutes: number;
}

/**
 * Узлы 3D-глобуса: отправная точка пользователя и серверы рекламных/аналитических сетей.
 */
export const GLOBE_NODES: readonly GlobeNodeConfig[] = [
  {
    id: 'user-origin',
    kind: 'user',
    lat: 55.75,
    lon: 37.62,
    colorHex: '#34d399',
    labelKey: 'simulator.nodes.user.label',
    regionKey: 'simulator.nodes.user.region',
    roleKey: 'simulator.nodes.user.role',
  },
  {
    id: 'adx-eu',
    kind: 'adNetwork',
    lat: 50.11,
    lon: 8.68,
    colorHex: '#22d3ee',
    labelKey: 'simulator.nodes.adxEu.label',
    regionKey: 'simulator.nodes.adxEu.region',
    roleKey: 'simulator.nodes.adxEu.role',
  },
  {
    id: 'metric-us',
    kind: 'tracker',
    lat: 37.77,
    lon: -122.42,
    colorHex: '#a78bfa',
    labelKey: 'simulator.nodes.metricUs.label',
    regionKey: 'simulator.nodes.metricUs.region',
    roleKey: 'simulator.nodes.metricUs.role',
  },
  {
    id: 'retarget-cdn',
    kind: 'adNetwork',
    lat: 53.35,
    lon: -6.26,
    colorHex: '#38bdf8',
    labelKey: 'simulator.nodes.retargetCdn.label',
    regionKey: 'simulator.nodes.retargetCdn.region',
    roleKey: 'simulator.nodes.retargetCdn.role',
  },
  {
    id: 'social-graph',
    kind: 'broker',
    lat: 40.71,
    lon: -74.01,
    colorHex: '#f472b6',
    labelKey: 'simulator.nodes.socialGraph.label',
    regionKey: 'simulator.nodes.socialGraph.region',
    roleKey: 'simulator.nodes.socialGraph.role',
  },
  {
    id: 'travel-bid',
    kind: 'adNetwork',
    lat: 1.35,
    lon: 103.82,
    colorHex: '#fbbf24',
    labelKey: 'simulator.nodes.travelBid.label',
    regionKey: 'simulator.nodes.travelBid.region',
    roleKey: 'simulator.nodes.travelBid.role',
  },
  {
    id: 'game-telemetry',
    kind: 'tracker',
    lat: 35.68,
    lon: 139.65,
    colorHex: '#c084fc',
    labelKey: 'simulator.nodes.gameTelemetry.label',
    regionKey: 'simulator.nodes.gameTelemetry.region',
    roleKey: 'simulator.nodes.gameTelemetry.role',
  },
] as const;

/**
 * Пять вымышленных сайтов для вкладки «Симулятор слежки».
 */
export const SIMULATED_SITES: readonly SimulatedSiteConfig[] = [
  {
    id: 'news',
    domain: 'daily-pulse.example',
    titleKey: 'simulator.sites.news.title',
    descKey: 'simulator.sites.news.desc',
    trackerIds: ['adx-eu', 'metric-us'],
    trackerNames: ['AdPulse Exchange', 'MetricFlow Pixel'],
    interestIds: ['worldNews', 'analytics'],
    ageHint: '35-44',
    incomeScore: 2,
    purchaseIds: ['newsSubscription'],
  },
  {
    id: 'shop',
    domain: 'nord-market.example',
    titleKey: 'simulator.sites.shop.title',
    descKey: 'simulator.sites.shop.desc',
    trackerIds: ['retarget-cdn', 'adx-eu'],
    trackerNames: ['RetargetCloud', 'AdPulse Exchange'],
    interestIds: ['gadgets', 'onlineShopping'],
    ageHint: '25-34',
    incomeScore: 3,
    purchaseIds: ['wirelessHeadphones', 'ergonomicChair'],
  },
  {
    id: 'social',
    domain: 'lenta-vibe.example',
    titleKey: 'simulator.sites.social.title',
    descKey: 'simulator.sites.social.desc',
    trackerIds: ['social-graph', 'metric-us'],
    trackerNames: ['SocialGraph SDK', 'MetricFlow Pixel'],
    interestIds: ['lifestyle', 'podcasts'],
    ageHint: '18-24',
    incomeScore: 1,
    purchaseIds: ['coffeeDelivery', 'concertTickets'],
  },
  {
    id: 'travel',
    domain: 'sky-route.example',
    titleKey: 'simulator.sites.travel.title',
    descKey: 'simulator.sites.travel.desc',
    trackerIds: ['travel-bid', 'retarget-cdn'],
    trackerNames: ['VoyageBid RTB', 'RetargetCloud'],
    interestIds: ['travel', 'hotels'],
    ageHint: '25-34',
    incomeScore: 3,
    purchaseIds: ['flightTickets', 'travelInsurance'],
  },
  {
    id: 'gaming',
    domain: 'pixel-arena.example',
    titleKey: 'simulator.sites.gaming.title',
    descKey: 'simulator.sites.gaming.desc',
    trackerIds: ['game-telemetry', 'social-graph'],
    trackerNames: ['ArcadeTelemetry', 'SocialGraph SDK'],
    interestIds: ['gaming', 'esports'],
    ageHint: '18-24',
    incomeScore: 2,
    purchaseIds: ['gamingMouse', 'gamePass'],
  },
] as const;

export const NEWS_TOPICS: readonly NewsTopic[] = [
  'tech',
  'science',
  'ecology',
  'culture',
  'sports',
] as const;

/**
 * Двадцать вымышленных новостей (по 4 на каждую из 5 тем) для вкладки «Пузырь фильтров».
 */
export const FILTER_BUBBLE_NEWS: readonly NewsItemConfig[] = [
  {
    id: 'news-tech-1',
    topic: 'tech',
    titleKey: 'simulator.bubble.news.tech1.title',
    summaryKey: 'simulator.bubble.news.tech1.summary',
    readMinutes: 3,
  },
  {
    id: 'news-science-1',
    topic: 'science',
    titleKey: 'simulator.bubble.news.science1.title',
    summaryKey: 'simulator.bubble.news.science1.summary',
    readMinutes: 4,
  },
  {
    id: 'news-ecology-1',
    topic: 'ecology',
    titleKey: 'simulator.bubble.news.ecology1.title',
    summaryKey: 'simulator.bubble.news.ecology1.summary',
    readMinutes: 3,
  },
  {
    id: 'news-culture-1',
    topic: 'culture',
    titleKey: 'simulator.bubble.news.culture1.title',
    summaryKey: 'simulator.bubble.news.culture1.summary',
    readMinutes: 2,
  },
  {
    id: 'news-sports-1',
    topic: 'sports',
    titleKey: 'simulator.bubble.news.sports1.title',
    summaryKey: 'simulator.bubble.news.sports1.summary',
    readMinutes: 3,
  },
  {
    id: 'news-tech-2',
    topic: 'tech',
    titleKey: 'simulator.bubble.news.tech2.title',
    summaryKey: 'simulator.bubble.news.tech2.summary',
    readMinutes: 4,
  },
  {
    id: 'news-science-2',
    topic: 'science',
    titleKey: 'simulator.bubble.news.science2.title',
    summaryKey: 'simulator.bubble.news.science2.summary',
    readMinutes: 5,
  },
  {
    id: 'news-ecology-2',
    topic: 'ecology',
    titleKey: 'simulator.bubble.news.ecology2.title',
    summaryKey: 'simulator.bubble.news.ecology2.summary',
    readMinutes: 3,
  },
  {
    id: 'news-culture-2',
    topic: 'culture',
    titleKey: 'simulator.bubble.news.culture2.title',
    summaryKey: 'simulator.bubble.news.culture2.summary',
    readMinutes: 4,
  },
  {
    id: 'news-sports-2',
    topic: 'sports',
    titleKey: 'simulator.bubble.news.sports2.title',
    summaryKey: 'simulator.bubble.news.sports2.summary',
    readMinutes: 2,
  },
  {
    id: 'news-tech-3',
    topic: 'tech',
    titleKey: 'simulator.bubble.news.tech3.title',
    summaryKey: 'simulator.bubble.news.tech3.summary',
    readMinutes: 3,
  },
  {
    id: 'news-science-3',
    topic: 'science',
    titleKey: 'simulator.bubble.news.science3.title',
    summaryKey: 'simulator.bubble.news.science3.summary',
    readMinutes: 4,
  },
  {
    id: 'news-ecology-3',
    topic: 'ecology',
    titleKey: 'simulator.bubble.news.ecology3.title',
    summaryKey: 'simulator.bubble.news.ecology3.summary',
    readMinutes: 3,
  },
  {
    id: 'news-culture-3',
    topic: 'culture',
    titleKey: 'simulator.bubble.news.culture3.title',
    summaryKey: 'simulator.bubble.news.culture3.summary',
    readMinutes: 3,
  },
  {
    id: 'news-sports-3',
    topic: 'sports',
    titleKey: 'simulator.bubble.news.sports3.title',
    summaryKey: 'simulator.bubble.news.sports3.summary',
    readMinutes: 2,
  },
  {
    id: 'news-tech-4',
    topic: 'tech',
    titleKey: 'simulator.bubble.news.tech4.title',
    summaryKey: 'simulator.bubble.news.tech4.summary',
    readMinutes: 4,
  },
  {
    id: 'news-science-4',
    topic: 'science',
    titleKey: 'simulator.bubble.news.science4.title',
    summaryKey: 'simulator.bubble.news.science4.summary',
    readMinutes: 3,
  },
  {
    id: 'news-ecology-4',
    topic: 'ecology',
    titleKey: 'simulator.bubble.news.ecology4.title',
    summaryKey: 'simulator.bubble.news.ecology4.summary',
    readMinutes: 4,
  },
  {
    id: 'news-culture-4',
    topic: 'culture',
    titleKey: 'simulator.bubble.news.culture4.title',
    summaryKey: 'simulator.bubble.news.culture4.summary',
    readMinutes: 3,
  },
  {
    id: 'news-sports-4',
    topic: 'sports',
    titleKey: 'simulator.bubble.news.sports4.title',
    summaryKey: 'simulator.bubble.news.sports4.summary',
    readMinutes: 3,
  },
] as const;
