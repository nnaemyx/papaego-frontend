import { apiClient } from "./client";
import api from "./client";

export type VerificationStatus =
    | "DRAFT"
    | "SUBMITTED"
    | "PROCESSING"
    | "MANUAL_REVIEW"
    | "ADDITIONAL_INFO_REQUIRED"
    | "APPROVED"
    | "REJECTED"
    | "EXPIRED";

export interface KycRequest {
    id: string;
    organizationId: string;
    userId: string;
    fvBankApplicationId?: string;
    fullName: string;
    dateOfBirth: string;
    nationality: string;
    residentialAddress: string;
    phone: string;
    email: string;
    idType: string;
    status: VerificationStatus;
    rejectionReason?: string;
    additionalInfoNote?: string;
    submittedAt?: string;
    reviewedAt?: string;
    expiresAt?: string;
    createdAt: string;
    documents?: VerificationDocument[];
}

export interface KybRequest {
    id: string;
    organizationId: string;
    fvBankApplicationId?: string;
    companyName: string;
    registrationNumber: string;
    countryOfIncorporation: string;
    businessAddress: string;
    taxIdentification?: string;
    directors?: Director[];
    ubos?: UBO[];
    status: VerificationStatus;
    rejectionReason?: string;
    additionalInfoNote?: string;
    submittedAt?: string;
    reviewedAt?: string;
    documents?: VerificationDocument[];
}

export interface Director {
    name: string;
    role: string;
    dateOfBirth?: string;
    nationality?: string;
}

export interface UBO {
    name: string;
    ownershipPercentage: number;
    nationality?: string;
    dateOfBirth?: string;
}

export interface VerificationDocument {
    id: string;
    organizationId: string;
    kycRequestId?: string;
    kybRequestId?: string;
    documentType: string;
    fileUrl: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    createdAt: string;
}

export interface ComplianceStatus {
    organization: { id: string; businessName: string; status: string };
    kyc: {
        id: string;
        status: VerificationStatus;
        submittedAt?: string;
        rejectionReason?: string;
        additionalInfoNote?: string;
    } | null;
    kyb: {
        id: string;
        status: VerificationStatus;
        submittedAt?: string;
        rejectionReason?: string;
        additionalInfoNote?: string;
    } | null;
    isFullyApproved: boolean;
    canProceedToManagedAccount: boolean;
    history: StatusHistoryEntry[];
}

export interface StatusHistoryEntry {
    id: string;
    entityType: string;
    fromStatus?: string;
    toStatus: string;
    changedBy?: string;
    reason?: string;
    createdAt: string;
}

export interface KycSubmitPayload {
    organizationId: string;
    fullName: string;
    dateOfBirth: string;
    nationality: string;
    residentialAddress: string;
    phone: string;
    email: string;
    idType: "PASSPORT" | "NATIONAL_ID" | "DRIVERS_LICENSE";
    idNumber: string;
}

export interface KybSubmitPayload {
    organizationId: string;
    companyName: string;
    registrationNumber: string;
    countryOfIncorporation: string;
    businessAddress: string;
    taxIdentification?: string;
    directors: Director[];
    ubos?: UBO[];
}

export const complianceApi = {
    // KYC
    submitKyc: (data: KycSubmitPayload) =>
        apiClient.post<{ kyc: KycRequest; fvBankApplicationId: string; verificationId?: string; verificationUrl?: string }>("/compliance/kyc", data),

    getKycStatus: (organizationId: string) =>
        apiClient.get<{ kyc: KycRequest }>(`/compliance/kyc/status?organizationId=${organizationId}`),

    // KYB
    submitKyb: (data: KybSubmitPayload) =>
        apiClient.post<{ kyb: KybRequest; fvBankApplicationId: string }>("/compliance/kyb", data),

    getKybStatus: (organizationId: string) =>
        apiClient.get<{ kyb: KybRequest }>(`/compliance/kyb/status?organizationId=${organizationId}`),

    // Documents
    uploadDocument: (formData: FormData) =>
        api.post("/compliance/documents", formData, {
            headers: { "Content-Type": "multipart/form-data" }
        }).then(r => r.data as { document: VerificationDocument }),

    // Status & History
    getStatus: (organizationId: string) =>
        apiClient.get<ComplianceStatus>(`/compliance/status?organizationId=${organizationId}`),

    getHistory: (organizationId: string) =>
        apiClient.get<{ history: StatusHistoryEntry[] }>(`/compliance/history?organizationId=${organizationId}`),

    // FV Bank Compliance Sync & Required Documents
    getFvBankStatus: (organizationId?: string) =>
        apiClient.get<{
            organizationId: string;
            fvBankApplicationId: string | null;
            applicationNo?: string;
            live: boolean;
            applicationState?: { State: string; Title?: string } | null;
            accountOpeningStatus?: string | null;
            kyc: Array<{ State: string; IndividualId: string; Title: string; Link?: string }>;
            documents: Array<{ State: string; RecordId?: string; IndividualId?: string; Title: string; DocumentType: string; DocumentLabel?: string; Remark?: string }>;
            asks: Array<Record<string, any>>;
        }>(`/compliance/fvbank/status${organizationId ? `?organizationId=${organizationId}` : ""}`),

    uploadFvBankDocument: (formData: FormData) =>
        api.post("/compliance/fvbank/documents", formData, {
            headers: { "Content-Type": "multipart/form-data" }
        }).then(r => r.data as { message: string; document: VerificationDocument; fvBankDocumentId?: string | null }),

    submitFvBankApplicationForm: (payload: {
        organizationId: string;
        business: Record<string, any>;
        primaryIndividual: Record<string, any>;
        additionalPeople?: Array<Record<string, any>>;
    }) =>
        apiClient.post<{ success: boolean; applicationId: string; message: string }>(
            "/compliance/fvbank/application",
            payload
        ),
};
