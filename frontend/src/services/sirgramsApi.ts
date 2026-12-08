import { Platform } from 'react-native';

export interface EarthquakeDto {
  id: string;
  magnitude: number;
  depthKm: number;
  latitude: number;
  longitude: number;
  locationDescription: string;
  occurredAt: string;
}

export interface VolcanoBulletinDto {
  bulletinDate: string;
  alertLevel: number;
  alertDescription: string;
  volcanicEarthquakeCount: number | null;
  sulfurDioxideTonnesPerDay: number | null;
  plume: string | null;
  groundDeformation: string | null;
  sourceUrl: string;
}

export interface VolcanoDto {
  id: string;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  province: string;
  latestBulletin: VolcanoBulletinDto | null;
}

export interface TyphoonDto {
  id: string;
  externalId: string;
  name: string;
  latitude: number;
  longitude: number;
  maximumSustainedWindKph: number;
  gustinessKph: number;
  movementSpeedKph: number;
  movementDirection: string;
  observedAt: string;
  isSample: boolean;
}

export interface TyphoonPositionDto {
  typhoonId: string;
  name: string;
  latitude: number;
  longitude: number;
  maximumSustainedWindKph: number;
  gustinessKph: number;
  movementSpeedKph: number;
  movementDirection: string;
  observedAt: string;
  isSample: boolean;
  isPollTimestamp: boolean;
}

export interface FloodRiskDto {
  id: string;
  basinCode: string;
  basinName: string;
  status: string;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' | string;
  rainfallAdvisoryLevel: 'NONE' | 'YELLOW' | 'ORANGE' | 'RED' | string;
  rainfallMmPerHr: number | null;
  sourceUrl: string | null;
  observedAt: string;
  updatedAt: string;
}

export interface FloodSyncResponse {
  syncedCount: number;
  alertsCreated: number;
  basins: FloodRiskDto[];
}

export interface AlertNotificationDto {
  id: string;
  externalKey: string;
  title: string;
  message: string;
  hazardType: 'Earthquake' | 'Volcano' | 'Typhoon' | 'Flood' | 'General' | string;
  severity: 'CRITICAL' | 'WARNING' | 'ADVISORY' | string;
  region: string;
  isNdrrmcAlert: boolean;
  isRead: boolean;
  acknowledgedAt: string | null;
  createdAt: string;
}

export interface CreateAlertNotificationRequest {
  title: string;
  message: string;
  hazardType: 'Earthquake' | 'Volcano' | 'Typhoon' | 'Flood' | 'General';
  severity: 'CRITICAL' | 'WARNING' | 'ADVISORY';
  region: string;
  isNdrrmcAlert?: boolean;
}

export interface SyncNotificationsResponse {
  createdCount: number;
  totalCount: number;
  notifications: AlertNotificationDto[];
}

export interface OpenWeatherRainfallPoint {
  city: string;
  latitude: number;
  longitude: number;
  rainMmPerHr: number;
  temperatureC: number;
  humidityPct: number;
  windKph: number;
  condition: string;
  advisoryLevel: 'NONE' | 'YELLOW' | 'ORANGE' | 'RED';
  observedAt: string;
}

export type UserRole = 'guest' | 'registered' | 'admin';

export interface UserProfileDto {
  id: string;
  fullName: string;
  email: string;
  role: UserRole | string;
  createdAt: string;
}

export interface AuthResponseDto {
  token: string;
  user: UserProfileDto;
}

export interface GoBagStateDto {
  checkedItemIds: string[];
  updatedAt: string;
}

export class ApiError extends Error {
  readonly status: number | null;
  readonly endpoint: string;

  constructor(message: string, endpoint: string, status: number | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getApiBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:5013' : 'http://localhost:5013';
}

export function getPhivolcsApiBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_PHIVOLCS_API_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }
  return 'http://sirgrams.runasp.net';
}

async function requestJson<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  options?: { body?: unknown; signal?: AbortSignal; baseUrl?: string }
): Promise<T> {
  const baseUrl = options?.baseUrl ?? getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options?.signal,
    });
  } catch (err) {
    if (options?.signal?.aborted) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Network request failed';
    console.error(`[SirGRAMS API] Network error on ${method} ${url}:`, err);
    throw new ApiError(`Network error: ${message}`, path, null);
  }

  if (!response.ok) {
    let bodySnippet = '';
    try {
      bodySnippet = (await response.text()).slice(0, 200);
    } catch {
      // ignore body read failure
    }
    const detail = bodySnippet ? ` — ${bodySnippet}` : '';
    const message = `HTTP ${response.status} ${response.statusText || 'Error'}${detail}`;
    console.error(`[SirGRAMS API] ${message} on ${method} ${url}`);
    throw new ApiError(message, path, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function fetchJson<T>(
  path: string,
  signal?: AbortSignal,
  baseUrl: string = getApiBaseUrl()
): Promise<T> {
  return requestJson<T>('GET', path, { signal, baseUrl });
}

export function formatApiError(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Unexpected error communicating with backend API.';
}

/**
 * GET /api/earthquakes?limit={limit}
 */
export function fetchRecentEarthquakes(
  limit = 10,
  signal?: AbortSignal
): Promise<EarthquakeDto[]> {
  return fetchJson<EarthquakeDto[]>(
    `/api/earthquakes?limit=${limit}`,
    signal,
    getPhivolcsApiBaseUrl()
  );
}

/**
 * GET /api/volcanoes
 */
export function fetchVolcanoStatuses(signal?: AbortSignal): Promise<VolcanoDto[]> {
  return fetchJson<VolcanoDto[]>('/api/volcanoes', signal, getPhivolcsApiBaseUrl());
}

/**
 * GET /api/typhoons?limit={limit}
 */
export function fetchActiveTyphoons(
  limit = 10,
  signal?: AbortSignal
): Promise<TyphoonDto[]> {
  return fetchJson<TyphoonDto[]>(`/api/typhoons?limit=${limit}`, signal);
}

/**
 * GET /api/typhoons/history?date={YYYY-MM-DD}&...
 */
export function fetchTyphoonHistory(
  date: string,
  options?: { typhoonId?: string; includeSample?: boolean; limit?: number },
  signal?: AbortSignal
): Promise<TyphoonPositionDto[]> {
  const params = new URLSearchParams({ date });
  if (options?.typhoonId) params.set('typhoonId', options.typhoonId);
  if (options?.includeSample !== undefined) {
    params.set('includeSample', String(options.includeSample));
  }
  if (options?.limit !== undefined) params.set('limit', String(options.limit));
  return fetchJson<TyphoonPositionDto[]>(`/api/typhoons/history?${params.toString()}`, signal);
}

/**
 * GET /api/typhoons/{typhoonId}/position?at={ISO-8601}&includeSample={bool}
 */
export function fetchTyphoonPositionAt(
  typhoonId: string,
  at: string,
  includeSample = false,
  signal?: AbortSignal
): Promise<TyphoonPositionDto> {
  const params = new URLSearchParams({
    at,
    includeSample: String(includeSample),
  });
  return fetchJson<TyphoonPositionDto>(
    `/api/typhoons/${typhoonId}/position?${params.toString()}`,
    signal
  );
}

/**
 * GET /api/floods?riskLevel={riskLevel}
 */
export function fetchFloodRisks(
  riskLevel?: string,
  signal?: AbortSignal
): Promise<FloodRiskDto[]> {
  const query = riskLevel ? `?riskLevel=${encodeURIComponent(riskLevel)}` : '';
  return fetchJson<FloodRiskDto[]>(`/api/floods${query}`, signal);
}

/**
 * POST /api/floods/sync — triggers live PAGASA river basin scrape & upsert.
 */
export function syncFloodRisksFromPagasa(
  signal?: AbortSignal
): Promise<FloodSyncResponse> {
  return requestJson<FloodSyncResponse>('POST', '/api/floods/sync', { signal });
}

/**
 * GET /api/notifications?unreadOnly={bool}&severity={severity}&limit={limit}
 */
export function fetchNotifications(
  options?: { unreadOnly?: boolean; severity?: string; limit?: number },
  signal?: AbortSignal
): Promise<AlertNotificationDto[]> {
  const params = new URLSearchParams();
  if (options?.unreadOnly) params.set('unreadOnly', 'true');
  if (options?.severity) params.set('severity', options.severity);
  if (options?.limit) params.set('limit', String(options.limit));
  const qs = params.toString();
  return fetchJson<AlertNotificationDto[]>(`/api/notifications${qs ? `?${qs}` : ''}`, signal);
}

/**
 * POST /api/notifications — creates an NDRRMC-style emergency alert notification.
 */
export function createAlertNotification(
  payload: CreateAlertNotificationRequest,
  signal?: AbortSignal
): Promise<AlertNotificationDto> {
  return requestJson<AlertNotificationDto>('POST', '/api/notifications', {
    body: payload,
    signal,
  });
}

/**
 * POST /api/notifications/sync-high-risk — scans live DB hazards and creates NDRRMC alerts.
 */
export function syncHighRiskNotifications(
  signal?: AbortSignal
): Promise<SyncNotificationsResponse> {
  return requestJson<SyncNotificationsResponse>('POST', '/api/notifications/sync-high-risk', {
    signal,
  });
}

/**
 * PATCH /api/notifications/{id}/read — marks a notification as read/acknowledged.
 */
export function markNotificationRead(
  id: string,
  signal?: AbortSignal
): Promise<{ id: string; isRead: boolean }> {
  return requestJson<{ id: string; isRead: boolean }>('PATCH', `/api/notifications/${id}/read`, {
    signal,
  });
}

/**
 * PATCH /api/notifications/read-all — marks all unread notifications as read.
 */
export function markAllNotificationsRead(
  signal?: AbortSignal
): Promise<{ updatedCount: number }> {
  return requestJson<{ updatedCount: number }>('PATCH', '/api/notifications/read-all', {
    signal,
  });
}

/**
 * DELETE /api/notifications/{id} — deletes a notification.
 */
export function deleteNotification(id: string, signal?: AbortSignal): Promise<void> {
  return requestJson<void>('DELETE', `/api/notifications/${id}`, { signal });
}

/**
 * POST /api/auth/register — creates a new registered user and returns a JWT token.
 */
export function registerUser(
  payload: { fullName: string; email: string; password: string },
  signal?: AbortSignal
): Promise<AuthResponseDto> {
  return requestJson<AuthResponseDto>('POST', '/api/auth/register', {
    body: payload,
    signal,
  });
}

/**
 * POST /api/auth/login — authenticates user credentials and returns a JWT token.
 */
export function loginUser(
  payload: { identifier: string; password: string },
  signal?: AbortSignal
): Promise<AuthResponseDto> {
  return requestJson<AuthResponseDto>('POST', '/api/auth/login', {
    body: payload,
    signal,
  });
}

/**
 * GET /api/auth/me — validates the active JWT token and returns the user profile.
 */
export function fetchCurrentUser(signal?: AbortSignal): Promise<UserProfileDto> {
  return requestJson<UserProfileDto>('GET', '/api/auth/me', { signal });
}

/**
 * GET /api/gobag — fetches the authenticated user's persisted Go-Health Bag checklist.
 */
export function fetchMyGoBag(signal?: AbortSignal): Promise<GoBagStateDto> {
  return requestJson<GoBagStateDto>('GET', '/api/gobag', { signal });
}

/**
 * PUT /api/gobag — persists the authenticated user's Go-Health Bag checklist to PostgreSQL.
 */
export function updateMyGoBag(
  checkedItemIds: string[],
  signal?: AbortSignal
): Promise<GoBagStateDto> {
  return requestJson<GoBagStateDto>('PUT', '/api/gobag', {
    body: { checkedItemIds },
    signal,
  });
}

const PH_RAINFALL_STATIONS = [
  { city: 'Metro Manila', lat: 14.5995, lon: 120.9842 },
  { city: 'Baguio', lat: 16.4023, lon: 120.596 },
  { city: 'Tuguegarao', lat: 17.6132, lon: 121.727 },
  { city: 'Legazpi', lat: 13.1391, lon: 123.7438 },
  { city: 'Cebu City', lat: 10.3157, lon: 123.8854 },
  { city: 'Cagayan de Oro', lat: 8.4542, lon: 124.6319 },
  { city: 'Davao City', lat: 7.1907, lon: 125.4553 },
];

function classifyPagasaRainfall(mmPerHr: number): 'NONE' | 'YELLOW' | 'ORANGE' | 'RED' {
  if (mmPerHr > 30) return 'RED';
  if (mmPerHr >= 15) return 'ORANGE';
  if (mmPerHr >= 7.5) return 'YELLOW';
  return 'NONE';
}

export function getOpenWeatherApiKey(): string | null {
  const key = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY?.trim();
  return key || null;
}

/**
 * Fetches live rainfall telemetry across major Philippine stations from OpenWeatherMap.
 */
export async function fetchPhilippinesRainfall(
  signal?: AbortSignal
): Promise<OpenWeatherRainfallPoint[]> {
  const apiKey = getOpenWeatherApiKey();
  if (!apiKey) {
    throw new ApiError(
      'Missing EXPO_PUBLIC_OPENWEATHER_API_KEY in frontend/.env',
      'openweathermap',
      null
    );
  }

  const results = await Promise.all(
    PH_RAINFALL_STATIONS.map(async (st) => {
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${st.lat}&lon=${st.lon}&appid=${encodeURIComponent(apiKey)}&units=metric`;
      const res = await fetch(url, { signal });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        console.error(`[OpenWeatherMap] HTTP ${res.status} for ${st.city}:`, text);
        throw new ApiError(
          `OpenWeatherMap HTTP ${res.status}${text ? ` — ${text.slice(0, 120)}` : ''}`,
          'openweathermap',
          res.status
        );
      }
      const json = await res.json();
      const rain1h = typeof json?.rain?.['1h'] === 'number' ? json.rain['1h'] : 0;
      const rain3h = typeof json?.rain?.['3h'] === 'number' ? json.rain['3h'] / 3 : 0;
      const rainMmPerHr = Number((rain1h || rain3h).toFixed(1));
      const windMs = typeof json?.wind?.speed === 'number' ? json.wind.speed : 0;
      return {
        city: st.city,
        latitude: st.lat,
        longitude: st.lon,
        rainMmPerHr,
        temperatureC: typeof json?.main?.temp === 'number' ? Math.round(json.main.temp) : 0,
        humidityPct: typeof json?.main?.humidity === 'number' ? json.main.humidity : 0,
        windKph: Math.round(windMs * 3.6),
        condition: json?.weather?.[0]?.description ?? 'Clear',
        advisoryLevel: classifyPagasaRainfall(rainMmPerHr),
        observedAt: json?.dt
          ? new Date(json.dt * 1000).toISOString()
          : new Date().toISOString(),
      } satisfies OpenWeatherRainfallPoint;
    })
  );

  return results.sort((a, b) => b.rainMmPerHr - a.rainMmPerHr);
}
