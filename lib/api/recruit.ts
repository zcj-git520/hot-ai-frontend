import axios from 'axios'

const client = axios.create({
  baseURL: '',
  timeout: 8000,
})

export interface MarketPulse {
  profession_id: number
  market_confidence_score: number | null
  data_freshness: 'fresh' | 'stale' | 'missing' | null
  last_metrics_date: string | null
  metric_window: string | null
  job_count: number | null
  salary_median: number | null
  ai_penetration_rate: number | null
  geo_distribution: Record<string, number> | null
}

export async function fetchMarketPulse(professionId: number): Promise<MarketPulse | null> {
  try {
    const res = await client.get(`/api/recruit/pulse/${professionId}`)
    if (!res.data || typeof res.data !== 'object') return null
    if (res.data.data_freshness === 'missing') return null
    return res.data as MarketPulse
  } catch {
    return null
  }
}

export async function fetchMarketPulseBatch(professionIds: number[]): Promise<Record<number, MarketPulse>> {
  const out: Record<number, MarketPulse> = {}
  await Promise.all(professionIds.map(async (id) => {
    const p = await fetchMarketPulse(id)
    if (p) out[id] = p
  }))
  return out
}

export interface JobListItem {
  id: number
  title: string
  company: string
  city: string
  salary_min: number | null
  salary_max: number | null
  salary_currency: string | null
  description: string
  url: string
  platform: string
  crawled_at: string
  profession_id: number | null
  ai_keyword_count: number
  ai_keywords: string[]
}

export interface JobListResponse {
  jobs: JobListItem[]
  total: number
  limit: number
  offset: number
}

export interface CompanyCount { company: string; count: number }
export interface SalaryBucketCount { bucket: string; count: number }
export interface KeywordCount { keyword: string; count: number }

export interface JobStatsResponse {
  profession_id: number
  top_companies: CompanyCount[]
  salary_distribution: SalaryBucketCount[]
  city_distribution: Record<string, number>
  ai_keywords_top: KeywordCount[]
  sample_size: number
}

export interface FetchJobsParams {
  profession_id?: number
  city?: string
  min_salary?: number
  has_ai?: boolean
  limit?: number
  offset?: number
}

export async function fetchJobs(params: FetchJobsParams = {}): Promise<JobListResponse> {
  const q: Record<string, string> = {}
  if (params.profession_id) q.profession_id = String(params.profession_id)
  if (params.city) q.city = params.city
  if (params.min_salary) q.min_salary = String(params.min_salary)
  if (params.has_ai) q.has_ai = 'true'
  if (params.limit) q.limit = String(params.limit)
  if (params.offset) q.offset = String(params.offset)
  const res = await client.get('/api/recruit/jobs', { params: q })
  return res.data as JobListResponse
}

export async function fetchJobsStats(professionId: number): Promise<JobStatsResponse | null> {
  try {
    const res = await client.get('/api/recruit/jobs/stats', { params: { profession_id: professionId } })
    return res.data as JobStatsResponse
  } catch {
    return null
  }
}