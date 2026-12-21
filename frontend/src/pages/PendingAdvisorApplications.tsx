type ApplicationStatus = 'Pending' | 'Approved' | 'Reviewed'

const applications: {
  id: number
  name: string
  status: ApplicationStatus
}[] = [
  { id: 1, name: 'Nimal Perera', status: 'Pending' },
  { id: 2, name: 'Kamal Silva', status: 'Approved' },
  { id: 3, name: 'Amali Fernando', status: 'Reviewed' },
  { id: 4, name: 'Sanjaya Jayasinghe', status: 'Pending' },
]

const statusStyles: Record<ApplicationStatus, string> = {
  Pending: 'bg-amber-100 text-amber-800',
  Approved: 'bg-emerald-100 text-emerald-800',
  Reviewed: 'bg-blue-100 text-blue-800',
}

export default function PendingAdvisorApplications() {
  return (
    <section className="space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold text-[#173453]">
          Advisor Applications
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View advisor application statuses.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-blue-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[#173453]">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Name</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => (
              <tr key={application.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-800">
                  {application.name}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[application.status]}`}
                  >
                    {application.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}