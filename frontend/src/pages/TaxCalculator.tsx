
import { useState } from "react";
import {
  Home,
  Coins,
  ReceiptText,
  Calculator,
  FileText,
  CircleHelp,
  Bell,
  CalendarDays,
  CheckCircle2,
  Wallet,
  TrendingUp,
  ShieldCheck,
  Save,
  ChevronDown,
} from "lucide-react";

type RecordedData = {
  employeeIncome: number;
  businessIncome: number;
  investmentIncome: number;
  otherIncome: number;
  qualifyingDonations: number;
  lifeInsurance: number;
  medicalExpenses: number;
  otherDeductions: number;
  apit: number;
  deductions: number;
};

// DEMO DATA ONLY
// Replace with saved records from backend API.
const demoRecords: RecordedData = {
  employeeIncome: 2400000,
  businessIncome: 500000,
  investmentIncome: 150000,
  otherIncome: 100000,
  qualifyingDonations: 50000,
  lifeInsurance: 50000,
  medicalExpenses: 50000,
  otherDeductions: 50000,
  deductions: 200000,
  apit: 120000,
};

// DEMO TAX BANDS ONLY
// Replace with Admin-managed tax rules from API.
const demoTaxBands = [
  { limit: 1500000, rate: 0.06 },
  { limit: 1500000, rate: 0.18 },
  { limit: 1500000, rate: 0.24 },
  { limit: 1500000, rate: 0.30 },
  { limit: Infinity, rate: 0.36 },
];

function formatLKR(value: number) {
  return `LKR ${value.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function calculateTax(amount: number) {
  let remaining = amount;
  let tax = 0;

  const breakdown: {
    taxableAmount: number;
    rate: number;
    tax: number;
  }[] = [];

  for (const band of demoTaxBands) {
    if (remaining <= 0) break;

    const taxableAmount = Math.min(remaining, band.limit);
    const bandTax = taxableAmount * band.rate;

    breakdown.push({
      taxableAmount,
      rate: band.rate,
      tax: bandTax,
    });

    tax += bandTax;
    remaining -= taxableAmount;
  }

  return { tax, breakdown };
}

function TaxCalculator() {
  const [assessmentYear, setAssessmentYear] = useState("2025/2026");
  const [isCalculated, setIsCalculated] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Temporary demo records until API integration.
  const records = demoRecords;

  const totalIncome =
    records.employeeIncome +
    records.businessIncome +
    records.investmentIncome +
    records.otherIncome;

  const taxableIncome = Math.max(
    0,
    totalIncome - records.deductions
  );

  const result = calculateTax(taxableIncome);

  const remainingTax = Math.max(
    0,
    result.tax - records.apit
  );

  const excessAPIT = Math.max(
    0,
    records.apit - result.tax
  );

  const incomeRows = [
    {
      label: "Employment Income",
      amount: records.employeeIncome,
    },
    {
      label: "Business Income",
      amount: records.businessIncome,
    },
    {
      label: "Investment Income",
      amount: records.investmentIncome,
    },
    {
      label: "Other Income",
      amount: records.otherIncome,
    },
  ];

  const handleCalculate = () => {
    setIsLoading(true);
    setIsSaved(false);

    // Temporary demo calculation action.
    window.setTimeout(() => {
      setIsCalculated(true);
      setIsLoading(false);
    }, 400);
  };

  const handleSave = () => {
    // Connect to calculation history API later.
    setIsSaved(true);
  };

  const navigation = [
    { label: "Dashboard", icon: Home, href: "/dashboard" },
    { label: "Income Management", icon: Coins, href: "/income" },
    {
      label: "Expenses & Deductions",
      icon: ReceiptText,
      href: "/expenses",
    },
    {
      label: "Tax Calculator",
      icon: Calculator,
      href: "/tax-calculator",
    },
    { label: "Tax Returns", icon: FileText, href: "/tax-returns" },
  ];

  return (
    <div className="min-h-screen bg-[#F3F8FE] text-slate-900 lg:flex lg:h-screen lg:overflow-hidden">

      {/* SIDEBAR */}
      <aside className="hidden w-[225px] shrink-0 flex-col border-r border-blue-100 bg-[#E8F3FF] px-4 py-5 text-[#23466B] lg:flex">

        
{/* SIDEBAR BRAND */}
<div className="mb-7 px-2">
  <h1 className="text-2xl font-bold tracking-tight text-[#17365D]">
    Tax<span className="text-[#0D9488]">Mate</span>
  </h1>

  <p className="mt-1 text-[10px] font-semibold tracking-[0.18em] text-[#47627F]">
    TAX MANAGEMENT
  </p>
</div>


        {/* NAVIGATION */}
        <nav className="flex-1 space-y-1.5">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = item.label === "Tax Calculator";

            return (
              <a
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-[#2563EB] font-semibold text-white shadow-sm"
                    : "text-[#47627F] hover:bg-white/80 hover:text-[#1D4ED8]"
                }`}
              >
                <Icon size={19} />
                {item.label}
              </a>
            );
          })}

          <div className="my-4 border-t border-blue-200" />

          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#47627F]">
            <CircleHelp size={19} />
            Help & Support
          </div>
        </nav>

        {/* SIDEBAR FOOTER */}
        <div className="mt-4 rounded-xl border border-blue-100 bg-white/80 p-3 text-center">
          <p className="text-xs font-semibold text-[#17365D]">
            TaxMate
          </p>

          <p className="mt-1 text-[10px] leading-4 text-slate-500">
            Smart Tax Management and Advisory Platform for Sri Lanka
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden p-3 lg:h-screen lg:p-4">

        {/* HEADER */}
        <header className="mb-3 flex shrink-0 items-center justify-between gap-3">

          <div>
            <p className="text-[11px] text-slate-400">
              Home <span className="mx-1">›</span> Tax Calculator
            </p>

            <div className="mt-1.5 flex items-center gap-2.5">
              <div className="hidden rounded-xl bg-blue-100 p-2 text-blue-700 sm:block">
                <Calculator size={22} />
              </div>

              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#17365D] sm:text-xl">
                  Personalized Tax Calculator
                </h1>

                <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
                  Get your estimated tax liability based on your saved
                  income, deductions and applicable tax rules.
                </p>
              </div>
            </div>
          </div>

          {/* ACCOUNT */}
          <div className="hidden shrink-0 items-center gap-3 sm:flex">
            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-full p-2 text-slate-600 hover:bg-blue-50"
            >
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600" />
            </button>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                DN
              </div>

              <span className="text-xs font-semibold text-slate-700">
                My Account
              </span>
            </div>
          </div>
        </header>

        {/* ASSESSMENT YEAR */}
        <div className="mb-3 flex shrink-0 items-center gap-2.5">

          <CalendarDays size={18} className="text-blue-700" />

          <label
            htmlFor="assessment-year"
            className="text-sm font-semibold text-[#17365D]"
          >
            Assessment Year
          </label>

          <div className="relative">
            <select
              id="assessment-year"
              value={assessmentYear}
              onChange={(e) => {
                setAssessmentYear(e.target.value);
                setIsCalculated(false);
                setIsSaved(false);
              }}
              className="appearance-none rounded-lg border border-blue-200 bg-white py-1.5 pl-3 pr-8 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="2025/2026">2025 / 2026</option>
              <option value="2024/2025">2024 / 2025</option>
              <option value="2023/2024">2023 / 2024</option>
            </select>

            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-2.5 top-2.5 text-blue-600"
            />
          </div>
        </div>

        {/* TWO COLUMN LAYOUT */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2">

          {/* LEFT COLUMN */}
          <div className="flex min-h-0 min-w-0 flex-col gap-2">

            {/* INCOME SUMMARY */}
            <section className="shrink-0 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">

              <div className="mb-2 flex items-center justify-between gap-2">

                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                    <Wallet size={19} />
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#17365D]">
                      Income Summary
                    </h2>

                    <p className="text-[10px] text-slate-500">
                      Retrieved from your Income Management records.
                    </p>
                  </div>
                </div>

                <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2 py-1.5 text-[9px] font-semibold text-green-700">
                  <CheckCircle2 size={11} />
                  Retrieved
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {incomeRows.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 px-2 py-1"
                  >
                    <span className="text-xs text-slate-700">
                      {item.label}
                    </span>

                    <span className="whitespace-nowrap text-xs font-semibold text-slate-800">
                      {formatLKR(item.amount)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2">
                <span className="text-sm font-bold text-blue-800">
                  Total Income
                </span>

                <span className="whitespace-nowrap text-sm font-bold text-blue-800">
                  {formatLKR(totalIncome)}
                </span>
              </div>
            </section>

            {/* DEDUCTIONS SUMMARY */}
            <section className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">

              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                    <ReceiptText size={19} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-[#17365D]">
                      Eligible Deductions & Reliefs
                    </h2>

                    <p className="text-[10px] text-slate-500">
                      Retrieved from your Deductions records.
                    </p>
                  </div>
                </div>

                <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2 py-1.5 text-[9px] font-semibold text-green-700">
                  <CheckCircle2 size={11} />
                  Retrieved
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {[
                  {
                    label: "Qualifying Donations",
                    amount: records.qualifyingDonations,
                  },
                  {
                    label: "Life Insurance Premium",
                    amount: records.lifeInsurance,
                  },
                  {
                    label: "Medical Expenses",
                    amount: records.medicalExpenses,
                  },
                  {
                    label: "Other Deductions",
                    amount: records.otherDeductions,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 px-2 py-1.5"
                  >
                    <span className="text-xs text-slate-700">
                      {item.label}
                    </span>

                    <span className="whitespace-nowrap text-xs font-semibold text-slate-800">
                      {formatLKR(item.amount)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2">
                <span className="text-sm font-bold text-blue-800">
                  Total Eligible Deductions
                </span>

                <span className="whitespace-nowrap text-sm font-bold text-blue-800">
                  {formatLKR(records.deductions)}
                </span>
              </div>
            </section>

            {/* APIT */}
            <section className="flex min-h-[68px] shrink-0 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">

              <div className="flex min-w-0 items-center gap-3">
                <div className="shrink-0 rounded-lg bg-blue-50 p-2.5 text-blue-700">
                  <ShieldCheck size={20} />
                </div>

                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#17365D]">
                    APIT / Tax Withheld
                  </h2>

                  <p className="mt-1 text-[10px] text-slate-500">
                    Total tax already deducted at source.
                  </p>
                </div>
              </div>

              <span className="shrink-0 whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800">
                {formatLKR(records.apit)}
              </span>
            </section>
          </div>

          {/* RIGHT COLUMN */}
          <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">

            {/* RESULTS HEADER */}
            <div className="mb-2 flex shrink-0 items-center gap-2.5">

              <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                <TrendingUp size={20} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#17365D]">
                  Estimated Tax Summary
                </h2>

                <p className="text-[10px] text-slate-500">
                  Your estimated tax calculation for {assessmentYear}.
                </p>
              </div>
            </div>

            {!isCalculated ? (
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-blue-200 bg-[#F8FBFF] px-4 py-5 text-center">

                <Calculator size={30} className="mb-2 text-blue-600" />

                <h3 className="text-sm font-bold text-slate-800">
                  Ready to Calculate Your Tax
                </h3>

                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                  Click Calculate Estimated Tax to view your tax
                  liability and calculation breakdown.
                </p>
              </div>
            ) : (
              <>
                {/* SUMMARY ROWS */}
                <div className="shrink-0 divide-y divide-slate-100">

                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <span className="text-xs text-slate-700">
                      Total Income
                    </span>

                    <span className="whitespace-nowrap text-xs font-semibold">
                      {formatLKR(totalIncome)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <span className="text-xs text-slate-700">
                      Total Eligible Deductions
                    </span>

                    <span className="whitespace-nowrap text-xs font-semibold">
                      {formatLKR(records.deductions)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2">
                    <span className="text-sm font-bold text-blue-800">
                      Taxable Income
                    </span>

                    <span className="whitespace-nowrap text-sm font-bold text-blue-800">
                      {formatLKR(taxableIncome)}
                    </span>
                  </div>
                </div>

                {/* TAX BREAKDOWN */}
                <div className="mt-2 min-h-0 flex-1">

                  <h3 className="mb-1.5 text-xs font-bold text-[#17365D]">
                    Tax Calculation Breakdown
                  </h3>

                  <div className="overflow-x-auto rounded-lg border border-slate-100">
                    <table className="w-full text-left text-[10px] sm:text-xs">

                      <thead>
                        <tr className="bg-blue-50 text-slate-700">
                          <th className="px-2 py-1.5 font-semibold">
                            Income Band (LKR)
                          </th>

                          <th className="px-2 py-1.5 text-center font-semibold">
                            Tax Rate
                          </th>

                          <th className="px-2 py-1.5 text-right font-semibold">
                            Tax Amount
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {result.breakdown.map((band, index) => (
                          <tr
                            key={index}
                            className="border-t border-slate-100"
                          >
                            <td className="whitespace-nowrap px-2 py-1.5 text-slate-700">
                              {formatLKR(band.taxableAmount)}
                            </td>

                            <td className="px-2 py-1.5 text-center font-semibold text-blue-700">
                              {(band.rate * 100).toFixed(0)}%
                            </td>

                            <td className="whitespace-nowrap px-2 py-1.5 text-right font-semibold text-slate-800">
                              {formatLKR(band.tax)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ESTIMATED TAX */}
                <div className="mt-2 flex shrink-0 items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2">
                  <span className="text-xs font-bold text-blue-800">
                    Estimated Tax Liability
                  </span>

                  <span className="whitespace-nowrap text-sm font-bold text-blue-800">
                    {formatLKR(result.tax)}
                  </span>
                </div>

                {/* APIT */}
                <div className="mt-1.5 flex shrink-0 items-center justify-between gap-2 px-2 py-1.5">
                  <span className="text-xs text-slate-600">
                    Less: APIT / Tax Withheld
                  </span>

                  <span className="whitespace-nowrap text-xs font-semibold text-slate-800">
                    {formatLKR(records.apit)}
                  </span>
                </div>

                {/* REMAINING TAX */}
                <div className="mt-1 flex shrink-0 items-center justify-between gap-2 rounded-lg bg-green-50 px-3 py-2.5">
                  <span className="text-xs font-bold text-green-800">
                    Remaining Tax Payable
                  </span>

                  <span className="whitespace-nowrap text-sm font-bold text-green-800">
                    {formatLKR(remainingTax)}
                  </span>
                </div>

                {excessAPIT > 0 && (
                  <p className="mt-1 shrink-0 rounded-lg bg-blue-50 px-3 py-1.5 text-[10px] text-blue-700">
                    APIT exceeds the estimated tax by {formatLKR(excessAPIT)}.
                    This is a demo credit amount.
                  </p>
                )}
              </>
            )}

            {/* ACTION BUTTONS */}
            <div className="mt-2 grid shrink-0 grid-cols-2 gap-2">

              <button
                type="button"
                onClick={handleCalculate}
                disabled={isLoading}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-700 to-sky-600 px-2 py-2.5 text-xs font-bold text-white shadow-md transition hover:from-blue-800 hover:to-sky-700 disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Calculating
                  </>
                ) : (
                  <>
                    <Calculator size={15} />
                    Calculate Tax
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={!isCalculated || isSaved}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-blue-600 px-2 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
              >
                {isSaved ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <Save size={15} />
                )}

                {isSaved ? "Saved (Demo)" : "Save Calculation"}
              </button>
            </div>
          </section>
        </div>

        {/* FOOTER */}
        <footer className="mt-1 shrink-0 py-1 text-center">
          <p className="text-[9px] leading-4 text-slate-400">
            Demo interface with illustrative sample data and tax bands only.
            Not an official IRD assessment.
          </p>
        </footer>

      </main>
    </div>
  );
}

export default TaxCalculator;
