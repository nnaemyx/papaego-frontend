"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, TrendingUp, ArrowLeftRight, Calculator } from "lucide-react";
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

  useEffect(() => {
    fetchRates();
  }, []);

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
      {!loading && rates.length > 0 && activeRate && (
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

            {/* Currency Selector */}
            <div className="md:col-span-3 rounded-xl border p-4 bg-slate-50/70 flex flex-col justify-between" style={{ borderColor: "var(--border-custom)" }}>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Currency Pair
              </label>
              <select
                value={activeRate.pair}
                onChange={(e) => setSelectedPair(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border bg-white text-sm font-bold text-slate-900 outline-none focus:border-[#C9A227]"
                style={{ borderColor: "var(--border-custom)" }}
              >
                {rates.map((r) => (
                  <option key={r.pair} value={r.pair}>
                    {r.pair}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-2">
                1 {quoteCode} = <span className="font-bold text-slate-800">₦{appliedRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </p>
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

      {/* ── Rate Cards ── */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-xl animate-pulse"
              style={{ backgroundColor: "#E1E3E6" }}
            />
          ))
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
        ) : (
          rates.map((rate) => {
            const [from] = rate.pair.split("/");
            const spread = rate.sell - rate.buy;

            return (
              <div
                key={rate.pair}
                onClick={() => setSelectedPair(rate.pair)}
                className={`bg-white rounded-xl border p-4 hover:shadow-sm transition-all cursor-pointer ${
                  activeRate?.pair === rate.pair ? "ring-2 ring-[#C9A227]/60" : ""
                }`}
                style={{ borderColor: "var(--border-custom)" }}
              >
                {/* Top row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0"
                      style={{ backgroundColor: "#012333", color: "#C9A227" }}
                    >
                      {from}
                    </div>
                    <div>
                      <p className="font-bold" style={{ color: "var(--text-primary)" }}>
                        {rate.pair}
                      </p>
                      <p className="caption" style={{ color: "var(--text-tertiary)" }}>
                        Spread: ₦{spread.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ backgroundColor: "#E2FDED" }}>
                    <TrendingUp className="w-3.5 h-3.5" style={{ color: "#27AE60" }} />
                    <span className="caption font-semibold" style={{ color: "#27AE60" }}>Live</span>
                  </div>
                </div>

                {/* Rate tiles */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg p-3.5" style={{ backgroundColor: "#E2FDED" }}>
                    <p className="caption mb-1 font-medium" style={{ color: "#27AE60" }}>
                      Buy Rate
                    </p>
                    <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                      ₦{rate.buy.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg p-3.5" style={{ backgroundColor: "#FFF8E1" }}>
                    <p className="caption mb-1 font-medium" style={{ color: "#F59E0B" }}>
                      Sell Rate
                    </p>
                    <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                      ₦{rate.sell.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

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
