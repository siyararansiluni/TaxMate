
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  activateTaxRuleVersion,
  createTaxBracket,
  createTaxRule,
  createTaxRuleVersion,
  deleteTaxBracket,
  getTaxRules,
  getTaxRuleVersions,
  updateTaxBracket,
  updateTaxRule,
  type TaxRule,
  type TaxBracket,
  type TaxRuleVersion,
  type TaxPeriod,
} from "../services/taxRule.service";
type ModalType = "rule" | "bracket" | null;

const money = (value: number | string | null | undefined) =>
  `LKR ${Number(value ?? 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const buttonPrimary =
  "rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-amber-100 text-amber-700",
    PUBLISHED: "bg-emerald-100 text-emerald-700",
    ARCHIVED: "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            ×
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function TaxRulesManagement() {
  const [rules, setRules] = useState<TaxRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Draft Version States
const [showVersionModal, setShowVersionModal] = useState(false);
const [taxPeriods, setTaxPeriods] = useState<TaxPeriod[]>([]);
const [taxRuleVersions, setTaxRuleVersions] = useState<TaxRuleVersion[]>([]);
const [selectedTaxPeriodId, setSelectedTaxPeriodId] = useState("");
const [creatingVersion, setCreatingVersion] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [selectedPeriod, setSelectedPeriod] = useState("ALL");

  const [modal, setModal] = useState<ModalType>(null);
  const [editingRule, setEditingRule] = useState<TaxRule | null>(null);
  const [editingBracket, setEditingBracket] = useState<TaxBracket | null>(null);
  const [selectedRule, setSelectedRule] = useState<TaxRule | null>(null);

  const [ruleName, setRuleName] = useState("");
  const [ruleType, setRuleType] = useState("BRACKET");
  const [ruleDescription, setRuleDescription] = useState("");
  const [versionId, setVersionId] = useState("");

  const [lowerLimit, setLowerLimit] = useState("");
  const [upperLimit, setUpperLimit] = useState("");
  const [taxRate, setTaxRate] = useState("");

  const loadRules = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getTaxRules();
      setRules(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load tax rules."
      );
    } finally {
      setLoading(false);
    }
  }, []);
const loadTaxPeriods = useCallback(async () => {
  try {
    const versions = await getTaxRuleVersions();

    setTaxRuleVersions(versions);

    const uniquePeriods = Array.from(
      new Map(
        versions.map((version) => [
          version.tax_periods.tax_period_id,
          version.tax_periods,
        ])
      ).values()
    );

    setTaxPeriods(uniquePeriods);
  } catch (err) {
    console.error("Failed to load tax periods:", err);

    setError(
      err instanceof Error
        ? err.message
        : "Unable to load tax periods."
    );
  }
}, []);

useEffect(() => {
  void loadTaxPeriods();
}, [loadTaxPeriods]);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  const periods = useMemo(() => {
    const map = new Map<string, string>();

    rules.forEach((rule) => {
      const period = rule.tax_rule_versions?.tax_periods;
      if (period?.period_name) {
        map.set(period.period_name, period.period_name);
      }
    });

    return Array.from(map.values()).sort().reverse();
  }, [rules]);

  const ruleTypes = useMemo(
    () => Array.from(new Set(rules.map((rule) => rule.rule_type))),
    [rules]
  );

const draftVersions = useMemo(() => {
  return taxRuleVersions
    .filter((version) => version.status === "DRAFT")
    .map((version) => ({
      id: version.version_id,
      label: `${version.tax_periods?.period_name ?? "Tax period"} – Draft Version ${version.version_number}`,
    }));
}, [taxRuleVersions]);


  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const status = rule.tax_rule_versions?.status ?? "";
      const period =
        rule.tax_rule_versions?.tax_periods?.period_name ?? "";

      const matchesSearch =
        rule.rule_name.toLowerCase().includes(search.toLowerCase()) ||
        rule.rule_type.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || status === statusFilter;

      const matchesType =
        typeFilter === "ALL" || rule.rule_type === typeFilter;

      const matchesPeriod =
        selectedPeriod === "ALL" || period === selectedPeriod;

      return (
        matchesSearch && matchesStatus && matchesType && matchesPeriod
      );
    });
  }, [rules, search, statusFilter, typeFilter, selectedPeriod]);

  const stats = useMemo(
    () => ({
      total: rules.length,
      published: rules.filter(
        (rule) => rule.tax_rule_versions?.status === "PUBLISHED"
      ).length,
      drafts: rules.filter(
        (rule) => rule.tax_rule_versions?.status === "DRAFT"
      ).length,
      archived: rules.filter(
        (rule) => rule.tax_rule_versions?.status === "ARCHIVED"
      ).length,
    }),
    [rules]
  );

  const showMessage = (message: string) => {
    setSuccess(message);
    setError("");
    window.setTimeout(() => setSuccess(""), 3500);
  };

  const openCreateRule = () => {
    setEditingRule(null);
    setRuleName("");
    setRuleType("BRACKET");
    setRuleDescription("");
    setVersionId(draftVersions[0]?.id ?? "");
    setModal("rule");
  };

  const openEditRule = (rule: TaxRule) => {
    setEditingRule(rule);
    setRuleName(rule.rule_name);
    setRuleType(rule.rule_type);
    setRuleDescription(rule.description ?? "");
    setModal("rule");
  };

  const openCreateBracket = (rule: TaxRule) => {
    setSelectedRule(rule);
    setEditingBracket(null);
    setLowerLimit("");
    setUpperLimit("");
    setTaxRate("");
    setModal("bracket");
  };

  const openEditBracket = (rule: TaxRule, bracket: TaxBracket) => {
    setSelectedRule(rule);
    setEditingBracket(bracket);
    setLowerLimit(String(bracket.lower_limit));
    setUpperLimit(
      bracket.upper_limit == null ? "" : String(bracket.upper_limit)
    );
    setTaxRate(String(bracket.tax_rate));
    setModal("bracket");
  };

  const handleRuleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      setSaving(true);

      if (editingRule) {
        if (editingRule.tax_rule_versions?.status !== "DRAFT") {
          throw new Error("Only draft tax rules can be edited.");
        }

        await updateTaxRule(editingRule.rule_id, {
          rule_name: ruleName.trim(),
          rule_type: ruleType,
          description: ruleDescription.trim(),
        });

        showMessage("Tax rule updated successfully.");
      } else {
        if (!versionId) {
          throw new Error(
            "No existing draft version is available. Create a draft version first."
          );
        }

        await createTaxRule({
          version_id: versionId,
          rule_name: ruleName.trim(),
          rule_type: ruleType,
          description: ruleDescription.trim(),
        });

        showMessage("Tax rule created successfully.");
      }

      setModal(null);
      await loadRules();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save tax rule."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBracketSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!selectedRule) return;

    const lower = Number(lowerLimit);
    const upper = upperLimit.trim() === "" ? null : Number(upperLimit);
    const rate = Number(taxRate);

    if (
      lowerLimit.trim() === "" ||
      taxRate.trim() === "" ||
      !Number.isFinite(lower) ||
      lower < 0 ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 100
    ) {
      setError("Please enter valid bracket values.");
      return;
    }

    if (upper !== null && (!Number.isFinite(upper) || upper <= lower)) {
      setError("Upper limit must be greater than lower limit.");
      return;
    }

    try {
      setSaving(true);

      if (editingBracket) {
        await updateTaxBracket(editingBracket.bracket_id, {
          lower_limit: lower,
          upper_limit: upper,
          tax_rate: rate,
        });
        showMessage("Tax bracket updated successfully.");
      } else {
        await createTaxBracket({
          rule_id: selectedRule.rule_id,
          lower_limit: lower,
          upper_limit: upper,
          tax_rate: rate,
        });
        showMessage("Tax bracket created successfully.");
      }

      setModal(null);
      await loadRules();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save tax bracket."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBracket = async (bracket: TaxBracket) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this tax bracket?"
    );

    if (!confirmed) return;

    try {
      await deleteTaxBracket(bracket.bracket_id);
      showMessage("Tax bracket deleted successfully.");
      await loadRules();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete tax bracket."
      );
    }
  };

  const handleActivate = async (rule: TaxRule) => {
    const confirmed = window.confirm(
      `Activate the draft version for "${rule.rule_name}"?`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      await activateTaxRuleVersion(rule.version_id);
      showMessage("Tax rule version activated successfully.");
      await loadRules();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to activate version."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateVersion = async () => {
  if (!selectedTaxPeriodId) {
    setError("Please select an assessment period.");
    return;
  }

  try {
    setCreatingVersion(true);
    setError("");
    setSuccess("");

    await createTaxRuleVersion({
      tax_period_id: selectedTaxPeriodId,
    });

    setSuccess("Draft tax rule version created successfully.");

    setShowVersionModal(false);
    setSelectedTaxPeriodId("");

    await loadRules();
    await loadTaxPeriods();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to create draft version."
    );
  } finally {
    setCreatingVersion(false);
  }
};

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">
              Administration / Tax Configuration
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Tax Rules Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage tax rules, assessment periods, versions and tax brackets.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
  <button
    type="button"
    onClick={() => setShowVersionModal(true)}
    className={buttonSecondary}
  >
    + Create Draft Version
  </button>

  <button
    type="button"
    onClick={openCreateRule}
    className={buttonPrimary}
  >
    + Add Tax Rule
    </button>
</div>
</div>

{error && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={() => setError("")} type="button">
              ×
            </button>
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Tax Rules",
              value: stats.total,
              icon: "📋",
              color: "bg-indigo-50 text-indigo-700",
            },
            {
              label: "Published Rules",
              value: stats.published,
              icon: "✓",
              color: "bg-emerald-50 text-emerald-700",
            },
            {
              label: "Draft Rules",
              value: stats.drafts,
              icon: "✎",
              color: "bg-amber-50 text-amber-700",
            },
            {
              label: "Archived Rules",
              value: stats.archived,
              icon: "◷",
              color: "bg-slate-100 text-slate-700",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {item.label}
                </p>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${item.color}`}
                >
                  {item.icon}
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="font-semibold text-slate-900">
              Tax Rules Configuration
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and filter tax rules by period, category and status.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tax rules..."
              className={inputClass}
            />

            <select
              value={selectedPeriod}
              onChange={(event) => setSelectedPeriod(event.target.value)}
              className={inputClass}
            >
              <option value="ALL">All Assessment Years</option>
              {periods.map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className={inputClass}
            >
              <option value="ALL">All Rule Categories</option>
              {ruleTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={inputClass}
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-slate-900">
                Configured Tax Rules
              </h2>
              <p className="text-xs text-slate-500">
                {filteredRules.length} rule(s) found
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadRules()}
              className={buttonSecondary}
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading tax rules...
            </div>
          ) : filteredRules.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-4xl">📋</div>
              <h3 className="mt-3 font-semibold text-slate-800">
                No tax rules found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing your filters or add a tax rule.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] table-fixed text-left text-sm">
               <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
  <tr>
  <th className="w-[28%] px-5 py-4">Tax Rule</th>
  <th className="w-[12%] px-4 py-4">Category</th>
  <th className="w-[15%] px-4 py-4">Assessment Year</th>
  <th className="w-[8%] px-4 py-4">Brackets</th>
  <th className="w-[11%] px-4 py-4">Status</th>
  <th className="w-[26%] px-4 py-4 text-right">Actions</th>
</tr>
</thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRules.map((rule) => {
                    const status =
                      rule.tax_rule_versions?.status ?? "UNKNOWN";
                    const isDraft = status === "DRAFT";

                    return (
                      <tr
                        key={rule.rule_id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 min-w-0">
                          <p className="font-semibold text-slate-900">
                            {rule.rule_name}
                          </p>
                          <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                            {rule.description || "No description"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {rule.rule_type.replaceAll("_", " ")}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {rule.tax_rule_versions?.tax_periods?.period_name ??
                            "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                         {rule.tax_brackets?.length ?? 0}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={status} />
                        </td>
                       
<td className="px-4 py-4">
  <div className="flex items-center justify-end gap-2 whitespace-nowrap">
    <button
      type="button"
      onClick={() => openCreateBracket(rule)}
      disabled={!isDraft}
      title="Manage tax brackets"
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
    >
     
      Brackets
    </button>

    <button
      type="button"
      onClick={() => openEditRule(rule)}
      disabled={!isDraft}
      title="Edit tax rule"
      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <svg
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="2"
  className="h-4 w-4"
>
  <path d="M12 20h9" />
  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
</svg>
    </button>

    {isDraft && (
      <button
        type="button"
        onClick={() => void handleActivate(rule)}
        disabled={saving}
        title="Activate draft version"
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
      >
       
        Activate
      </button>
    )}
  </div>
</td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {filteredRules.map((rule) => (
          <section
            key={`brackets-${rule.rule_id}`}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-semibold text-slate-900">
                  {rule.rule_name} – Tax Brackets
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {rule.tax_rule_versions?.tax_periods?.period_name ?? ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateBracket(rule)}
                disabled={rule.tax_rule_versions?.status !== "DRAFT"}
                className={buttonSecondary}
              >
                + Add Bracket
              </button>
            </div>

            {(rule.tax_brackets ?? []).length === 0 ? (
              <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                No tax brackets have been configured for this rule.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[550px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Lower Limit</th>
                      <th className="px-4 py-3">Upper Limit</th>
                      <th className="px-4 py-3">Tax Rate</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...rule.tax_brackets]
                      .sort(
                        (a, b) =>
                          Number(a.lower_limit) - Number(b.lower_limit)
                      )
                      .map((bracket) => (
                        <tr key={bracket.bracket_id}>
                          <td className="px-4 py-3 text-slate-700">
                            {money(bracket.lower_limit)}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {bracket.upper_limit == null
                              ? "No limit"
                              : money(bracket.upper_limit)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {Number(bracket.tax_rate)}%
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                disabled={rule.tax_rule_versions?.status !== "DRAFT"}
                                onClick={() =>
                                  openEditBracket(rule, bracket)
                                }
                                className="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-40"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={rule.tax_rule_versions?.status !== "DRAFT"}
                                onClick={() =>
                                  void handleDeleteBracket(bracket)
                                }
                                className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-40"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>

      {modal === "rule" && (
        <Modal
          title={editingRule ? "Edit Tax Rule" : "Add New Tax Rule"}
          onClose={() => setModal(null)}
        >
          <form onSubmit={handleRuleSubmit} className="space-y-4">
            {!editingRule && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Draft Version *
                </label>
                <select
                  required
                  value={versionId}
                  onChange={(event) => setVersionId(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select a draft version</option>
                  {draftVersions.map((version) => (
                    <option key={version.id} value={version.id}>
                      {version.label}
                    </option>
                  ))}
                </select>
                {draftVersions.length === 0 && (
                  <p className="mt-1 text-xs text-amber-700">
                    No existing draft version was returned by the API.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Rule Name *
              </label>
              <input
                required
                value={ruleName}
                onChange={(event) => setRuleName(event.target.value)}
                placeholder="e.g. Personal Income Tax"
                className={inputClass}
              />
            </div>

            <div>
  <label className="mb-1.5 block text-sm font-medium text-slate-700">
    Rule Category *
  </label>

  <select
    value={ruleType}
    onChange={(event) => setRuleType(event.target.value)}
    className={inputClass}
  >
    <option value="BRACKET">Progressive Tax / Tax Brackets</option>
    <option value="RELIEF">Tax Relief</option>
    <option value="EXEMPTION">Tax Exemption</option>
    <option value="DEDUCTION">Tax Deduction</option>
    <option value="OTHER">Other</option>
  </select>
</div>
             <div>
  <label className="mb-1.5 block text-sm font-medium text-slate-700">
    Description
  </label>

  <textarea
    rows={3}
    value={ruleDescription}
    onChange={(event) => setRuleDescription(event.target.value)}
    placeholder="Enter a short description..."
    className={inputClass}
  />
</div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                className={buttonSecondary}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || (!editingRule && !versionId)}
                className={buttonPrimary}
              >
                {saving ? "Saving..." : editingRule ? "Save Changes" : "Create Rule"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "bracket" && selectedRule && (
        <Modal
          title={editingBracket ? "Edit Tax Bracket" : "Add Tax Bracket"}
          onClose={() => setModal(null)}
        >
          <form onSubmit={handleBracketSubmit} className="space-y-4">
            <div className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">
              Rule: <strong>{selectedRule.rule_name}</strong>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Lower Limit (LKR) *
              </label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={lowerLimit}
                onChange={(event) => setLowerLimit(event.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Upper Limit (LKR)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={upperLimit}
                onChange={(event) => setUpperLimit(event.target.value)}
                placeholder="Leave blank for no upper limit"
                className={inputClass}
              />
              <p className="mt-1 text-xs text-slate-500">
                Leave empty for the final tax bracket with no upper limit.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Tax Rate (%) *
              </label>
              <input
                required
                type="number"
                min="0"
                max="100"
                step="0.0001"
                value={taxRate}
                onChange={(event) => setTaxRate(event.target.value)}
                placeholder="e.g. 6"
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                className={buttonSecondary}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className={buttonPrimary}>
                {saving
                  ? "Saving..."
                  : editingBracket
                    ? "Save Changes"
                    : "Add Bracket"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {showVersionModal && (
  <Modal
    title="Create Draft Tax Rule Version"
    onClose={() => setShowVersionModal(false)}
  >
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleCreateVersion();
      }}
      className="space-y-4"
    >
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Assessment Period *
        </label>

        <select
          required
          value={selectedTaxPeriodId}
          onChange={(event) =>
            setSelectedTaxPeriodId(event.target.value)
          }
          className={inputClass}
        >
          <option value="">Select Assessment Period</option>

          {taxPeriods.map((period) => (
            <option
              key={period.tax_period_id}
              value={period.tax_period_id}
            >
              {period.period_name}
            </option>
          ))}
        </select>

        {taxPeriods.length === 0 && (
          <p className="mt-2 text-xs text-amber-600">
            No assessment periods available.
          </p>
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setShowVersionModal(false)}
          className={buttonSecondary}
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={creatingVersion || !selectedTaxPeriodId}
          className={buttonPrimary}
        >
          {creatingVersion ? "Creating..." : "Create Draft Version"}
        </button>
      </div>
    </form>
  </Modal>
)}
    </div>
  );
}
