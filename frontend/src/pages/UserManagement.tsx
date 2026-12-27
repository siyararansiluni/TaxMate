import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { getAccessToken } from '../auth/session'

type UserRole = 'Tax Payer' | 'Tax Advisor'
type AccountStatus =
  | 'Active'
  | 'Pending Approval'
  | 'Pending Verification'
  | 'Deactivated'
type RoleFilter = 'All roles' | UserRole

type StatusFilter = 'All statuses' | AccountStatus



interface User {
  id: string
  name: string
  email: string
  role: UserRole
  status: AccountStatus
}

interface ApiUser {
  user_id: string
  email: string
  account_status: string
  user_roles: { roles: { role_name: string } }[]
  taxpayer_profiles: { full_name: string } | null
  advisor_profiles: { qualifications: string | null } | null
}

interface AdminUsersResponse {
  message: string
  data: ApiUser[]
}

function mapApiUser(user: ApiUser): User {
  const roleNames: Record<string, UserRole> = {
    TAXPAYER: 'Tax Payer',
    ADVISOR: 'Tax Advisor',
  }

  const statusNames: Record<string, AccountStatus> = {
    ACTIVE: 'Active',
    PENDING: 'Pending Approval',
    PENDING_APPROVAL: 'Pending Approval',
    PENDING_VERIFICATION: 'Pending Verification',
    DEACTIVATED: 'Deactivated',
  }

  const role = roleNames[user.user_roles[0]?.roles.role_name]
  const status = statusNames[user.account_status.toUpperCase()]

  if (!role || !status) {
    throw new Error(
      `Unsupported user role or account status for ${user.email}`,
    )
  }

  return {
    id: user.user_id,
    name: user.taxpayer_profiles?.full_name || user.email.split('@')[0],
    email: user.email,
    role,
    status,
  }
}

async function sendAdminUserAction(
  userId: string,
  method: 'PATCH' | 'DELETE',
  status?: 'ACTIVE' | 'DEACTIVATED',
): Promise<void> {
  const accessToken = getAccessToken()

  if (!accessToken) {
    throw new Error('Sign in as an admin to manage users.')
  }

  const url = `${import.meta.env.VITE_API_BASE_URL}/api/admin/users/${encodeURIComponent(userId)}${
    method === 'PATCH' ? '/status' : ''
  }`

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  }

  const options: RequestInit = { method, headers }

  if (status) {
    headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify({ status })
  }

  const response = await fetch(url, options)
  const result = (await response.json()) as { message?: string }

  if (!response.ok) {
    throw new Error(result.message || 'Unable to update user.')
  }
}

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [searchDraft, setSearchDraft] = useState('')
  const [roleDraft, setRoleDraft] = useState<RoleFilter>('All roles')
  const [viewingUser, setViewingUser] = useState<User | null>(null)
  const [managingUser, setManagingUser] = useState<User | null>(null)
  const [deletingUser, setDeletingUser] = useState<User | null>(null)
  const [statusFilter, setStatusFilter] =
  useState<StatusFilter>('All statuses')

  useEffect(() => {
    let cancelled = false

    async function loadUsers() {
      const accessToken = getAccessToken()

      if (!accessToken) {
        setLoadError('Sign in as an admin to view users.')
        setLoading(false)
        return
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/api/admin/users`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        )
        const result = (await response.json()) as AdminUsersResponse

        if (!response.ok) {
          throw new Error(result.message || 'Unable to load users.')
        }

        const loadedUsers = result.data
          .filter(
            (user) =>
              !user.user_roles.some(
                ({ roles }) => roles.role_name === 'ADMIN',
              ),
          )
          .map(mapApiUser)

        if (!cancelled) {
          setUsers(loadedUsers)
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load users.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadUsers()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!viewingUser && !managingUser && !deletingUser) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (deletingUser) {
          setDeletingUser(null)
          return
        }
        setViewingUser(null)
        setManagingUser(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [viewingUser, managingUser, deletingUser])

 const filteredUsers = useMemo(() => {
  const search = searchDraft.trim().toLowerCase()

  return users.filter((user) => {
    const matchesSearch =
      search.length === 0 ||
      user.name.toLowerCase().includes(search) ||
      user.email.toLowerCase().includes(search)

    const matchesRole =
      roleDraft === 'All roles' || user.role === roleDraft

    const matchesStatus =
      statusFilter === 'All statuses' || user.status === statusFilter

    return matchesSearch && matchesRole && matchesStatus
  })
}, [users, searchDraft, roleDraft, statusFilter])

  async function updateUserStatus(
    userId: string,
    status: 'Active' | 'Deactivated',
  ): Promise<boolean> {
    setActionError(null)

    try {
      await sendAdminUserAction(
        userId,
        'PATCH',
        status === 'Active' ? 'ACTIVE' : 'DEACTIVATED',
      )

      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === userId ? { ...user, status } : user,
        ),
      )

      setManagingUser((currentUser) =>
        currentUser?.id === userId ? { ...currentUser, status } : currentUser,
      )

      return true
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update user.',
      )
      return false
    }
  }

  function deleteUser(user: User) {
    setActionError(null)
    setDeletingUser(user)
  }

  async function confirmDeleteUser(user: User): Promise<void> {
    setActionError(null)

    try {
      await sendAdminUserAction(user.id, 'DELETE')

      setUsers((currentUsers) =>
        currentUsers.filter((currentUser) => currentUser.id !== user.id),
      )
      setManagingUser(null)
      setDeletingUser(null)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete user.',
      )
    }
  }

  return (
    <div className="px-5 pb-5 pt-1 sm:px-6 sm:pb-6 sm:pt-2 lg:px-8 lg:pb-8 lg:pt-3">
      <header>
        <h1 className="text-2xl font-bold text-[#173453] sm:text-[28px]">
          User Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review accounts, roles and advisor approval requests.
        </p>
      </header>

      <section className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
          <div>
            <label
              htmlFor="user-search"
              className="mb-1 block text-xs font-medium text-slate-800"
            >
              Search users
            </label>
            <input
              id="user-search"
              type="search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Search by name or email"
              className="h-10 w-full rounded-md border border-[#5B84B1] bg-white px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="relative">
            <label htmlFor="role-filter" className="sr-only">
              Filter by role
            </label>
            <select
              id="role-filter"
              value={roleDraft}
              onChange={(event) => {
                const role = event.target.value

                if (
                  role === 'All roles' ||
                  role === 'Tax Payer' ||
                  role === 'Tax Advisor'
                ) {
                  setRoleDraft(role)
                }
              }}
              className="h-10 w-full appearance-none rounded-md border border-[#5B84B1] bg-white px-3 pr-10 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="All roles">All roles</option>
              <option value="Tax Payer">Tax Payer</option>
              <option value="Tax Advisor">Tax Advisor</option>
            </select>

            <svg
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="m5 7.5 5 5 5-5" />
            </svg>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-[#5B84B1] bg-white">
          <table className="w-full min-w-200 text-left text-sm">
            <thead className="bg-blue-50 text-xs text-slate-700">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  User Name
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Email
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Role
                </th>
              
  <th scope="col" className="px-4 pt-5 pb-3 font-semibold">
  <label htmlFor="account-status-filter">Account Status</label>
  <div className="relative mt-1">
    <select
      id="account-status-filter"
      value={statusFilter}
      onChange={(event) => {
        const value = event.target.value
        if (
          value === 'All statuses' ||
          value === 'Active' ||
          value === 'Deactivated' ||
          value === 'Pending Approval' ||
          value === 'Pending Verification'
        ) {
          setStatusFilter(value)
        }
      }}
      className="block w-full min-w-32 appearance-none rounded-md border border-slate-300 bg-white py-1 pl-2 pr-8 text-xs"
    >
      <option value="All statuses">All statuses</option>
      <option value="Active">Active</option>
      <option value="Deactivated">Deactivated</option>
      <option value="Pending Approval">Pending Approval</option>
      <option value="Pending Verification">Pending Verification</option>
    </select>

    <svg
      className="pointer-events-none absolute right-4 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="m5 7.5 5 5 5-5" />
    </svg>
  </div>
</th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">
                  View
                </th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Loading users...
                  </td>
                </tr>
              )}

              {!loading && loadError && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-rose-700"
                  >
                    {loadError}
                  </td>
                </tr>
              )}

              {!loading &&
                !loadError &&
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="border-t border-slate-100 text-slate-600"
                  >
                    <td className="px-4 py-4 font-medium text-slate-900">
                      {user.name}
                    </td>
                    <td className="px-4 py-4">{user.email}</td>
                    <td className="px-4 py-4">{user.role}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={user.status} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setViewingUser(user)}
                        className="rounded-md px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                      >
                        View
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null)
                          setManagingUser(user)
                        }}
                        aria-label={`Manage ${user.name}`}
                        title="Manage user"
                        className="inline-flex rounded p-2 text-slate-800 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                          aria-hidden="true"
                        >
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          <path d="M15 5l4 4" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading && !loadError && filteredUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    {users.length === 0
                      ? 'No users found.'
                      : 'No users match those filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {viewingUser && (
        <ModalShell title="User Details" onClose={() => setViewingUser(null)}>
          <UserSummary user={viewingUser} />

          <div className="space-y-3 px-5 pb-5">
            <DetailRow label="Name" value={viewingUser.name} />
            <DetailRow label="Email" value={viewingUser.email} />
            <DetailRow label="Role" value={viewingUser.role} />
            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
              <span className="text-sm text-slate-500">Account Status</span>
              <StatusBadge status={viewingUser.status} />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              onClick={() => setViewingUser(null)}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Close
            </button>
          </div>
        </ModalShell>
      )}

      {managingUser && !deletingUser && (
        <ModalShell title="Manage User" onClose={() => setManagingUser(null)}>
          <UserSummary user={managingUser} />

          {actionError && (
            <p role="alert" className="px-5 pt-3 text-sm text-red-600">
              {actionError}
            </p>
          )}

          <div className="px-5 pb-5">
            <p className="text-xs font-semibold text-[#173453]">
              Account Status
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <StatusBadge status={managingUser.status} />
              <span className="text-xs text-slate-500">
                {managingUser.status === 'Active'
                  ? 'User can log in to the system.'
                  : managingUser.status === 'Deactivated'
                    ? 'User cannot log in to the system.'
                    : managingUser.status === 'Pending Verification'
                      ? 'User must verify their email before signing in.'
                      : 'This account is awaiting approval.'}
              </span>
            </div>
          </div>

          <div className="grid gap-2 border-t border-slate-100 p-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => deleteUser(managingUser)}
              className="rounded-md bg-rose-100 px-3 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              Delete user
            </button>

            <button
              type="button"
              disabled={managingUser.status === 'Deactivated'}
              onClick={() => {
                void updateUserStatus(managingUser.id, 'Deactivated')
              }}
              className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Deactivate
            </button>

            <button
              type="button"
              disabled={managingUser.status === 'Active'}
              onClick={() => {
                void updateUserStatus(managingUser.id, 'Active')
              }}
              className="rounded-md border border-blue-200 bg-blue-100 px-3 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Activate
            </button>
          </div>
        </ModalShell>
      )}

      {deletingUser && (
        <DeleteUserModal
          user={deletingUser}
          error={actionError}
          onCancel={() => setDeletingUser(null)}
          onConfirm={() => {
            void confirmDeleteUser(deletingUser)
          }}
          onDeactivate={
            deletingUser.status !== 'Deactivated'
              ? () => {
                  void updateUserStatus(
                    deletingUser.id,
                    'Deactivated',
                  ).then((updated) => {
                    if (updated) setDeletingUser(null)
                  })
                }
              : undefined
          }
        />
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: AccountStatus }) {
  const styles: Record<AccountStatus, string> = {
    Active: 'bg-emerald-100 text-emerald-700',
    'Pending Approval': 'bg-amber-100 text-amber-800',
    'Pending Verification': 'bg-amber-100 text-amber-800',
    Deactivated: 'bg-slate-100 text-slate-600',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}

function UserSummary({ user }: { user: User }) {
  return (
    <div className="flex flex-col items-center px-5 py-5 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-8 w-8"
          aria-hidden="true"
        >
          <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.1 0-7.5 2.1-7.5 4.7V21h15v-2.3c0-2.6-3.4-4.7-7.5-4.7Z" />
        </svg>
      </div>
      <h3 className="mt-2 text-xl font-bold text-[#173453]">{user.name}</h3>
      <p className="text-sm text-slate-500">{user.email}</p>
      <span className="mt-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
        {user.role}
      </span>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-slate-100 pt-3">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="break-all text-right text-sm font-medium text-[#173453]">
        {value}
      </span>
    </div>
  )
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-modal-title"
        className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between bg-blue-50 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-100 text-blue-600">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <circle cx="9" cy="8" r="3" />
                <path d="M3.5 20v-1a5.5 5.5 0 0 1 11 0v1M17 8h4M19 6v4" />
              </svg>
            </span>
            <h2
              id="user-modal-title"
              className="text-sm font-bold text-[#173453]"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-slate-500 hover:bg-blue-100 hover:text-[#173453] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        {children}
      </section>
    </div>
  )
}

function DeleteUserModal({
  user,
  error,
  onCancel,
  onConfirm,
  onDeactivate,
}: {
  user: User
  error: string | null
  onCancel: () => void
  onConfirm: () => void
  onDeactivate?: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onCancel}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        className="relative w-full max-w-md overflow-hidden rounded-xl bg-white p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close dialog"
          className="absolute right-3 top-3 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
          </svg>
        </div>

        <h2
          id="delete-user-title"
          className="mt-3 text-center text-lg font-bold text-[#173453]"
        >
          Delete this user?
        </h2>
        <p className="mt-1 text-center text-sm text-slate-500">
          The Auth0 sign-in, profile, and linked database records will be permanently deleted.
        </p>

        {error && (
          <p role="alert" className="mt-3 text-center text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-4 flex items-center gap-3 rounded-lg border border-blue-100 bg-blue-50 px-3 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-white text-blue-400">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.1 0-7.5 2.1-7.5 4.7V21h15v-2.3c0-2.6-3.4-4.7-7.5-4.7Z" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#173453]">
              {user.name}
            </p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {user.role}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="rounded-md border border-blue-200 bg-white px-3 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-red-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
          >
            Yes, delete
          </button>
        </div>

        {onDeactivate && (
          <p className="mt-3 text-center text-xs text-slate-500">
            Not sure? You can{' '}
            <button
              type="button"
              onClick={onDeactivate}
              className="font-semibold text-blue-600 hover:underline"
            >
              deactivate
            </button>{' '}
            the account instead.
          </p>
        )}
      </section>
    </div>
  )
}