import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { getAccessToken } from '../auth/session'

type Period = 'Monthly' | 'Quarterly' | 'Yearly'
type IconType = 'users' | 'advisor' | 'clock' | 'user' | 'document' | 'group' | 'settings'

interface DashboardStats {
  totalUsers: number
  taxpayers: number
  advisors: number
  admins: number
  pendingAdvisorApprovals: number
}

interface DashboardUser {
  user_id: string
  email: string
  created_at: string
  user_roles: { roles: { role_name: string } }[]
  taxpayer_profiles: { full_name: string; district?: string | null } | null
}

interface ApiResult<T> {
  message?: string
  data?: T
}

interface ChartData {
  labels: string[]
  users: number[]
  advisors: number[]
}

interface Region {
  name: string
  users: number
}

function Icon({
  type,
  className = 'h-6 w-6',
}: {
  type: IconType
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {type === 'users' && (
        <>
          <circle cx="9" cy="8" r="3" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M3 19v-1a6 6 0 0 1 12 0v1H3Z" />
          <path d="M16 14a5 5 0 0 1 5 5h-4" />
        </>
      )}
      {type === 'advisor' && (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </>
      )}
      {type === 'clock' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      )}
      {type === 'user' && (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 21a7 7 0 0 1 14 0" />
        </>
      )}
      {type === 'document' && (
        <>
          <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M14 3v5h5M9 13h6M9 17h6" />
        </>
      )}
      {type === 'group' && (
        <>
          <circle cx="9" cy="8" r="3" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M3 20a6 6 0 0 1 12 0M16 15a5 5 0 0 1 5 5" />
        </>
      )}
      {type === 'settings' && (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.7Z" />
        </>
      )}
    </svg>
  )
}

function getBucketStart(date: Date, period: Period): Date {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()

  if (period === 'Yearly') {
    return new Date(Date.UTC(year, 0, 1))
  }

  if (period === 'Quarterly') {
    return new Date(Date.UTC(year, Math.floor(month / 3) * 3, 1))
  }

  return new Date(Date.UTC(year, month, 1))
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function buildChartData(users: DashboardUser[], period: Period): ChartData {
  const bucketCount = period === 'Monthly' ? 12 : period === 'Quarterly' ? 4 : 5
  const monthsPerBucket = period === 'Monthly' ? 1 : period === 'Quarterly' ? 3 : 12
  const currentBucket = getBucketStart(new Date(), period)

  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const monthsBack = monthsPerBucket * (bucketCount - index - 1)
    const start = new Date(
      Date.UTC(
        currentBucket.getUTCFullYear(),
        currentBucket.getUTCMonth() - monthsBack,
        1,
      ),
    )

    let label: string

    if (period === 'Monthly') {
      const month = start.toLocaleString('en', {
        month: 'short',
        timeZone: 'UTC',
      })
      label = `${month} '${String(start.getUTCFullYear()).slice(-2)}`
    } else if (period === 'Quarterly') {
      label = `Q${Math.floor(start.getUTCMonth() / 3) + 1} ${start.getUTCFullYear()}`
    } else {
      label = String(start.getUTCFullYear())
    }

    return {
      key: dateKey(start),
      label,
      users: 0,
      advisors: 0,
    }
  })

  const bucketByKey = new Map(buckets.map((bucket) => [bucket.key, bucket]))

  for (const user of users) {
    const createdAt = new Date(user.created_at)

    if (Number.isNaN(createdAt.getTime())) {
      continue
    }

    const key = dateKey(getBucketStart(createdAt, period))
    const bucket = bucketByKey.get(key)

    if (!bucket) {
      continue
    }

    bucket.users += 1

    if (user.user_roles.some(({ roles }) => roles.role_name === 'ADVISOR')) {
      bucket.advisors += 1
    }
  }

  return {
    labels: buckets.map(({ label }) => label),
    users: buckets.map(({ users: count }) => count),
    advisors: buckets.map(({ advisors: count }) => count),
  }
}

function getTopRegions(users: DashboardUser[]): Region[] {
  const counts = new Map<string, number>()

  for (const user of users) {
    const district = user.taxpayer_profiles?.district?.trim()

    if (district) {
      counts.set(district, (counts.get(district) ?? 0) + 1)
    }
  }

  const sorted = [...counts.entries()]
    .map(([name, count]) => ({ name, users: count }))
    .sort((a, b) => b.users - a.users)

  if (sorted.length <= 4) {
    return sorted
  }

  const topThree = sorted.slice(0, 3)
  const otherCount = sorted.slice(3).reduce((sum, region) => sum + region.users, 0)

  return [...topThree, { name: 'Other Regions', users: otherCount }]
}

function formatRelativeTime(value: string): string {
  const date = new Date(value)
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))

  if (Number.isNaN(date.getTime())) {
    return 'Recently'
  }

  if (elapsedSeconds < 60) {
    return 'Just now'
  }

  const minutes = Math.floor(elapsedSeconds / 60)

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  }

  const hours = Math.floor(minutes / 60)

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`
  }

  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

function formatAxisValue(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k` : String(value)
}

export default function AdminDashboard() {
  const [period, setPeriod] = useState<Period>('Monthly')
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [users, setUsers] = useState<DashboardUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadDashboard() {
      setLoading(true)
      setError(null)

      const accessToken = getAccessToken()

      if (!accessToken) {
        if (!cancelled) {
          setError('Sign in as an admin to view dashboard statistics.')
          setLoading(false)
        }
        return
      }

      try {
        const headers = {
          Authorization: `Bearer ${accessToken}`,
        }

        const [statsResponse, usersResponse] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_BASE_URL}/api/admin/dashboard`, {
            headers,
          }),
          fetch(`${import.meta.env.VITE_API_BASE_URL}/api/admin/users`, {
            headers,
          }),
        ])

        const [statsResult, usersResult]: [
          ApiResult<DashboardStats>,
          ApiResult<DashboardUser[]>,
        ] = await Promise.all([statsResponse.json(), usersResponse.json()])

        if (!statsResponse.ok || !statsResult.data) {
          throw new Error(statsResult.message || 'Unable to load dashboard statistics.')
        }

        if (!usersResponse.ok || !usersResult.data) {
          throw new Error(usersResult.message || 'Unable to load user registration data.')
        }

        if (!cancelled) {
          setStats(statsResult.data)
          setUsers(usersResult.data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to load dashboard data.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadDashboard()

    return () => {
      cancelled = true
    }
  }, [retryCount])

  const chartData = useMemo(() => buildChartData(users, period), [users, period])
  const regions = useMemo(() => getTopRegions(users), [users])
  const recentUsers = useMemo(
    () =>
      [...users]
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        )
        .slice(0, 4),
    [users],
  )

  const maxChartValue = Math.max(0, ...chartData.users, ...chartData.advisors)
  const chartMaximum = Math.max(4, Math.ceil(maxChartValue / 4) * 4)
  const chartTicks = [0, 1, 2, 3, 4].map((step) => (chartMaximum / 4) * step)

  const chartX = (index: number) =>
    48 + (index / Math.max(chartData.labels.length - 1, 1)) * 620

  const chartY = (value: number) => 178 - (value / chartMaximum) * 145

  const userPoints = chartData.users
    .map((value, index) => `${chartX(index)},${chartY(value)}`)
    .join(' ')

  const advisorPoints = chartData.advisors
    .map((value, index) => `${chartX(index)},${chartY(value)}`)
    .join(' ')

  const roleTotal = stats
    ? stats.taxpayers + stats.advisors + stats.admins
    : 0

  const taxpayerEnd =
    roleTotal > 0 ? (stats!.taxpayers / roleTotal) * 100 : 0
  const advisorEnd =
    roleTotal > 0
      ? taxpayerEnd + (stats!.advisors / roleTotal) * 100
      : 0

  const donutBackground =
    roleTotal > 0
      ? `conic-gradient(#2563EB 0% ${taxpayerEnd}%, #2DD4BF ${taxpayerEnd}% ${advisorEnd}%, #8B5CF6 ${advisorEnd}% 100%)`
      : '#E2E8F0'

  const maxRegionUsers = Math.max(1, ...regions.map((region) => region.users))

  const rolePercent = (count: number) =>
    roleTotal > 0 ? Math.round((count / roleTotal) * 100) : 0

  return (
    <div className="space-y-4 bg-slate-50 p-4 text-[#173453] sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-[28px]">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Overview of system activity and pending actions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRetryCount((count) => count + 1)}
          disabled={loading}
          className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold shadow-sm disabled:opacity-60"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="rounded-lg border border-red-300 px-3 py-1.5 font-semibold hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      <section
        aria-label="Dashboard statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          icon="users"
          label="Total Users"
          value={formatCount(stats?.totalUsers, loading)}
          detail="Registered accounts"
        />

        <StatCard
    icon="user"
    label="Taxpayers"
    value={formatCount(stats?.taxpayers, loading)}
    detail="Accounts with the taxpayer role"
  />

        <StatCard
          icon="advisor"
          label="Tax Advisors"
          value={formatCount(stats?.advisors, loading)}
          detail="Accounts with the advisor role"
        />

        <div className="flex items-center gap-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <div className="rounded-full bg-blue-100 p-3 text-blue-600">
            <Icon type="clock" className="h-8 w-8" />
          </div>
          <div>
            <p className="text-sm font-semibold">Pending Advisor Approvals</p>
            <p className="mt-1 text-2xl font-bold">
              {formatCount(stats?.pendingAdvisorApprovals, loading)}
            </p>
            <Link
              to="/admin/users"
              className="mt-1 inline-block text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              Review Requests →
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="rounded-xl border border-blue-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold">▥ &nbsp; System Overview</h2>

            <div
              className="flex rounded-full bg-slate-50 p-1"
              aria-label="Chart period"
            >
              {(['Monthly', 'Quarterly', 'Yearly'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPeriod(option)}
                  aria-pressed={period === option}
                  className={`rounded-full px-3 py-1 text-xs transition ${
                    period === option
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-blue-50'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex justify-end gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
              New registrations
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
              New advisors
            </span>
          </div>

          <div className="mt-2 overflow-hidden">
            <svg
              viewBox="0 0 700 220"
              className="w-full"
              role="img"
              aria-label={`${period} new user and advisor registrations`}
            >
              {chartTicks.map((tick) => {
                const y = chartY(tick)

                return (
                  <g key={tick}>
                    <line
                      x1="48"
                      y1={y}
                      x2="680"
                      y2={y}
                      stroke="#E5EDF8"
                    />
                    <text
                      x="8"
                      y={y + 4}
                      fill="#64748B"
                      fontSize="12"
                    >
                      {formatAxisValue(tick)}
                    </text>
                  </g>
                )
              })}

              {chartData.labels.map((label, index) => (
                <g key={label}>
                  <line
                    x1={chartX(index)}
                    y1="33"
                    x2={chartX(index)}
                    y2="178"
                    stroke="#F1F5F9"
                  />
                  <text
                    x={chartX(index)}
                    y="202"
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="11"
                  >
                    {label}
                  </text>
                </g>
              ))}

              <polyline
                points={userPoints}
                fill="none"
                stroke="#2563EB"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <polyline
                points={advisorPoints}
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {chartData.users.map((value, index) => (
                <circle
                  key={`user-${chartData.labels[index]}`}
                  cx={chartX(index)}
                  cy={chartY(value)}
                  r="3.5"
                  fill="#2563EB"
                />
              ))}
              {chartData.advisors.map((value, index) => (
                <circle
                  key={`advisor-${chartData.labels[index]}`}
                  cx={chartX(index)}
                  cy={chartY(value)}
                  r="3.5"
                  fill="#2DD4BF"
                />
              ))}
            </svg>
          </div>
        </div>

        <div className="rounded-xl border border-blue-200 bg-white p-4">
          <h2 className="font-bold">
            <span className="text-blue-600">●</span> &nbsp; User Distribution
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-5 py-5">
            <div
              className="flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
              style={{ background: donutBackground }}
              role="img"
              aria-label={`Role distribution: ${stats?.taxpayers ?? 0} taxpayers, ${stats?.advisors ?? 0} advisors, ${stats?.admins ?? 0} administrators`}
            >
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white text-center">
                <strong className="text-xl">
                  {formatCount(stats ? roleTotal : undefined, loading)}
                </strong>
                <span className="text-xs">Role Assignments</span>
              </div>
            </div>

            <ul className="space-y-3 text-sm">
              <Legend
                color="bg-blue-600"
                label="Taxpayers"
                value={stats ? `${stats.taxpayers.toLocaleString()} (${rolePercent(stats.taxpayers)}%)` : '—'}
              />
              <Legend
                color="bg-teal-400"
                label="Tax Advisors"
                value={stats ? `${stats.advisors.toLocaleString()} (${rolePercent(stats.advisors)}%)` : '—'}
              />
              <Legend
                color="bg-violet-500"
                label="Administrators"
                value={stats ? `${stats.admins.toLocaleString()} (${rolePercent(stats.admins)}%)` : '—'}
              />
            </ul>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-blue-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">⚡ &nbsp; Recent Registrations</h2>
            <Link
              to="/admin/users"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              View All →
            </Link>
          </div>

          {recentUsers.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {recentUsers.map((user) => (
                <li
                  key={user.user_id}
                  className="flex items-center gap-3 py-2.5"
                >
                  <span className="rounded-full bg-blue-100 p-2 text-blue-600">
                    <Icon type="user" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">New user registered</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <time className="shrink-0 text-xs text-slate-500">
                    {formatRelativeTime(user.created_at)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              {loading ? 'Loading registrations...' : 'No registrations found.'}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-blue-200 bg-white p-4">
          <h2 className="font-bold">📍 &nbsp; Top Districts by Taxpayer Count</h2>

          {regions.length > 0 ? (
            <>
              <div className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 bg-blue-50 px-3 py-2 text-xs font-semibold">
                <span>District</span>
                <span>Taxpayers</span>
              </div>
              <ul>
                {regions.map((region) => (
                  <li
                    key={region.name}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-b border-slate-100 px-3 py-3 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="w-32 shrink-0 truncate sm:w-36">
                        {region.name}
                      </span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-blue-50">
                        <span
                          className="block h-full rounded-full bg-blue-600"
                          style={{
                            width: `${(region.users / maxRegionUsers) * 100}%`,
                          }}
                        />
                      </span>
                    </span>
                    <span>{region.users.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              {loading
                ? 'Loading district data...'
                : 'No district data is available from the admin users API.'}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

function formatCount(value: number | undefined, loading: boolean): string {
  if (value !== undefined) {
    return value.toLocaleString()
  }

  return loading ? 'Loading...' : '—'
}

function StatCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: IconType
  label: string
  value: string
  detail: string
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-blue-200 bg-white p-4">
      <div className="rounded-full bg-blue-50 p-3 text-blue-600">
        <Icon type={icon} className="h-8 w-8" />
      </div>
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-slate-500">{detail}</p>
      </div>
    </div>
  )
}

function Legend({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value: string
}) {
  return (
    <li className="flex items-center gap-2">
      <span className={`h-3 w-3 rounded-full ${color}`} />
      <span>{label}</span>
      <span className="font-medium">({value})</span>
    </li>
  )
}