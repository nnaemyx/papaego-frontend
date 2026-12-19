"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
    Wallet, Send, Copy, Check, RefreshCw, Landmark, TrendingUp, Download,
    FileText, ArrowDownLeft, ArrowUpRight, Clock, CheckCircle2, ChevronRight,
    Search, Bell, HelpCircle, Grid, ShieldCheck, ShieldAlert
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth-store";
import { organizationsApi, type Organization } from "@/lib/api/organizations";
import { complianceApi } from "@/lib/api/compliance-kyc-kyb";
import { customerApi, type CustomerTrade, type CustomerTradeRequest, type FxRate } from "@/lib/api/customer";
import { NewTransactionModal } from "@/components/customer/NewTransactionModal";
import { PapaEgoFundModal } from "@/components/customer/PapaEgoFundModal";
import { FvBankApplicationFormModal } from "@/components/customer/FvBankApplicationFormModal";
import { TradeProgressStepper, getActiveStageBadge, type TradeStage } from "@/components/transactions/TradeProgressStepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/formatters";

export default function MergedBusinessCustomerDashboard() {
    const router = useRouter();
    const pathname = usePathname();
    const { user, isAuthenticated } = useAuthStore();

    const [org, setOrg] = useState<Organization | null>(null);
    const [trades, setTrades] = useState<CustomerTrade[]>([]);
    const [tradeRequests, setTradeRequests] = useState<CustomerTradeRequest[]>([]);
    const [ledgerBalance, setLedgerBalance] = useState<{ available: number; reserved: number; totalDeposited: number }>({
        available: 0,
        reserved: 0,
        totalDeposited: 0,
    });
    const [isLoading, setIsLoading] = useState(true);

    const [showNewTradeModal, setShowNewTradeModal] = useState(false);
    const [showFundModal, setShowFundModal] = useState(false);
    const [showFvApplicationModal, setShowFvApplicationModal] = useState(false);
    const [isStartingCompliance, setIsStartingCompliance] = useState(false);
    const [fvBankDocs, setFvBankDocs] = useState<Array<{ State: string; IndividualId?: string; Title: string; DocumentType: string; Remark?: string }>>([]);
    const [fvBankKyc, setFvBankKyc] = useState<Array<{ State: string; IndividualId: string; Title: string; Link?: string }>>([]);
    const [uploadingDocType, setUploadingDocType] = useState<string | null>(null);
    const [usdRate, setUsdRate] = useState<number | null>(null);

    const fetchDashboardData = useCallback(async () => {
        setIsLoading(true);
        try {
            const orgRes = await organizationsApi.getMyOrganization().catch(() => null);
            if (orgRes?.organization) {
                setOrg(orgRes.organization);
                const appId = orgRes.organization.kybRequest?.fvBankApplicationId;
                if (appId && !appId.startsWith("dc_") && !appId.startsWith("fv_app_")) {
                    complianceApi.getFvBankStatus(orgRes.organization.id)
                        .then((fvRes) => {
                            if (fvRes?.live) {
                                setFvBankDocs(fvRes.documents || []);
                                setFvBankKyc(fvRes.kyc || []);
                            }
                        })
                        .catch(() => {});
                }
            }

            const [tradesRes, requestsRes, statsRes, fxRes] = await Promise.all([
                customerApi.getTrades({ limit: 10 }).catch(() => ({ trades: [] })),
                customerApi.getTradeRequests({ limit: 5 }).catch(() => ({ requests: [] })),
                customerApi.getDashboardStats().catch(() => null),
                customerApi.getFxRates().catch(() => ({ rates: [] })),
            ]);

            const usdPair = (fxRes.rates || []).find((r) => r.pair === "NGN/USD") || (fxRes.rates || [])[0];
            if (usdPair?.buy) setUsdRate(usdPair.buy);

            const allTrades = tradesRes.trades || [];
            setTrades(allTrades);
            setTradeRequests(requestsRes.requests || []);

            if (statsRes) {
                setLedgerBalance({
                    available: (statsRes as any).availableBalance || 0,
                    reserved: (statsRes as any).reservedBalance || 0,
                    totalDeposited: (statsRes as any).totalDeposited || ((statsRes as any).availableBalance || 0) + ((statsRes as any).reservedBalance || 0),
                });
            }
        } catch (err: any) {
            console.error("Dashboard data load error:", err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Unify active in-flight trades and trade requests
    const inFlightTrade = trades.find((t) =>
        ["INITIATED", "QUOTED", "SENT_TO_CUSTOMER", "CUSTOMER_CONFIRMED", "AWAITING_PAYMENT", "PAYMENT_UPLOADED", "PAYMENT_CONFIRMED", "PROCESSING", "PROCESSED", "PENDING"].includes(t.status)
    );
    const inFlightRequest = tradeRequests.find((r) =>
        ["PENDING", "POOL", "ASSIGNED", "QUOTED", "SENT_TO_CUSTOMER", "CUSTOMER_CONFIRMED", "AWAITING_PAYMENT", "PROCESSING"].includes(r.status)
    );

    // Active transfer for Lifecycle Stepper (priority: active in-flight trade > active request > latest trade > latest request)
    const activeTransfer = inFlightTrade || inFlightRequest || trades[0] || tradeRequests[0] || null;
    const isTransferInFlight = Boolean(inFlightTrade || inFlightRequest);

    useEffect(() => {
        if (pathname === "/business/dashboard") {
            router.replace("/customer/dashboard");
            return;
        }
        if (isAuthenticated) {
            fetchDashboardData();
            // Fast real-time polling every 3 seconds if active transfer is in-flight, else 8 seconds
            const pollInterval = isTransferInFlight ? 3000 : 8000;
            const interval = setInterval(() => {
                fetchDashboardData();
            }, pollInterval);
            return () => clearInterval(interval);
        }
    }, [pathname, isAuthenticated, router, fetchDashboardData, isTransferInFlight]);

    if (!isAuthenticated) return null;

    // Verification & Compliance status calculations
    const isOrgActive = org?.status === "ACTIVE";
    const latestKyc = org?.kycRequests?.[0] || null;
    const kycStatus = latestKyc?.status || "NOT_SUBMITTED";
    const kybStatus = org?.kybRequest?.status || "NOT_SUBMITTED";
    const fvBankAppId = org?.kybRequest?.fvBankApplicationId || null;
    const fvBankVerdict = org?.kybRequest?.fvBankVerdict || latestKyc?.fvBankVerdict || null;
    const bankAccountStatus = (org as any)?.bankAccount?.status || null;
    const qualificationOutcome = org?.qualification?.outcome || (org?.qualification ? "QUALIFIED" : "NOT_SUBMITTED");

    const step1Done = !!org?.id;
    const step2Done = qualificationOutcome === "QUALIFIED" || !!org?.qualification;

    type ComplianceStage =
        | "REGISTRATION_INCOMPLETE"
        | "KYC_KYB_REQUIRED"
        | "COMPLIANCE_SUBMITTED"
        | "UNDER_REVIEW"
        | "ADDITIONAL_INFO_REQUIRED"
        | "APPROVED"
        | "REJECTED"
        | "ACCOUNT_ACTIVATION_PENDING"
        | "ACTIVE";

    const getComplianceStage = (): ComplianceStage => {
        if (!step1Done || !step2Done) return "REGISTRATION_INCOMPLETE";
        if (org?.status === "REJECTED" || kybStatus === "REJECTED" || kycStatus === "REJECTED" || fvBankVerdict === "REJECTED") {
            return "REJECTED";
        }
        if (isOrgActive && (!bankAccountStatus || bankAccountStatus === "ACTIVE")) {
            return "ACTIVE";
        }
        if (isOrgActive && bankAccountStatus && bankAccountStatus !== "ACTIVE") {
            return "ACCOUNT_ACTIVATION_PENDING";
        }
        if (kybStatus === "APPROVED" && (kycStatus === "APPROVED" || !latestKyc)) {
            return "APPROVED";
        }
        if (kybStatus === "ADDITIONAL_INFO_REQUIRED" || kycStatus === "ADDITIONAL_INFO_REQUIRED" || fvBankVerdict === "ADDITIONAL_INFO_REQUIRED") {
            return "ADDITIONAL_INFO_REQUIRED";
        }
        if (kybStatus === "PROCESSING" || kybStatus === "MANUAL_REVIEW" || kycStatus === "PROCESSING" || kycStatus === "MANUAL_REVIEW") {
            return "UNDER_REVIEW";
        }
        if (kybStatus === "SUBMITTED" || kycStatus === "SUBMITTED") {
            return "COMPLIANCE_SUBMITTED";
        }
        if (fvBankAppId) {
            return "UNDER_REVIEW";
        }
        return "KYC_KYB_REQUIRED";
    };

    const complianceStage = getComplianceStage();
    const isFullyVerified = complianceStage === "ACTIVE";

    const complianceStageMeta: Record<ComplianceStage, { label: string; description: string; badgeClass: string; showCta: boolean; ctaLabel: string }> = {
        REGISTRATION_INCOMPLETE: {
            label: "Registration incomplete",
            description: "Finish your PapaEgo organization and business qualification details to unlock compliance registration.",
            badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
            showCta: false,
            ctaLabel: "Complete Registration",
        },
        KYC_KYB_REQUIRED: {
            label: "KYC/KYB registration required",
            description: "Welcome to PapaEgo! Your registration is almost complete. To activate your account and access PapaEgo's financial services, you need to complete your compliance registration.",
            badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
            showCta: true,
            ctaLabel: "Complete KYC/KYB Registration",
        },
        COMPLIANCE_SUBMITTED: {
            label: "Compliance submitted",
            description: "Your compliance registration has been initiated. If you haven't finished all forms and document uploads, you can resume below.",
            badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
            showCta: true,
            ctaLabel: "Resume KYC/KYB Registration",
        },
        UNDER_REVIEW: {
            label: "Under review",
            description: "Your KYC/KYB compliance registration is currently under review. If you still need to upload documents or finish verification, you can resume below.",
            badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
            showCta: true,
            ctaLabel: "Continue KYC/KYB Registration",
        },
        ADDITIONAL_INFO_REQUIRED: {
            label: "Additional information required",
            description: "Further information or updated documents are required to complete your compliance verification.",
            badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
            showCta: true,
            ctaLabel: "Update KYC/KYB Information",
        },
        APPROVED: {
            label: "Approved",
            description: "Your KYC/KYB compliance has been approved. Your account is being finalized for activation.",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
            showCta: false,
            ctaLabel: "",
        },
        REJECTED: {
            label: "Rejected",
            description: "Your compliance application was not approved. Please review your details or contact PapaEgo support. Financial transactions remain restricted.",
            badgeClass: "bg-red-50 text-red-700 border-red-200",
            showCta: false,
            ctaLabel: "",
        },
        ACCOUNT_ACTIVATION_PENDING: {
            label: "Account activation pending",
            description: "Your compliance is approved and your dedicated account activation is in progress. Financial services will unlock once activation completes.",
            badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
            showCta: false,
            ctaLabel: "",
        },
        ACTIVE: {
            label: "Active",
            description: "Your account is verified and active.",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
            showCta: false,
            ctaLabel: "",
        },
    };

    const stageMeta = complianceStageMeta[complianceStage];

    const handleStartCompliance = async () => {
        if (!org?.id) {
            router.push("/business/onboarding");
            return;
        }
        setIsStartingCompliance(true);
        try {
            const res = await organizationsApi.submitToFvBank(org.id);
            if (res.kycLink) {
                window.open(res.kycLink, "_blank", "noopener,noreferrer");
                toast.success("KYC/KYB registration started", {
                    description: "Complete your identity verification in the new tab, and fill out the application form & documents below.",
                    duration: 7000,
                });
            } else {
                toast.success("Application created! Complete the compliance form and document uploads below.", {
                    duration: 6000,
                });
            }
            await fetchDashboardData();
            setShowFvApplicationModal(true);
        } catch (err: any) {
            toast.error(err?.response?.data?.error || err?.message || "Unable to open KYC/KYB registration. Please try again.");
        } finally {
            setIsStartingCompliance(false);
        }
    };

    const handleCustomerUploadFvDoc = async (documentType: string, individualId: string | undefined, file: File) => {
        if (!org?.id) return;
        setUploadingDocType(documentType);
        const fd = new FormData();
        fd.append("organizationId", org.id);
        fd.append("documentType", documentType);
        if (individualId) fd.append("individualId", individualId);
        fd.append("file", file);
        try {
            toast.loading(`Uploading ${documentType}...`);
            await complianceApi.uploadFvBankDocument(fd);
            toast.dismiss();
            toast.success("Document submitted to FV Bank!");
            await fetchDashboardData();
        } catch (err: any) {
            toast.dismiss();
            toast.error(err?.response?.data?.error || "Failed to upload document");
        } finally {
            setUploadingDocType(null);
        }
    };

    const guardFinancialAction = (onAllowed: () => void) => {
        if (!isFullyVerified) {
            toast.error("Account restricted until KYC/KYB compliance is approved and your account is active.");
            return;
        }
        onAllowed();
    };

    // Calculate pending settlements sum from active in-flight trades or reserved balance
    const pendingSettlementTrades = trades.filter((t) =>
        ["AWAITING_PAYMENT", "PAYMENT_UPLOADED", "PAYMENT_CONFIRMED", "PROCESSING", "PROCESSED", "INITIATED", "QUOTED", "SENT_TO_CUSTOMER", "CUSTOMER_CONFIRMED"].includes(t.status)
    );
    const tradesSum = pendingSettlementTrades.reduce((acc, t) => acc + (parseFloat(t.amount) || 0), 0);
    const pendingSettlementTotal = Math.max(ledgerBalance.reserved || 0, tradesSum);


    // Calculate total ledger value = available + reserved (or totalDeposited)
    const totalLedgerValue = (ledgerBalance.available || 0) + (ledgerBalance.reserved || 0);

    return (
        <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto font-sans" style={{ color: "var(--text-primary)" }}>
            {/* ── Top Header ── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3 flex-wrap">
                        <h1 className="text-2xl md:text-3xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
                            {org?.businessName ? `${org.businessName}` : "Corporate Dashboard"}
                        </h1>
                        {isFullyVerified ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                Verified Institutional Account
                            </span>
                        ) : (
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${stageMeta.badgeClass}`}>
                                <Clock className="w-3.5 h-3.5" />
                                {stageMeta.label}
                            </span>
                        )}
                        {usdRate && (
                            <Link
                                href="/customer/rates"
                                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[#012333] text-white border border-[#C9A227]/50 shadow-sm hover:bg-[#02354d] transition-colors"
                            >
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="text-white/80 font-semibold">1 USD =</span>
                                <span className="text-[#C9A227] text-sm font-black tracking-tight">
                                    ₦{usdRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            </Link>
                        )}
                    </div>
                    <p className="text-xs md:text-sm mt-1 text-slate-500">
                        Overview of treasury operations, institutional settlements, and account status.
                    </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    <Button
                        variant="outline"
                        onClick={() => router.push("/customer/wallet")}
                        className="bg-white border-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 h-auto rounded-lg shadow-sm hover:bg-slate-50 gap-2"
                    >
                        <FileText className="w-4 h-4 text-slate-500" />
                        Statements
                    </Button>

                    <Button
                        onClick={() => guardFinancialAction(() => setShowNewTradeModal(true))}
                        disabled={!isFullyVerified}
                        className="bg-[#C9A227] hover:bg-[#b08e20] disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 h-auto rounded-lg shadow-sm gap-2 transition-all hover:scale-[1.02]"
                    >
                        <Send className="w-4 h-4" />
                        Start Transfer
                    </Button>
                </div>
            </div>

            {/* ── Welcome & Compliance Onboarding Card (Shown if not Active) ── */}
            {!isFullyVerified && (
                <div
                    className="bg-white p-5 md:p-6 rounded-2xl border shadow-sm space-y-4"
                    style={{ borderColor: "#E1E3E6" }}
                >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4" style={{ borderColor: "#E1E3E6" }}>
                        <div className="flex items-start gap-3">
                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[#C9A227] shrink-0">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h2 className="text-base font-bold text-slate-900">
                                        {complianceStage === "KYC_KYB_REQUIRED" ? "Welcome to PapaEgo!" : "Account Compliance & Activation"}
                                    </h2>
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${stageMeta.badgeClass}`}>
                                        {stageMeta.label}
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                                    {stageMeta.description}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            {complianceStage === "REGISTRATION_INCOMPLETE" ? (
                                <Link href="/business/onboarding">
                                    <Button
                                        size="sm"
                                        className="bg-[#012333] hover:bg-[#02354d] text-white text-xs font-bold px-5 py-2.5 h-auto rounded-lg shadow-sm gap-1.5"
                                    >
                                        Complete Registration
                                        <ChevronRight className="w-3.5 h-3.5 text-[#C9A227]" />
                                    </Button>
                                </Link>
                            ) : stageMeta.showCta ? (
                                <Button
                                    size="sm"
                                    onClick={handleStartCompliance}
                                    disabled={isStartingCompliance}
                                    className="bg-[#C9A227] hover:bg-[#b08e20] text-white text-xs font-bold px-5 py-2.5 h-auto rounded-lg shadow-sm gap-1.5"
                                >
                                    {isStartingCompliance ? "Opening..." : stageMeta.ctaLabel}
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </Button>
                            ) : null}
                        </div>
                    </div>

                    {/* 3-Stage Journey Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <div className="p-3.5 rounded-xl border bg-slate-50/60 border-slate-200 flex items-center justify-between">
                            <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Stage 1</div>
                                <div className="text-xs font-bold text-slate-900 mt-0.5">Organization Profile</div>
                            </div>
                            {step1Done ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" /> Completed
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                    Pending
                                </span>
                            )}
                        </div>

                        <div className="p-3.5 rounded-xl border bg-slate-50/60 border-slate-200 flex items-center justify-between">
                            <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Stage 2</div>
                                <div className="text-xs font-bold text-slate-900 mt-0.5">Business Qualification</div>
                            </div>
                            {qualificationOutcome === "QUALIFIED" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" /> Qualified
                                </span>
                            ) : org?.qualification ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                    <Clock className="w-3 h-3" /> In Review
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                    Pending
                                </span>
                            )}
                        </div>

                        <div className="p-3.5 rounded-xl border bg-slate-50/60 border-slate-200 flex items-center justify-between">
                            <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Stage 3</div>
                                <div className="text-xs font-bold text-slate-900 mt-0.5">KYC/KYB Registration</div>
                            </div>
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded border ${stageMeta.badgeClass}`}>
                                {stageMeta.label}
                            </span>
                        </div>
                    </div>

                    {/* Customer-facing FV Bank Required Documents & KYC Upload */}
                    {(fvBankAppId || fvBankDocs.length > 0 || fvBankKyc.length > 0) && (
                        <div className="pt-3 border-t border-slate-200 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                                        Required Compliance Documents ({fvBankDocs.length})
                                    </h3>
                                    <p className="text-[11px] text-slate-500">
                                        Upload all required verification documents directly below (Accepted: PDF, PNG, JPEG).
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowFvApplicationModal(true)}
                                        className="px-3 py-1.5 rounded-lg bg-[#C9A227] text-white text-[11px] font-bold hover:bg-[#b08e20] transition-colors"
                                    >
                                        Complete Application Form
                                    </button>
                                    {fvBankKyc.find((k) => k.State?.toLowerCase() === "missing" && k.Link) && (
                                        <a
                                            href={fvBankKyc.find((k) => k.State?.toLowerCase() === "missing" && k.Link)?.Link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-3 py-1.5 rounded-lg bg-[#012333] text-white text-[11px] font-bold hover:bg-[#02354d] transition-colors"
                                        >
                                            Complete Identity KYC →
                                        </a>
                                    )}
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                                {fvBankDocs.map((d, idx) => {
                                    const stateLower = String(d.State || "").toLowerCase();
                                    const isDone = stateLower === "approved" || stateLower === "submitted";
                                    const isUploading = uploadingDocType === d.DocumentType;
                                    return (
                                        <div
                                            key={`${d.DocumentType}-${idx}`}
                                            className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold text-slate-800 truncate" title={d.Title}>
                                                    {d.Title || d.DocumentType}
                                                </p>
                                                <p className="text-[10px] text-slate-500 mt-0.5">
                                                    Status:{" "}
                                                    <span className={`font-bold uppercase ${stateLower === "approved" ? "text-emerald-700" : stateLower === "submitted" ? "text-blue-700" : "text-amber-700"}`}>
                                                        {d.State}
                                                    </span>
                                                    {" · PDF / PNG / JPEG"}
                                                </p>
                                            </div>
                                            <label className={`cursor-pointer shrink-0 px-2.5 py-1.5 rounded-lg font-bold text-[11px] border transition-colors whitespace-nowrap ${
                                                isDone
                                                    ? "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                                                    : "bg-[#C9A227] text-white border-[#C9A227] hover:bg-[#b08e20]"
                                            }`}>
                                                {isUploading ? "Uploading..." : isDone ? "Re-upload" : "Upload"}
                                                <input
                                                    type="file"
                                                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                                                    disabled={isUploading}
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        const f = e.target.files?.[0];
                                                        if (f) handleCustomerUploadFvDoc(d.DocumentType, d.IndividualId, f);
                                                        e.target.value = "";
                                                    }}
                                                />
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Top 3 Financial Metrics Cards ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                {/* Card 1: Total Ledger Value */}
                <div
                    className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col justify-between relative overflow-hidden"
                    style={{ borderColor: "#E1E3E6" }}
                >
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Total Ledger Value
                            </span>
                            <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center text-[#C9A227]">
                                <Wallet className="w-4 h-4" />
                            </div>
                        </div>

                        <div className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                            NGN {totalLedgerValue.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>

                        <div className="flex items-center gap-2 mt-3">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                <TrendingUp className="w-3 h-3 text-emerald-600" />
                                +2.4%
                            </span>
                            <span className="text-xs text-slate-400">vs last 30 days</span>
                        </div>
                    </div>

                    {/* Mini Sparkline Bar Chart Indicator */}
                    <div className="flex items-end gap-1.5 pt-6 mt-2">
                        <div className="h-2 w-full bg-[#EBDDB2] rounded-sm" />
                        <div className="h-3 w-full bg-[#EBDDB2] rounded-sm" />
                        <div className="h-4 w-full bg-[#EBDDB2] rounded-sm" />
                        <div className="h-6 w-full bg-[#D5BD6A] rounded-sm" />
                        <div className="h-5 w-full bg-[#D5BD6A] rounded-sm" />
                        <div className="h-8 w-full bg-[#C9A227] rounded-sm" />
                        <div className="h-7 w-full bg-[#C9A227] rounded-sm" />
                    </div>
                </div>

                {/* Card 2: Available Balance */}
                <div
                    className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col justify-between relative"
                    style={{ borderColor: "#E1E3E6" }}
                >
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                Available Balance
                            </span>
                        </div>

                        <div className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                            NGN {ledgerBalance.available.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>

                        <p className="text-xs text-slate-500 mt-2">
                            Ready for immediate transfer
                        </p>
                    </div>

                    <div className="pt-6 flex items-center justify-between border-t border-slate-50 mt-4">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => guardFinancialAction(() => setShowFundModal(true))}
                            disabled={!isFullyVerified}
                            className="text-xs font-bold text-[#C9A227] hover:text-[#a8861d] disabled:opacity-50 p-0 h-auto"
                        >
                            + Fund Ledger
                        </Button>
                        <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                    </div>
                </div>

                {/* Card 3: Pending Settlements */}
                <div
                    className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col justify-between relative"
                    style={{ borderColor: "#E1E3E6" }}
                >
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                Pending Settlements
                            </span>
                        </div>

                        <div className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                            NGN {pendingSettlementTotal.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>

                        <p className="text-xs text-slate-500 mt-2">
                            {pendingSettlementTrades.length > 0
                                ? `${pendingSettlementTrades.length} in-flight transfer(s) clearing`
                                : "Expected clearing within 24h"}
                        </p>
                    </div>

                    <div className="pt-6 flex items-center justify-between border-t border-slate-50 mt-4">
                        <Link
                            href="/customer/trades"
                            className="text-xs font-bold text-slate-600 hover:text-slate-900"
                        >
                            View active trades →
                        </Link>
                        <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                            <Clock className="w-5 h-5" />
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Transaction Lifecycle Section ── */}
            <div
                className="bg-white p-6 md:p-8 rounded-2xl border shadow-sm space-y-6"
                style={{ borderColor: "#E1E3E6" }}
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base md:text-lg font-bold text-slate-900">
                                Transaction Lifecycle
                            </h2>
                            {isTransferInFlight && (
                                <span className="flex items-center gap-1.5 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" /> Live Real-Time
                                </span>
                            )}
                        </div>
                        {activeTransfer ? (
                            <p className="text-xs text-slate-500 mt-0.5">
                                Active Transfer:{" "}
                                <span className="font-semibold text-slate-800">
                                    {(activeTransfer as any).tradeId || `REQ-${activeTransfer.id.slice(0, 8).toUpperCase()}`}
                                </span>{" "}
                                ({formatCurrency(activeTransfer.amount, activeTransfer.sendCurrency || "NGN")} → {activeTransfer.receiveCurrency || "USD"})
                            </p>
                        ) : (
                            <p className="text-xs text-slate-500 mt-0.5">
                                No active in-flight transfers currently processing.
                            </p>
                        )}
                    </div>

                    {activeTransfer && (
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="self-start sm:self-auto px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                {getActiveStageBadge(activeTransfer.status)}
                            </span>
                            <Link
                                href={inFlightTrade ? `/customer/trades/${inFlightTrade.id}` : inFlightRequest ? `/customer/trade-requests/${inFlightRequest.id}` : `/customer/trades`}
                                className="text-xs font-bold text-[#C9A227] hover:text-[#a8861d] ml-1"
                            >
                                View Details →
                            </Link>
                        </div>
                    )}
                </div>

                {/* 4-Stage Stepper */}
                <div className="py-2">
                    <TradeProgressStepper
                        currentStatus={(activeTransfer?.status as TradeStage) || "QUOTED"}
                        variant="dashboard"
                    />
                </div>
            </div>

            {/* ── Recent Treasury Activity Table ── */}
            <div
                className="bg-white rounded-2xl border shadow-sm overflow-hidden"
                style={{ borderColor: "#E1E3E6" }}
            >
                <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: "#E1E3E6" }}>
                    <div>
                        <h2 className="text-base md:text-lg font-bold text-slate-900">
                            Recent Treasury Activity
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Real-time ledger entries and counterparty settlements
                        </p>
                    </div>

                    <Link
                        href="/customer/trades"
                        className="text-xs font-bold text-[#C9A227] hover:text-[#a8861d] flex items-center gap-1 transition-colors"
                    >
                        View All →
                    </Link>
                </div>

                {trades.length === 0 ? (
                    <div className="text-center py-12 px-4 space-y-3">
                        <FileText className="w-10 h-10 mx-auto text-slate-300" />
                        <p className="text-xs text-slate-500">No recent activity found on your treasury ledger.</p>
                        <Button
                            size="sm"
                            onClick={() => guardFinancialAction(() => setShowNewTradeModal(true))}
                            disabled={!isFullyVerified}
                            className="bg-[#C9A227] hover:bg-[#b08e20] disabled:opacity-50 text-white text-xs font-semibold"
                        >
                            Initiate First Trade
                        </Button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                                <tr>
                                    <th className="py-3.5 px-6">Date</th>
                                    <th className="py-3.5 px-6">Type</th>
                                    <th className="py-3.5 px-6">Counterparty</th>
                                    <th className="py-3.5 px-6">Amount ({trades[0]?.sendCurrency || "NGN"})</th>
                                    <th className="py-3.5 px-6 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                                {trades.slice(0, 6).map((trade) => {
                                    const isCompleted = trade.status === "COMPLETED";
                                    const isProcessing = ["PAYMENT_CONFIRMED", "PROCESSING", "PROCESSED"].includes(trade.status);
                                    const isPending = ["AWAITING_PAYMENT", "PAYMENT_UPLOADED", "QUOTED", "SENT_TO_CUSTOMER"].includes(trade.status);

                                    return (
                                        <tr
                                            key={trade.id}
                                            onClick={() => router.push(`/customer/trades/${trade.id}`)}
                                            className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                                        >
                                            <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                                                {new Date(trade.createdAt).toLocaleDateString("en-US", {
                                                    month: "short",
                                                    day: "numeric",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                })}
                                            </td>

                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5 font-bold">
                                                    <ArrowUpRight className="w-3.5 h-3.5 text-amber-600" />
                                                    <span>Transfer</span>
                                                </div>
                                            </td>

                                            <td className="py-4 px-6 font-semibold text-slate-900 whitespace-nowrap">
                                                {trade.recipientName || "Institutional Supplier"}
                                            </td>

                                            <td className="py-4 px-6 font-bold text-slate-900 whitespace-nowrap">
                                                - {formatCurrency(trade.amount, trade.sendCurrency)}
                                            </td>

                                            <td className="py-4 px-6 text-right whitespace-nowrap">
                                                <span
                                                    className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                                        isCompleted
                                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                            : isProcessing
                                                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                                                            : isPending
                                                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                                                            : "bg-slate-100 text-slate-600"
                                                    }`}
                                                >
                                                    {isCompleted ? "Settled" : isProcessing ? "Processing" : "Pending"}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ── Modals ── */}
            {showNewTradeModal && (
                <NewTransactionModal
                    onClose={() => {
                        setShowNewTradeModal(false);
                        fetchDashboardData();
                    }}
                />
            )}

            <PapaEgoFundModal
                isOpen={showFundModal}
                onClose={() => {
                    setShowFundModal(false);
                    fetchDashboardData();
                }}
            />

            {org && (
                <FvBankApplicationFormModal
                    isOpen={showFvApplicationModal}
                    onClose={() => setShowFvApplicationModal(false)}
                    onSuccess={() => fetchDashboardData()}
                    organization={org}
                    user={user}
                />
            )}
        </div>
    );
}
