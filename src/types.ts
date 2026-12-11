export type PrimaryType = 'PWR' | 'SHD' | 'GUI' | 'WIL';

export type MonsterTier =
  | 'Common'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic'
  | 'Normal'
  | 'Elite'
  | 'Boss';

export type MonsterAiBehavior = 'Aggressive' | 'Defensive' | 'Tactical';

export type BattleMode = 'pvp' | 'pvm';

export type ArenaOmenMotif =
  | 'none'
  | 'blood-moon'
  | 'void-tear'
  | 'starfall'
  | 'glacial-rift'
  | 'astral-eye'
  | 'mire-roots'
  | 'kraken-tentacles'
  | 'chimera-claws'
  | 'lich-crown'
  | 'wyrm-wings';

export interface ArenaBackdropConfig {
  id: string;
  kind: 'default' | 'scenario' | 'bad_omen';
  name: string;
  subtitle: string;
  scenarioCode?: string;
  imageUrl: string;
  filterCss: string;
  tintGradient: string;
  vignetteGradient: string;
  accentColor: string;
  omenMotif: ArenaOmenMotif;
  foreshadowHint?: string;
  damageMultiplier?: number;
  xpBonusMultiplier?: number;
  createdByAdmin?: boolean;
}

export interface PlayerStats {
  pwr: number;
  shd: number;
  gui: number;
  wil: number;
}

export type CharacterCardVariant =
  | 'obsidian'
  | 'crimson'
  | 'azure'
  | 'violet'
  | 'emerald'
  | 'solar'
  | 'rose'
  | 'prismatic';

export interface Character {
  id: string;
  name: string;
  level: number;
  primaryType: PrimaryType;
  stats: PlayerStats;
  currentWil: number;
  maxWil: number;
  imageUrl?: string;
  title?: string;
  lore?: string;
  variant?: CharacterCardVariant;
  price?: number;
  isCustom?: boolean;
  imageScale?: number;
  imageObjectPosition?: string;
  isMonster?: boolean;
  monsterTier?: MonsterTier;
  hideStats?: boolean;
}

export type SkillType = 'attack' | 'guard' | 'utility';

export type SkillSlotRole = 'equip' | 'trap';

export type SkillRarity = 'Common' | 'Rare' | 'Epic' | 'Mythic' | 'God-Tier';

export type ForgeCardType = 'STRIKE' | 'TRAP' | 'INSTANT' | 'SUMMON';

export type SkillCardLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type SkillCardUpgradeTier = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type CardLevelRequirements = Partial<Record<SkillCardUpgradeTier, string>>;

export interface CardLevelUpConfig {
  level2Requirement: string;
  level3Requirement: string;
  level2Boost: string;
  level3Boost: string;
  levelRequirements?: CardLevelRequirements;
}

export type CursedEffectId =
  | 'blood_pact'
  | 'abyssal_reflect'
  | 'soul_siphon'
  | 'void_gamble';

export interface SkillCardProgress {
  level: number;
  xp: number;
  usageCount: number;
  winsWithCard?: number;
}

export interface SkillCardData {
  id: string;
  baseCardId?: string;
  name: string;
  cost?: number;
  effect: string;
  type: SkillType;
  slotRole?: SkillSlotRole;
  forgeType?: ForgeCardType;
  rarity?: SkillRarity;
  category?: string;
  imageUrl?: string;
  artScale?: number;
  artPositionX?: number;
  artPositionY?: number;
  scriptLogic?: string;
  cooldown?: number;
  buffDescription?: string;
  lore?: string;
  mathBreakdown?: string;
  bonusDamage?: number;
  bonusBlock?: number;
  healAmount?: number;
  drawCardsCount?: number;
  bypassGuard?: boolean;
  summonHp?: number;
  summonDamage?: number;
  levelUpConfig?: CardLevelUpConfig;
  isAdminForged?: boolean;
  forgedPrice?: number;
  isMonsterExclusive?: boolean;
  monsterSource?: string;
  isCursed?: boolean;
  cursePenaltyText?: string;
  curseEffectId?: CursedEffectId;
  level?: SkillCardLevel;
  xp?: number;
  usageCount?: number;
  winsWithCard?: number;
}

export interface AdminSkillCategory {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
  description?: string;
}

export interface AdminCustomSkillTemplate extends Omit<SkillCardData, 'id'> {
  id: string;
  autoGrantToPlayers?: boolean;
  createdAt?: string;
}

export interface MonsterDefinition {
  id: string;
  tier: MonsterTier;
  difficultyLabel: string;
  hideStats: boolean;
  encounterWeight: number;
  badOmenArenaId: string;
  rewardCoins: number;
  rewardXp: number;
  dropRate: number;
  aiBehavior?: MonsterAiBehavior;
  createdByAdmin?: boolean;
  character: Character;
  exclusiveSkills: Omit<SkillCardData, 'id'>[];
}

export interface ArenaFighterState {
  character: Character;
  deckCount: number;
  graveyardCount: number;
  handCount: number;
  stamina?: number;
  maxStamina?: number;
}

export type TurnPhase =
  | 'DRAW_PHASE'
  | 'PLAYER_TURN'
  | 'OPPONENT_THINKING'
  | 'RESOLVING'
  | 'RESET';

export type CombatAction = 'ATTACK' | 'GUARD' | 'FLEE';

export type StigmaType = 'cursed' | 'blessed' | 'legendary';

export type StigmaId =
  | 'stigma-abyssal-hunger'
  | 'stigma-pale-guillotine'
  | 'stigma-uriel-aegis'
  | 'stigma-morning-star'
  | 'stigma-chronos-fracture'
  | 'stigma-fourth-wall';

export interface StigmaFeatCounters {
  oneWillWins: number;
  totalKills: number;
  totalSpares: number;
  totalBlocks: number;
  trapReversals: number;
  storiesAwakened: number;
}

export interface StigmaDefinition {
  id: StigmaId;
  name: string;
  constellationTitle: string;
  type: StigmaType;
  iconKey:
    | 'abyssal-eye'
    | 'pale-blade'
    | 'emerald-halo'
    | 'dawn-star'
    | 'chronos-crack'
    | 'fourth-wall';
  unlockRequirementLabel: string;
  featKey: keyof StigmaFeatCounters;
  featTarget: number;
  triggerConditionLabel: string;
  effectDescription: string;
  triggerWillPctThreshold: number;
  triggerOnLethal?: boolean;
  triggerOnShieldBreak?: boolean;
  pwrBonus?: number;
  shdBonus?: number;
  guiBonus?: number;
  healWil?: number;
  damageEnemyWil?: number;
  staminaRestore?: number;
  negateIncomingDamage?: boolean;
  drawExtraCard?: boolean;
}

export interface StigmaState {
  unlockedStigmaIds: StigmaId[];
  equippedStigmaIds: StigmaId[];
  feats: StigmaFeatCounters;
}

/** Public-safe pre-battle badge (NO effect description revealed to opponent!) */
export interface OpponentStigmaBadge {
  id: StigmaId;
  name: string;
  type: StigmaType;
  iconKey: StigmaDefinition['iconKey'];
}

export interface TriggeredStigmaEvent {
  owner: 'player' | 'opponent';
  stigmaId: StigmaId;
  name: string;
  constellationTitle: string;
  type: StigmaType;
  headline: string;
  effectSummary: string;
}

export interface PlayerProfile {
  id: string;
  telegram_id: string;
  username: string;
  level: number;
  coins: number;
  xp: number;
  wins: number;
  losses: number;
}

export interface CharacterProgress {
  level: number;
  xp: number;
  unspentStatPoints: number;
  statUpgrades: PlayerStats;
}

export interface MarketListing {
  id: string;
  price: number;
  status: string;
  sellerId: string;
  seller: string;
  card: SkillCardData;
  isPlayerListing?: boolean;
  offers?: NegotiationOffer[];
}

export interface NegotiationOffer {
  id: string;
  listingId: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  offerPrice: number;
  askingPrice: number;
  feeAmount: number;
  sellerPayout: number;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface GiftRecord {
  id: string;
  cardName: string;
  recipientName: string;
  sentAt: string;
}

export interface BattleResultResponse {
  player: PlayerProfile;
  grossCoins: number;
  taxDeducted: number;
  netCoins: number;
  xpAwarded: number;
  leveledUp: boolean;
}

export interface BuyListingResponse {
  purchase: {
    listingId: string;
    cardId: string;
    price: number;
    taxDeducted: number;
    sellerPayout: number;
    buyerCoinsRemaining: number;
  };
  player: PlayerProfile;
  card: SkillCardData | null;
}

export interface GameEngineConfig {
  baseWil: number;
  hpPerWil: number;
  pwrAttackFactor: number;
  shdBlockFactor: number;
  guiTrapFactor: number;
  fleeBaseChance: number;
  fleeGuiFactor: number;
  startingStamina: number;
  maxStamina: number;
  staminaRegenPerTurn: number;
  xpPerLevel: number;
  statPointsPerLevel: number;
  skillXpPerUse: number;
  skillXpPerBattle: number;
  skillXpPerLevel: number;
  marketFeeRate: number;
  coinRewardMultiplier: number;
  xpRewardMultiplier: number;
  customStatPool: number;
}

export interface GameUiConfig {
  appTitle: string;
  primaryAccent: string;
  themePreset: 'abyss' | 'crimson' | 'cyber' | 'solar';
  cardGlowIntensity: number;
  activeEventBanner: string;
  findMatchLabel: string;
  pvmHuntLabel: string;
  globalArenaOverrideId: string | null;
}

export type SystemEventEffectType = 'double_pvm_coins' | 'vit_boost_20' | 'custom_buff';

export interface GlobalSystemEvent {
  id: string;
  title: string;
  description: string;
  effectType: SystemEventEffectType;
  durationHours: number;
  pvmCoinMultiplier?: number;
  wilPercentBonus?: number;
  createdAt: string;
  expiresAt: string;
}

export type HideStatsMode = 'None' | 'All' | 'Enemy Only' | 'Player Only';

export interface SystemOverrideConfig {
  playerHitRate: number;
  critChancePct: number | null;
  critMultiplier: number;
  dodgeChancePct: number | null;
  riggedRngEnabled: boolean;
  forcedNextCardName: string | null;
  forcedNextCrit: boolean;
  hideStatsMode: HideStatsMode;
  hideCardText: boolean;
  fakeEnemyHp: number | null;
  fakeEnemyMaxHp: number | null;
  fakeEnemyPwr: number | null;
  coinMultiplier: number;
  xpMultiplier: number;
  taxRatePct: number;
  monsterAggressionLevel: number;
  monsterSkillUsageRate: number;
  updatedAt?: string;
}

export interface PlayerTelemetryTurn {
  turnNumber: number;
  action: CombatAction;
  playedCard: boolean;
  cardName?: string;
  reactionTime: number;
  playerHpPct: number;
  opponentHpPct: number;
  timestamp: string;
}

export interface PlayerPredictionResult {
  predictedMove: 'ATTACK' | 'GUARD';
  confidence: number;
  statement: string;
  aggressionScore: number;
  cowardiceScore: number;
  bluffRate: number;
  panicReaction: number;
  predictabilityScore: number;
  avgReactionTimeMs: number;
  isHesitating: boolean;
  hudWhisper: string;
}

export interface PlayerBehaviorProfile {
  playerId: string;
  playerName: string;
  level: number;
  status: 'In Arena' | 'Online' | 'Observing';
  history: PlayerTelemetryTurn[];
  lastUpdatedAt: string;
}

export interface StudyConfig {
  applyAiPredictionsToEnemy: boolean;
}

export interface GameConfigPayload {
  version: number;
  ui: GameUiConfig;
  engine: GameEngineConfig;
  customScenarios: ArenaBackdropConfig[];
  customCategories: AdminSkillCategory[];
  customSkillCards: AdminCustomSkillTemplate[];
  customMonsters?: MonsterDefinition[];
  systemEvents?: GlobalSystemEvent[];
  systemOverride?: SystemOverrideConfig;
  studySettings?: StudyConfig;
  playerTelemetry?: Record<
    string,
    { playerId: string; playerName: string; recentActions: PlayerTelemetryTurn[] }
  >;
  pendingForcedScenarioId: string | null;
  forcedMonsterId: string | null;
  recentBroadcasts: { id: string; message: string; sentAt: string }[];
}

export type AlignmentTitle =
  | 'Scenario Survivor'
  | 'Bloodstained'
  | 'The Butcher'
  | 'Mercy-Bound'
  | 'The Merciful';

export type JudgmentChoice = 'kill' | 'spare';

export interface JudgmentRecord {
  id: string;
  opponentId: string;
  opponentName: string;
  opponentLevel: number;
  choice: JudgmentChoice;
  coinsAwarded: number;
  nftDestroyed: boolean;
  decidedAt: string;
}

export interface AlignmentState {
  kills: number;
  mercies: number;
  title: AlignmentTitle;
  shatteredNftIds: string[];
  recentJudgments: JudgmentRecord[];
}

export interface WeeklyBiography {
  weekKey: string;
  seasonLabel: string;
  headline: string;
  text: string;
  generatedAt: string;
}

export type DailyScenarioKind =
  | 'pvp_wins'
  | 'pvm_slays'
  | 'judgments'
  | 'skill_uses'
  | 'pack_opens';

export interface DailyScenarioTask {
  id: string;
  code: string;
  title: string;
  description: string;
  kind: DailyScenarioKind;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
}

export interface DailyScenarioState {
  dateKey: string;
  tasks: DailyScenarioTask[];
  completedTotal: number;
}

export type StoryFragmentId =
  | 'frag-guarded'
  | 'frag-merciless'
  | 'frag-stigma-weaver'
  | 'frag-vanguard';

export interface StoryFragmentDefinition {
  id: StoryFragmentId;
  name: string;
  triggerHint: string;
  giantStoryId: string;
  accentColor: string;
}

export interface GiantStoryDefinition {
  id: string;
  title: string;
  grade: 'Historical' | 'Mythical';
  requiredFragmentId: StoryFragmentId;
  requiredCount: number;
  lore: string;
  rewardType: 'stat_buff' | 'skill_card';
  statBuff?: Partial<PlayerStats>;
  rewardSummary: string;
  rewardSkillCard?: Omit<SkillCardData, 'id'>;
}

export interface MatchStoryTelemetry {
  didWin: boolean;
  guardsUsed: number;
  blocksLanded: number;
  critsLanded: number;
  skillsUsed: number;
  attacksUsed: number;
  cursedCardsPlayed: number;
  scenarioTriggered: boolean;
  trapReversals?: number;
  oneWillRemainingWin?: boolean;
}

export interface GrantedFragmentRecord {
  id: string;
  fragmentId: StoryFragmentId;
  fragmentName: string;
  reason: string;
  newCount: number;
  requiredCount: number;
  giantStoryId: string;
  giantStoryTitle: string;
  grantedAt: string;
}

export interface StoryState {
  fragmentCounts: Record<StoryFragmentId, number>;
  unlockedGiantStoryIds: string[];
  recentGrants: GrantedFragmentRecord[];
}

export type StoryBlockKind =
  | 'prose'
  | 'quote'
  | 'system'
  | 'dokkaebi'
  | 'constellation'
  | 'outer';

export interface StoryNarrativeBlock {
  kind: StoryBlockKind;
  speaker?: string;
  text: string;
}

export type StorySpeakerSide = 'left' | 'right' | 'center' | 'narrator';

export interface StorySceneDialogueLine {
  id: string;
  speaker: string;
  speakerRole?: string;
  side: StorySpeakerSide;
  portraitUrl?: string;
  leftPortraitUrl?: string;
  rightPortraitUrl?: string;
  text: string;
  isSystem?: boolean;
}

export interface StoryChoiceOption {
  id: string;
  label: string;
  stance: string;
  description: string;
  coinDelta?: number;
  tensionDelta?: number;
  alignmentShift?: 'kill' | 'mercy';
  alignmentAmount?: number;
  grantStigmaId?: StigmaId;
  constellationReaction: string;
  hiddenPieceLabel?: string;
  followUpLines?: StorySceneDialogueLine[];
  triggersImmediateBattle?: boolean;
  bossModifier?: {
    label: string;
    enemyWilMultiplier?: number;
    enemyPwrDelta?: number;
    playerBonusStamina?: number;
    playerBonusPwr?: number;
    playerBonusShd?: number;
    playerBonusWil?: number;
  };
}

export interface StorySceneBeat {
  id: string;
  title: string;
  location: string;
  timeRemaining?: string;
  backgroundUrl: string;
  ambientTone?: 'abyss' | 'ash' | 'crimson';
  dialogueLines: StorySceneDialogueLine[];
  blocks: StoryNarrativeBlock[];
  choices?: StoryChoiceOption[];
  triggersBossConfrontation?: boolean;
}

export interface StoryBossConfig {
  id: string;
  name: string;
  title: string;
  tier: MonsterTier;
  primaryType: PrimaryType;
  variant: CharacterCardVariant;
  level: number;
  stats: PlayerStats;
  portraitUrl: string;
  arenaId: string;
  lore: string;
  openingBroadcast: string;
  exclusiveSkills: Omit<SkillCardData, 'id'>[];
}

export interface StoryChapterDefinition {
  id: string;
  episodeNumber: number;
  scenarioCode: string;
  title: string;
  subtitle: string;
  sourceChapters: string;
  clearCondition: string;
  failureCondition: string;
  accentColor: string;
  baseViewers: number;
  coverBackgroundUrl: string;
  scenes: StorySceneBeat[];
  boss: StoryBossConfig;
  rewardCoins: number;
  rewardXp: number;
  rewardFragmentId?: StoryFragmentId;
  rewardCard?: Omit<SkillCardData, 'id'>;
  epilogueBlocks: StoryNarrativeBlock[];
}

export interface StoryDefeatPenalty {
  coinsLost: number;
  lostCardName?: string;
  message: string;
}

export interface PioneerRecord {
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  username: string;
  playerId: string;
  achievedAt: string;
}

export interface GlobalStoryBroadcast {
  id: string;
  message: string;
  chapterId: string;
  chapterNumber: number;
  username: string;
  isPioneer: boolean;
  sentAt: string;
}

export interface StoryCampaignState {
  unlockedChapterIds: string[];
  completedChapterIds: string[];
  activeChapterId: string;
  sceneIndexByChapter: Record<string, number>;
  choicesByChapter: Record<string, Record<string, string>>;
  discoveredHiddenPieces: string[];
  probabilityTension: number;
  channelViewers: number;
  fontScale: 'standard' | 'large';
  epilogueSeenChapterIds: string[];
  pioneerChapterIds: string[];
  hasPioneerTitle: boolean;
  lastDefeatPenalty?: StoryDefeatPenalty | null;
}


