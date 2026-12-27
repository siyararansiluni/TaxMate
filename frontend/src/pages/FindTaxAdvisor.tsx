import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import ConnectionRequestModal from '../components/ConnectionRequestModal'
import { getAdvisors } from '../data/Advisors'
import type { Advisor } from '../data/Advisors'

const ALL = 'All specializations'

const inputClass =
  'h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200'

function Icon({
  children,
  className = 'h-4 w-4',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const BriefcaseIcon = () => (
  <Icon>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18" />
  </Icon>
)

const PinIcon = () => (
  <Icon>
    <path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Icon>
)

const ArrowIcon = () => (
  <Icon className="h-4 w-4 transition-transform group-hover/btn:translate-x-1 motion-reduce:transition-none">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
)

function wordStartsWith(text: string, query: string) {
  return text
    .toLowerCase()
    .split(/[\s.,\-/&]+/)
    .some((word) => word.startsWith(query))
}

function FindTaxAdvisor() {
  const [advisors, setAdvisors] = useState<Advisor[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [specialization, setSpecialization] = useState(ALL)
  const [viewingAdvisor, setViewingAdvisor] = useState<Advisor | null>(null)
  const [requestingAdvisor, setRequestingAdvisor] = useState<Advisor | null>(
    null,
  )

  useEffect(() => {
    let cancelled = false

    async function loadAdvisors() {
      try {
        const loadedAdvisors = await getAdvisors()

        if (!cancelled) {
          setAdvisors(loadedAdvisors)
          setLoadError(null)
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load advisors.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadAdvisors()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!viewingAdvisor) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setViewingAdvisor(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [viewingAdvisor])

  const specializations = useMemo(
    () => [
      ALL,
      ...Array.from(
        new Set(
          advisors
            .map((advisor) => advisor.specialization)
            .filter((value): value is string => Boolean(value)),
        ),
      ),
    ],
    [advisors],
  )

  const results = useMemo(() => {
    const search = query.trim().toLowerCase()

    return advisors
      .filter((advisor) => {
        const matchesSpecialization =
          specialization === ALL ||
          advisor.specialization === specialization

        const matchesQuery =
          !search ||
          wordStartsWith(advisor.name, search) ||
          Boolean(
            advisor.specialization &&
              wordStartsWith(advisor.specialization, search),
          )

        return matchesSpecialization && matchesQuery
      })
      .sort((a, b) => {
        if (!search) return 0

        const aStartsWithQuery = a.name.toLowerCase().startsWith(search)
        const bStartsWithQuery = b.name.toLowerCase().startsWith(search)

        return Number(bStartsWithQuery) - Number(aStartsWithQuery)
      })
  }, [advisors, query, specialization])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  async function handleRequestSubmit(): Promise<void> {
    throw new Error('Connection requests are not connected to the server yet.')
  }

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-[#173453]">
          Find a Tax Advisor
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Explore advisor profiles and contact a professional.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="grid items-end gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-[2fr_1fr_auto]"
      >
        <div>
          <label
            htmlFor="advisor-search"
            className="mb-1.5 block text-sm font-medium text-[#173453]"
          >
            Search advisors
          </label>
          <input
            id="advisor-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or specialization"
            autoComplete="off"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="advisor-spec"
            className="mb-1.5 block text-sm font-medium text-[#173453]"
          >
            Specialization
          </label>
          <div className="relative">
            <select
              id="advisor-spec"
              value={specialization}
              onChange={(event) => setSpecialization(event.target.value)}
              className={`${inputClass} appearance-none pr-11`}
            >
              {specializations.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </div>

        <button
          type="submit"
          className="h-10 rounded-md bg-blue-600 px-8 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          Search
        </button>
      </form>

      <section aria-label="Available advisors">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-[#173453]">
            Available advisors
          </h2>
          {!loading && !loadError && (
            <p className="text-sm text-slate-500" aria-live="polite">
              {results.length} {results.length === 1 ? 'advisor' : 'advisors'}{' '}
              found
            </p>
          )}
        </div>

        {loading ? (
          <p className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading advisors…
          </p>
        ) : loadError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700"
          >
            {loadError}
          </p>
        ) : results.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            {advisors.length === 0
              ? 'There are no advisors available right now.'
              : 'No advisors match your search. Try a different name or specialization.'}
          </p>
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((advisor) => (
              <article
                key={advisor.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-base font-semibold text-[#173453] ring-4 ring-blue-50">
                    {advisor.profilePictureUrl ? (
                      <img
                        src={advisor.profilePictureUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      advisor.initials
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-semibold text-[#173453]">
                      {advisor.name}
                    </h3>
                    <p className="text-sm text-slate-500">{advisor.title}</p>
                  </div>
                </div>

                {advisor.specialization && (
                  <span className="mt-4 inline-flex w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    {advisor.specialization}
                  </span>
                )}

                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  {advisor.years !== null && (
                    <li className="flex items-center gap-2">
                      <span className="text-[#5B84B1]">
                        <BriefcaseIcon />
                      </span>
                      {advisor.years} years experience
                    </li>
                  )}
                  {advisor.location && (
                    <li className="flex items-center gap-2">
                      <span className="text-[#5B84B1]">
                        <PinIcon />
                      </span>
                      {advisor.location}
                    </li>
                  )}
                </ul>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setViewingAdvisor(advisor)}
                    className="group/btn inline-flex items-center justify-center gap-2 rounded-lg border border-blue-300 py-2.5 text-sm font-medium text-[#173453] transition-colors hover:border-[#5B84B1] hover:bg-[#5B84B1] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    View profile <ArrowIcon />
                  </button>

                  <button
                    type="button"
                    onClick={() => setRequestingAdvisor(advisor)}
                    className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    Send request
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {viewingAdvisor && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setViewingAdvisor(null)
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="advisor-profile-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-semibold text-[#173453]">
                  {viewingAdvisor.profilePictureUrl ? (
                    <img
                      src={viewingAdvisor.profilePictureUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    viewingAdvisor.initials
                  )}
                </span>
                <div className="min-w-0">
                  <h2
                    id="advisor-profile-title"
                    className="truncate text-xl font-semibold text-[#173453]"
                  >
                    {viewingAdvisor.name}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {viewingAdvisor.title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingAdvisor(null)}
                aria-label="Close advisor profile"
                className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              {viewingAdvisor.specialization && (
                <div>
                  <dt className="text-xs text-slate-500">Specialization</dt>
                  <dd className="mt-1 text-sm font-medium text-[#173453]">
                    {viewingAdvisor.specialization}
                  </dd>
                </div>
              )}
              {viewingAdvisor.years !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Experience</dt>
                  <dd className="mt-1 text-sm font-medium text-[#173453]">
                    {viewingAdvisor.years} years
                  </dd>
                </div>
              )}
              {viewingAdvisor.location && (
                <div>
                  <dt className="text-xs text-slate-500">Location</dt>
                  <dd className="mt-1 text-sm font-medium text-[#173453]">
                    {viewingAdvisor.location}
                  </dd>
                </div>
              )}
              {viewingAdvisor.email && (
                <div>
                  <dt className="text-xs text-slate-500">Email</dt>
                  <dd className="mt-1 wrap-break-words text-sm font-medium text-[#173453]">
                    {viewingAdvisor.email}
                  </dd>
                </div>
              )}
              {viewingAdvisor.phone && (
                <div>
                  <dt className="text-xs text-slate-500">Phone</dt>
                  <dd className="mt-1 text-sm font-medium text-[#173453]">
                    {viewingAdvisor.phone}
                  </dd>
                </div>
              )}
            </dl>

            {viewingAdvisor.about && (
              <div className="mt-5">
                <h3 className="text-sm font-semibold text-[#173453]">About</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {viewingAdvisor.about}
                </p>
              </div>
            )}

            {viewingAdvisor.services.length > 0 && (
              <div className="mt-5">
                <h3 className="text-sm font-semibold text-[#173453]">
                  Services
                </h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {viewingAdvisor.services.map((service) => (
                    <li
                      key={service}
                      className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700"
                    >
                      {service}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setViewingAdvisor(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setRequestingAdvisor(viewingAdvisor)
                  setViewingAdvisor(null)
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Send request
              </button>
            </div>
          </section>
        </div>
      )}

      {requestingAdvisor && (
        <ConnectionRequestModal
          open
          onClose={() => setRequestingAdvisor(null)}
          advisor={{
            name: requestingAdvisor.name,
            title: requestingAdvisor.title,
          }}
          services={
            requestingAdvisor.services.length > 0
              ? requestingAdvisor.services
              : undefined
          }
          onSubmit={handleRequestSubmit}
        />
      )}
    </div>
  )
}

export default FindTaxAdvisor