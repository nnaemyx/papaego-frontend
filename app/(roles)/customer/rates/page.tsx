"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, ArrowLeftRight, Calculator, Search, ChevronDown, Check } from "lucide-react";
import { customerApi, FxRate } from "@/lib/api/customer";

export default function CustomerRatesPage() {
  const [rates, setRates] = useState<FxRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Calculator state
  const [selectedPair, setSelectedPair] = useState<string>("NGN/USD");
  const [direction, setDirection] = useState<"NGN_TO_FX" | "FX_TO_NGN">("NGN_TO_FX");
  const [amountInput, setAmountInput] = useState<string>("1000000");
  const [pairDropdownOpen, setPairDropdownOpen] = useState(false);
  const [pairSearch, setPairSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchRates();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPairDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredRates = useMemo(() => {
    const q = pairSearch.trim().toLowerCase();
    if (!q) return rates;
    return rates.filter((r) => r.pair.toLowerCase().includes(q));
  }, [rates, pairSearch]);

  const fetchRates = async () => {
    setRefreshing(true);
    setLoading((prev) => (rates.length === 0 ? true : prev));
    try {
      const { rates: r } = await customerApi.getFxRates();
      const list = r || [];
      setRates(list);
      if (list.length > 0 && !list.some((item) => item.pair === selectedPair)) {
        setSelectedPair(list[0].pair);
      }
      setLastUpdated(new Date());
      setError(null);
    } catch {
      setError("Live exchange rates are currently updating. Please tap refresh to reload.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const activeRate = useMemo(
    () => rates.find((r) => r.pair === selectedPair) || rates[0] || null,
    [rates, selectedPair]
  );

  const [baseCode, quoteCode] = (activeRate?.pair || selectedPair || "NGN/USD").split("/");
  const numericAmount = useMemo(() => {
    const cleaned = Number(amountInput.replace(/,/g, ""));
    return Number.isFinite(cleaned) && cleaned > 0 ? cleaned : 0;
  }, [amountInput]);

  const appliedRate = activeRate
    ? direction === "NGN_TO_FX"
      ? activeRate.buy
      : activeRate.sell
    : 0;

  const convertedOutcome = useMemo(() => {
    if (!appliedRate || !numericAmount) return 0;
    return direction === "NGN_TO_FX"
      ? numericAmount / appliedRate
      : numericAmount * appliedRate;
  }, [appliedRate, numericAmount, direction]);


  return (
    <div className="p-4 md:p-6 lg:pl-7 lg:pr-6 space-y-6">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1
            className="text-2xl md:text-3xl lg:text-4xl font-bold mb-1.5"
            style={{ color: "var(--text-primary)" }}
          >
            Exchange Rates
          </h1>
          <p className="text-sm md:text-base" style={{ color: "var(--text-secondary)" }}>
            {lastUpdated
              ? `Live FX rates · Updated at ${lastUpdated.toLocaleTimeString()}`
              : "Current live FX rates from PapaEgo"}
          </p>
        </div>
        <button
          onClick={fetchRates}
          disabled={refreshing}
          className="w-10 h-10 rounded-full border bg-white flex items-center justify-center shadow-sm hover:bg-gray-50 transition-colors flex-shrink-0"
          style={{ borderColor: "var(--border-custom)" }}
        >
          <RefreshCw
            className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`}
            style={{ color: "var(--brand-primary)" }}
          />
        </button>
      </div>

      {/* ── Hero Banner ── */}
      <div
        className="rounded-2xl p-6 text-white"
        style={{ background: "linear-gradient(135deg, #012333 0%, #023a50 100%)" }}
      >
        <div className="flex items-center gap-2 mb-2">
          <span
            className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest"
            style={{ backgroundColor: "rgba(201,162,39,0.2)", color: "#C9A227" }}
          >
            LIVE RATES
          </span>
        </div>
        <h2 className="text-2xl font-bold mb-1">PapaEgo FX Rates</h2>
        <p className="text-sm leading-relaxed" style={{ color: "#9AA0A6" }}>
          Rates are subject to our hybrid rate-fixing system and may vary at
          time of trade. Final rates are locked at trade confirmation.
        </p>
        <div className="flex items-center gap-4 mt-4">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#27AE60" }} />
            <span className="text-xs" style={{ color: "#9AA0A6" }}>
              Buy Rate (you buy FX)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#F59E0B" }} />
            <span className="text-xs" style={{ color: "#9AA0A6" }}>
              Sell Rate (you sell FX)
            </span>
          </div>
        </div>
      </div>

      {/* ── Live FX Calculator ── */}
      {loading ? (
        <div
          className="h-56 rounded-2xl animate-pulse"
          style={{ backgroundColor: "#E1E3E6" }}
        />
      ) : rates.length === 0 ? (
        <div className="bg-white rounded-xl border p-8 text-center" style={{ borderColor: "var(--border-custom)" }}>
          <p className="font-semibold text-base mb-1" style={{ color: "var(--text-primary)" }}>
            {error || "Exchange rates are currently updating"}
          </p>
          <p className="text-sm text-gray-500 mb-4">Please try refreshing in a few moments.</p>
          <button
            onClick={fetchRates}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm"
            style={{ backgroundColor: "#012333" }}
          >
            Retry
          </button>
        </div>
      ) : activeRate && (
        <div
          className="bg-white rounded-2xl border p-5 md:p-6 shadow-sm space-y-5"
          style={{ borderColor: "var(--border-custom)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: "#012333", color: "#C9A227" }}
              >
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-base" style={{ color: "var(--text-primary)" }}>
                  FX Rate Calculator
                </h3>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Calculate your exact conversion outcome using live market rates
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#012333] text-white border border-[#C9A227]/50 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-semibold text-white/80">1 {quoteCode} =</span>
                <span className="text-sm md:text-base font-black text-[#C9A227] tracking-tight">
                  ₦{appliedRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  setDirection((prev) => (prev === "NGN_TO_FX" ? "FX_TO_NGN" : "NGN_TO_FX"))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-gray-50 transition-colors"
                style={{ borderColor: "var(--border-custom)", color: "var(--text-primary)" }}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#C9A227]" />
                {direction === "NGN_TO_FX" ? `${baseCode} → ${quoteCode}` : `${quoteCode} → ${baseCode}`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            {/* Input Amount */}
            <div className="md:col-span-5 rounded-xl border p-4 bg-slate-50/70" style={{ borderColor: "var(--border-custom)" }}>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                {direction === "NGN_TO_FX" ? `You Send (${baseCode})` : `Amount in ${quoteCode}`}
              </label>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-slate-500">
                  {direction === "NGN_TO_FX" ? "₦" : quoteCode}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full bg-transparent text-2xl font-bold outline-none text-slate-900"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {(direction === "NGN_TO_FX"
                  ? ["100000", "500000", "1000000", "5000000"]
                  : ["500", "1000", "5000", "10000"]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(preset)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                      amountInput === preset
                        ? "bg-[#012333] text-white border-[#012333]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {direction === "NGN_TO_FX" ? "₦" : ""}
                    {Number(preset).toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Searchable Currency Selector */}
            <div ref={dropdownRef} className="md:col-span-3 rounded-xl border p-4 bg-slate-50/70 flex flex-col justify-between relative" style={{ borderColor: "var(--border-custom)" }}>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Currency Pair
              </label>
              <button
                type="button"
                onClick={() => {
                  setPairDropdownOpen((o) => !o);
                  setPairSearch("");
                }}
                className="w-full px-3 py-2.5 rounded-lg border bg-white text-sm font-bold text-slate-900 flex items-center justify-between hover:border-[#C9A227] transition-colors"
                style={{ borderColor: "var(--border-custom)" }}
              >
                <span>{activeRate.pair}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${pairDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {pairDropdownOpen && (
                <div
                  className="absolute left-0 right-0 top-[calc(100%-8px)] mt-1 z-30 bg-white rounded-xl border shadow-lg overflow-hidden"
                  style={{ borderColor: "var(--border-custom)" }}
                >
                  <div className="p-2 border-b border-slate-100 flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      autoFocus
                      value={pairSearch}
                      onChange={(e) => setPairSearch(e.target.value)}
                      placeholder="Search currency (e.g. USD, USDT, GBP)..."
                      className="w-full text-xs outline-none text-slate-800 placeholder:text-slate-400"
                    />
                  </div>
                  <div className="max-h-52 overflow-y-auto py-1">
                    {filteredRates.length === 0 ? (
                      <p className="px-3 py-2.5 text-xs text-slate-400 text-center">No matching currency pair</p>
                    ) : (
                      filteredRates.map((r) => {
                        const isSelected = r.pair === activeRate.pair;
                        return (
                          <button
                            key={r.pair}
                            type="button"
                            onClick={() => {
                              setSelectedPair(r.pair);
                              setPairDropdownOpen(false);
                              setPairSearch("");
                            }}
                            className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center justify-between hover:bg-amber-50/70 transition-colors ${
                              isSelected ? "bg-amber-50 text-[#012333]" : "text-slate-700"
                            }`}
                          >
                            <span>{r.pair}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#C9A227]" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-[#FFF8E1] border border-[#C9A227]/30 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">1 {quoteCode}</span>
                <span className="text-sm font-black text-[#012333]">
                  ₦{appliedRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Real Outcome */}
            <div
              className="md:col-span-4 rounded-xl p-4 text-white flex flex-col justify-between"
              style={{ background: "linear-gradient(135deg, #012333 0%, #023a50 100%)" }}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#C9A227" }}>
                {direction === "NGN_TO_FX" ? `You / Supplier Receive (${quoteCode})` : `Equivalent in ${baseCode}`}
              </span>
              <div className="my-1">
                <p className="text-2xl md:text-3xl font-bold tracking-tight break-all">
                  {direction === "NGN_TO_FX"
                    ? `${convertedOutcome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${quoteCode}`
                    : `₦${convertedOutcome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                </p>
              </div>
              <p className="text-[11px]" style={{ color: "#9AA0A6" }}>
                Calculated at live rate ₦{appliedRate.toLocaleString(undefined, { maximumFractionDigits: 2 })} / {quoteCode}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Disclaimer ── */}
      <p
        className="caption text-center pb-4 px-4"
        style={{ color: "var(--text-tertiary)" }}
      >
        * All rates are indicative and subject to change. Final rates are locked
        at time of trade confirmation. Contact us for bulk or corporate rates.
      </p>
    </div>
  );
}
