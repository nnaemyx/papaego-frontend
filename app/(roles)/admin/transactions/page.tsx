"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { transactionsApi, type AdminTransaction } from "@/lib/api/transactions";
import { NewPaymentModal } from "@/components/transactions/NewPaymentModal";

const PAGE_SIZE = 10;

export default function AdminPaymentObligationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showNewPaymentModal, setShowNewPaymentModal] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-transactions", search, statusFilter, page],
    queryFn: () =>
      transactionsApi.getTransactions({
        search: search || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        page,
        limit: PAGE_SIZE,
      }),
    staleTime: 30_000,
  });

  const rawTransactions: AdminTransaction[] = data?.trades ?? [];
  const total = data?.total ?? rawTransactions.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const {
    data: fvTxData,
    isFetching: isFetchingFvTx,
    refetch: refetchFvTx,
  } = useQuery({
    queryKey: ["admin-fvbank-transactions"],
    queryFn: () => transactionsApi.getFvBankTransactions(1, 25),
    staleTime: 15_000,
  });

  const fvSimMutation = useMutation({
    mutationFn: (payload: { action: "accept" | "deny" | "cancel"; transactionNumber: string }) =>
      transactionsApi.simulateFvBankTransaction(payload),
    onSuccess: (res) => {
      toast.success(`FV Bank ${res.transactionNumber} (${res.action.toUpperCase()}): ${res.message}`);
      refetchFvTx();
      queryClient.invalidateQueries({ queryKey: ["fvbank-live-balance"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || err?.message || "Failed to update FV Bank transaction");
    },
  });

  const filtered = rawTransactions.filter((t: any) => {
    const cur = t.receiveCurrency || t.sendCurrency || (t.transaction ? t.transaction.split("→")[1]?.trim() : "");
    if (currencyFilter !== "ALL" && !cur?.includes(currencyFilter)) {
      return false;
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">• COMPLETED</span>;
      case "PAYMENT_CONFIRMED":
      case "PROCESSING":
      case "PROCESSED":
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">• READY_FOR_ROUTING</span>;
      case "AWAITING_PAYMENT":
      case "SENT_TO_CUSTOMER":
      case "QUOTED":
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">• PENDING_APPROVAL</span>;
      case "FAILED":
      case "REJECTED":
      case "CANCELLED":
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">• FAILED</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">• READY_FOR_ROUTING</span>;
    }
  };

  const getRecommendedRoute = (sendCur?: string, recvCur?: string) => {
    if (recvCur === "EUR" || sendCur === "EUR") return "SEPA - DB";
    if (recvCur === "GBP" || sendCur === "GBP") return "CHAPS - BARC";
    if (recvCur === "USD" || sendCur === "USD") return "SWIFT - JPM";
    return "FASTER_PAYMENTS";
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto font-sans" style={{ backgroundColor: "#F7F8F9" }}>
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4" style={{ borderColor: "#E1E3E6" }}>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            Payment Obligations
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1">
            Manage and monitor pending payment instructions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-9 text-xs font-semibold bg-white border-slate-200">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="AWAITING_PAYMENT">Pending</SelectItem>
              <SelectItem value="PROCESSING">Processing</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={currencyFilter} onValueChange={setCurrencyFilter}>
            <SelectTrigger className="w-32 h-9 text-xs font-semibold bg-white border-slate-200">
              <SelectValue placeholder="All Currencies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Currencies</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="GBP">GBP</SelectItem>
              <SelectItem value="NGN">NGN</SelectItem>
            </SelectContent>
          </Select>

          <div className="w-48 sm:w-60">
            <Input
              placeholder="Search ID or Customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 text-xs bg-white border-slate-200"
            />
          </div>

          <Button
            onClick={() => setShowNewPaymentModal(true)}
            className="bg-[#C9A227] hover:bg-[#b08e20] text-white text-xs font-bold px-4 py-2 h-9 rounded-lg shadow-sm gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Payment
          </Button>
        </div>
      </div>

      {/* ── Table Card ── */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden" style={{ borderColor: "#E1E3E6" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-4 px-6">Payment ID</th>
                <th className="py-4 px-6">Customer</th>
                <th className="py-4 px-6">Supplier</th>
                <th className="py-4 px-6 text-right">Amount</th>
                <th className="py-4 px-6">Ccy</th>
                <th className="py-4 px-6 text-center">Status</th>
                <th className="py-4 px-6">Due Date</th>
                <th className="py-4 px-6">Rec. Route</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Loading payment obligations...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No payment obligations found.
                  </td>
                </tr>
              ) : (
                filtered.map((t: AdminTransaction) => {
                  const paymentId = t.tradeId || `PO-${t.id.slice(0, 6).toUpperCase()}`;
                  const amountNum = parseFloat(t.amount) || 0;
                  const ccy = t.receiveCurrency || t.sendCurrency || (t.transaction ? t.transaction.split("→")[1]?.trim() : "USD");
                  const dueDate = t.date || (t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 10) : "2026-08-26");
                  const recRoute = getRecommendedRoute(t.sendCurrency || "", t.receiveCurrency || "");
                  const rawCust: unknown = t.customer;
                  const custName = typeof rawCust === "string" ? rawCust : ((rawCust as any)?.fullName || (rawCust as any)?.name || "Acme Corp");
                  const recipient = t.recipientName || "Global Logistics Inc.";

                  return (
                    <tr
                      key={t.id}
                      onClick={() => router.push(`/admin/transactions/${t.id}`)}
                      className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-6 font-mono font-bold text-[#C9A227] whitespace-nowrap">
                        {paymentId}
                      </td>

                      <td className="py-4 px-6 font-bold text-slate-900 whitespace-nowrap">
                        {custName}
                      </td>

                      <td className="py-4 px-6 text-slate-600 whitespace-nowrap">
                        {recipient}
                      </td>

                      <td className="py-4 px-6 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        {amountNum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td className="py-4 px-6 font-bold text-slate-700 whitespace-nowrap">
                        {ccy}
                      </td>

                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        {getStatusBadge(t.status)}
                      </td>

                      <td className="py-4 px-6 text-slate-500 font-mono whitespace-nowrap">
                        {dueDate}
                      </td>

                      <td className="py-4 px-6 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {recRoute}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer with Pagination */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing 1 to {filtered.length} of {total} obligations</span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 py-0.5 rounded bg-[#C9A227] text-white font-bold">{page}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Live FV Bank GMA Transactions (Treasury & Customer Transfers) ── */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden" style={{ borderColor: "#E1E3E6" }}>
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              FV Bank GMA Live Transactions ({fvTxData?.totalCount ?? fvTxData?.transactions?.length ?? 0})
            </h2>
            <p className="text-[11px] text-slate-500">
              Transfers initiated in FV Bank (e.g. Treasury → Customer FVNet / Wire / ACH). Approve, deny, or cancel pending sandbox transfers here.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => refetchFvTx()}
            disabled={isFetchingFvTx}
            className="text-xs font-semibold gap-1.5 h-8 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingFvTx ? "animate-spin" : ""}`} />
            {isFetchingFvTx ? "Syncing..." : "Refresh FV Bank"}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-6">FV BANK TX #</th>
                <th className="py-3 px-6">FROM → TO</th>
                <th className="py-3 px-6">TYPE</th>
                <th className="py-3 px-6">AMOUNT</th>
                <th className="py-3 px-6">STATUS</th>
                <th className="py-3 px-6">DATE</th>
                <th className="py-3 px-6 text-right">SANDBOX ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {!fvTxData?.transactions?.length ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {isFetchingFvTx ? "Fetching live FV Bank transactions..." : "No FV Bank GMA transactions found."}
                  </td>
                </tr>
              ) : (
                fvTxData.transactions.map((tx) => {
                  const isPending = String(tx.AuthorizationStatus || "").toLowerCase() === "pending";
                  return (
                    <tr key={tx.TransactionNumber} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-6 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {tx.TransactionNumber}
                      </td>
                      <td className="py-3.5 px-6 text-slate-700 whitespace-nowrap">
                        {tx.FromName || tx.ToName ? (
                          <span>
                            <span className="font-semibold text-slate-800">{tx.FromName || "—"}</span>
                            {" → "}
                            <span className="font-semibold text-slate-900">{tx.ToName || "—"}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-slate-700 whitespace-nowrap">
                        {tx.DisplayTransferType || tx.TransferType}
                      </td>
                      <td className="py-3.5 px-6 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {tx.Currency} {Number(tx.Amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                            isPending
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          • {tx.AuthorizationStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-mono text-slate-500 whitespace-nowrap">
                        {new Date(tx.Date).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            disabled={fvSimMutation.isPending || !isPending}
                            onClick={() => fvSimMutation.mutate({ action: "accept", transactionNumber: tx.TransactionNumber })}
                            className="h-7 px-2.5 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40"
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={fvSimMutation.isPending || !isPending}
                            onClick={() => fvSimMutation.mutate({ action: "deny", transactionNumber: tx.TransactionNumber })}
                            className="h-7 px-2.5 text-[11px] font-bold border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-40"
                          >
                            Deny
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={fvSimMutation.isPending || !isPending}
                            onClick={() => fvSimMutation.mutate({ action: "cancel", transactionNumber: tx.TransactionNumber })}
                            className="h-7 px-2.5 text-[11px] font-bold border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          >
                            Cancel
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <NewPaymentModal
        isOpen={showNewPaymentModal}
        onClose={() => setShowNewPaymentModal(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-transactions"] });
        }}
      />
    </div>
  );
}
