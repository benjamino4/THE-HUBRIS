import {
  AdminCustomSkillTemplate,
  BattleResultResponse,
  BuyListingResponse,
  GameConfigPayload,
  GlobalStoryBroadcast,
  GlobalSystemEvent,
  MarketListing,
  MonsterDefinition,
  PioneerRecord,
  PlayerProfile,
  SkillCardData,
  StudyConfig,
  SystemOverrideConfig,
} from '../types';
import {
  buildForgedCardDraft,
  CardForgeFormInput,
  createGlobalSystemEvent,
  GlobalSystemEventInput,
} from '../utils/cardForge';

const API_BASE = (
  (import.meta as unknown as { env?: { VITE_API_BASE_URL?: string } }).env
    ?.VITE_API_BASE_URL || ''
).replace(/\/$/, '');

// Session token held exclusively in memory (never localStorage)
let sessionToken: string | null = null;

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function getTelegramInitData(): string {
  const tg = (
    window as unknown as {
      Telegram?: { WebApp?: { initData?: string; ready?: () => void } };
    }
  ).Telegram?.WebApp;

  if (tg?.ready) {
    tg.ready();
  }
  return tg?.initData || '';
}

export function hasSessionToken(): boolean {
  return Boolean(sessionToken);
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (sessionToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    throw new ApiError(
      payload?.error || `Request failed (${response.status})`,
      response.status,
      payload?.code
    );
  }

  if (!payload || typeof payload !== 'object') {
    throw new ApiError(
      'Backend API returned a non-JSON response',
      502,
      'INVALID_API_RESPONSE'
    );
  }

  return payload as T;
}

export interface LoginResponse {
  token: string;
  player: PlayerProfile;
  cards: (SkillCardData & { isInDeck?: boolean })[];
  isAdmin?: boolean;
}

export async function loginPlayer(
  initData = getTelegramInitData()
): Promise<LoginResponse> {
  const data = await apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ initData }),
  });
  if (!data?.token || !data?.player || typeof data.player.id !== 'string') {
    throw new ApiError(
      'Invalid authentication payload from server',
      502,
      'INVALID_LOGIN_PAYLOAD'
    );
  }
  sessionToken = data.token;
  return {
    token: data.token,
    player: data.player,
    cards: Array.isArray(data.cards) ? data.cards : [],
    isAdmin: Boolean(data.isAdmin),
  };
}

export async function checkIsAdminApi(
  telegramId: string,
  playerId?: string
): Promise<boolean> {
  try {
    const params = new URLSearchParams();
    if (telegramId) params.set('telegramId', telegramId);
    if (playerId) params.set('playerId', playerId);
    const data = await apiRequest<{ isAdmin?: boolean }>(
      `/api/admin/whoami?${params.toString()}`
    );
    return Boolean(data?.isAdmin);
  } catch {
    return false;
  }
}

export async function reportBattleResult(params: {
  winnerId: string;
  loserId: string;
  xpEarned: number;
  coinsEarned: number;
}): Promise<BattleResultResponse> {
  return apiRequest<BattleResultResponse>('/api/battle/result', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function getMarketListings(): Promise<MarketListing[]> {
  const data = await apiRequest<{ listings?: MarketListing[] }>(
    '/api/market/listings'
  );
  return Array.isArray(data.listings) ? data.listings : [];
}

export async function buyMarketListing(
  listingId: string
): Promise<BuyListingResponse> {
  return apiRequest<BuyListingResponse>('/api/market/buy', {
    method: 'POST',
    body: JSON.stringify({ listingId }),
  });
}

export async function toggleDeckCardApi(
  cardId: string,
  isInDeck: boolean
): Promise<SkillCardData> {
  const data = await apiRequest<{ card: SkillCardData }>(
    '/api/cards/toggle-deck',
    {
      method: 'POST',
      body: JSON.stringify({ cardId, isInDeck }),
    }
  );
  return data.card;
}

export async function openPackApi(): Promise<SkillCardData[]> {
  const data = await apiRequest<{ cards: SkillCardData[] }>(
    '/api/cards/open-pack',
    {
      method: 'POST',
    }
  );
  return data.cards;
}

function isOfflineStaticPreviewError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status === 404 || err.code === 'INVALID_API_RESPONSE';
  }
  return err instanceof TypeError;
}

function assertValidPreviewAdminToken(adminToken: string): void {
  if (adminToken.trim() !== 'DOKKAEBI_MASTER_KEY') {
    throw new ApiError(
      'Unauthorized: Invalid Dokkaebi Master Key.',
      401,
      'ADMIN_FORGE_UNAUTHORIZED'
    );
  }
}

export async function forgeCardServerSide(
  cardData: CardForgeFormInput | Record<string, unknown>,
  adminToken: string,
  options?: { previewDelayMs?: number }
): Promise<{ ok: boolean; card: AdminCustomSkillTemplate; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError(
      'Authorization token is required to forge cards.',
      401,
      'ADMIN_FORGE_UNAUTHORIZED'
    );
  }

  try {
    const response = await fetch(`${API_BASE}/api/admin/forge-card`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(cardData),
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      throw new ApiError(
        payload?.error || `Forge request rejected (${response.status})`,
        response.status,
        payload?.code || (response.status === 404 ? undefined : 'FORGE_ERROR')
      );
    }

    if (!payload || typeof payload !== 'object' || !payload.card) {
      throw new ApiError(
        'Backend API returned a non-JSON response',
        502,
        'INVALID_API_RESPONSE'
      );
    }

    return payload as {
      ok: boolean;
      card: AdminCustomSkillTemplate;
      config?: GameConfigPayload;
    };
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) {
      throw err;
    }

    // Frontend-only static preview fallback (1s server-latency simulation + token check)
    const delayMs = options?.previewDelayMs ?? 1000;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    assertValidPreviewAdminToken(token);

    const draft = buildForgedCardDraft(
      cardData as CardForgeFormInput,
      `admin-skill-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    );
    const createdCard: AdminCustomSkillTemplate = {
      ...draft,
      autoGrantToPlayers: true,
      createdAt: new Date().toISOString(),
    };
    return { ok: true, card: createdCard };
  }
}

export async function deleteForgedCardApi(
  cardId: string,
  adminToken: string
): Promise<{ ok: boolean; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError('Authorization token is required.', 401, 'ADMIN_FORGE_UNAUTHORIZED');
  }
  try {
    return await apiRequest<{ ok: boolean; config: GameConfigPayload }>(
      `/api/admin/forge-card/${encodeURIComponent(cardId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) throw err;
    await new Promise((resolve) => setTimeout(resolve, 350));
    assertValidPreviewAdminToken(token);
    return { ok: true };
  }
}

export async function deploySystemEventApi(
  payload: Record<string, unknown>,
  adminToken: string
): Promise<{ event: GlobalSystemEvent; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError('Authorization token is required.', 401, 'ADMIN_FORGE_UNAUTHORIZED');
  }
  try {
    return await apiRequest<{ event: GlobalSystemEvent; config: GameConfigPayload }>(
      '/api/admin/forge-system-events',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    );
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) throw err;
    await new Promise((resolve) => setTimeout(resolve, 350));
    assertValidPreviewAdminToken(token);
    return {
      event: createGlobalSystemEvent(payload as unknown as GlobalSystemEventInput),
    };
  }
}

export async function deleteSystemEventApi(
  eventId: string,
  adminToken: string
): Promise<{ ok: boolean; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError('Authorization token is required.', 401, 'ADMIN_FORGE_UNAUTHORIZED');
  }
  try {
    return await apiRequest<{ ok: boolean; config: GameConfigPayload }>(
      `/api/admin/forge-system-events/${encodeURIComponent(eventId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) throw err;
    await new Promise((resolve) => setTimeout(resolve, 350));
    assertValidPreviewAdminToken(token);
    return { ok: true };
  }
}

export async function createCustomMonsterApi(
  monsterPayload: Record<string, unknown>,
  adminToken: string
): Promise<{ ok: boolean; monster: MonsterDefinition; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError('Authorization token is required.', 401, 'ADMIN_FORGE_UNAUTHORIZED');
  }
  try {
    return await apiRequest<{ ok: boolean; monster: MonsterDefinition; config: GameConfigPayload }>(
      '/api/admin/monsters',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(monsterPayload),
      }
    );
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) throw err;
    await new Promise((resolve) => setTimeout(resolve, 600));
    assertValidPreviewAdminToken(token);
    const name = String(monsterPayload.name || 'Abyssal Anomaly').trim();
    const tier = (monsterPayload.tier as MonsterDefinition['tier']) || 'Elite';
    const maxWil = Math.max(8, Number(monsterPayload.wil ?? monsterPayload.maxHp) || 24);
    const id = `mon-custom-${Date.now()}`;
    const fallbackMonster: MonsterDefinition = {
      id,
      tier,
      hideStats: Boolean(monsterPayload.hideStats),
      aiBehavior: (monsterPayload.aiBehavior as MonsterDefinition['aiBehavior']) || 'Aggressive',
      createdByAdmin: true,
      encounterWeight: 35,
      badOmenArenaId: tier === 'Boss' ? 'omen-sovereign-crypt' : 'omen-crimson-rift',
      difficultyLabel: `${tier} · Star Stream Threat`,
      rewardCoins: tier === 'Boss' ? 480 : tier === 'Elite' ? 260 : 150,
      rewardXp: tier === 'Boss' ? 180 : tier === 'Elite' ? 110 : 65,
      dropRate: 0.45,
      character: {
        id,
        name,
        level: tier === 'Boss' ? 12 : tier === 'Elite' ? 7 : 3,
        primaryType: 'PWR',
        imageUrl: String(monsterPayload.imageUrl || ''),
        stats: {
          pwr: Number(monsterPayload.pwr ?? monsterPayload.str) || 14,
          shd: Number(monsterPayload.shd ?? monsterPayload.cha) || 12,
          gui: Number(monsterPayload.gui ?? monsterPayload.wis) || 12,
          wil: maxWil,
        },
        currentWil: maxWil,
        maxWil,
        isMonster: true,
        monsterTier: tier,
        hideStats: Boolean(monsterPayload.hideStats),
      },
      exclusiveSkills: (monsterPayload.exclusiveSkills as SkillCardData[]) || [],
    };
    return { ok: true, monster: fallbackMonster };
  }
}

export async function deleteCustomMonsterApi(
  monsterId: string,
  adminToken: string
): Promise<{ ok: boolean; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError('Authorization token is required.', 401, 'ADMIN_FORGE_UNAUTHORIZED');
  }
  try {
    return await apiRequest<{ ok: boolean; config: GameConfigPayload }>(
      `/api/admin/monsters/${encodeURIComponent(monsterId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) throw err;
    assertValidPreviewAdminToken(token);
    return { ok: true };
  }
}

export async function applySystemOverrideApi(
  overridePayload: Partial<SystemOverrideConfig>,
  adminToken: string
): Promise<{ ok: boolean; systemOverride: SystemOverrideConfig; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError('Authorization token is required.', 401, 'ADMIN_FORGE_UNAUTHORIZED');
  }
  try {
    return await apiRequest<{
      ok: boolean;
      systemOverride: SystemOverrideConfig;
      config: GameConfigPayload;
    }>('/api/admin/system-override', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(overridePayload),
    });
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) throw err;
    await new Promise((resolve) => setTimeout(resolve, 400));
    assertValidPreviewAdminToken(token);
    return {
      ok: true,
      systemOverride: overridePayload as SystemOverrideConfig,
    };
  }
}

export async function updateStudyConfigApi(
  studySettings: StudyConfig,
  adminToken: string
): Promise<{ ok: boolean; studySettings: StudyConfig; config?: GameConfigPayload }> {
  const token = String(adminToken || '').trim();
  if (!token) {
    throw new ApiError('Authorization token is required.', 401, 'ADMIN_FORGE_UNAUTHORIZED');
  }
  try {
    return await apiRequest<{
      ok: boolean;
      studySettings: StudyConfig;
      config: GameConfigPayload;
    }>('/api/admin/study-config', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(studySettings),
    });
  } catch (err) {
    if (!isOfflineStaticPreviewError(err)) throw err;
    assertValidPreviewAdminToken(token);
    return { ok: true, studySettings };
  }
}

export async function submitStudyTelemetryApi(payload: {
  playerId: string;
  playerName: string;
  turnNumber: number;
  action: 'ATTACK' | 'GUARD' | 'FLEE';
  playedCardName: string | null;
  reactionTimeMs: number;
  hpPct: number;
}): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/study/telemetry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking telemetry submission
  }
}

export async function getStoryGlobalFeedApi(): Promise<{
  pioneers: Record<string, PioneerRecord>;
  broadcasts: GlobalStoryBroadcast[];
}> {
  try {
    const data = await apiRequest<{
      pioneers?: Record<string, PioneerRecord>;
      broadcasts?: GlobalStoryBroadcast[];
    }>('/api/story/global-feed');
    return {
      pioneers: data.pioneers || {},
      broadcasts: Array.isArray(data.broadcasts) ? data.broadcasts : [],
    };
  } catch {
    return { pioneers: {}, broadcasts: [] };
  }
}

export async function reportStoryChapterClearApi(payload: {
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  username: string;
  playerId: string;
}): Promise<{
  isPioneer: boolean;
  pioneers: Record<string, PioneerRecord>;
  broadcasts: GlobalStoryBroadcast[];
}> {
  try {
    const data = await apiRequest<{
      isPioneer?: boolean;
      pioneers?: Record<string, PioneerRecord>;
      broadcasts?: GlobalStoryBroadcast[];
    }>('/api/story/chapter-clear', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return {
      isPioneer: Boolean(data.isPioneer),
      pioneers: data.pioneers || {},
      broadcasts: Array.isArray(data.broadcasts) ? data.broadcasts : [],
    };
  } catch {
    return {
      isPioneer: false,
      pioneers: {},
      broadcasts: [
        {
          id: `local-bc-${Date.now()}`,
          chapterId: payload.chapterId,
          chapterNumber: payload.chapterNumber,
          username: payload.username,
          isPioneer: false,
          message: `[BROADCAST]: ${payload.username} has cleared Chapter ${payload.chapterNumber}!`,
          sentAt: new Date().toISOString(),
        },
      ],
    };
  }
}


