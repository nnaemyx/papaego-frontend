import api from "./client";

export interface AdminTransaction {
    id: string;
    tradeId: string;
    date: string;
    time: string;
    customer: string;
    agent: string;
    agentId: string;
    transaction: string;
    amount: string;
    status: string;
    verification: string;
    createdAt: string;
    sendCurrency?: string;
    receiveCurrency?: string;
    recipientName?: string;
}

export interface TransactionFilters {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
}

export interface TransactionListResponse {
    trades: AdminTransaction[];
    total: number;
    page: number;
    limit: number;
}

export interface DashboardStats {
    totalTransactions: number;
    tradeVolume: number;
    totalTreasuryValue?: number;
    availableLiquidity?: number;
    pendingSettlement?: number;
    unmatchedDepositsCount?: number;
    activeAgents: number;
    pendingReviews: number;
    tradeHealth?: {
        completed: number;
        inProgress: number;
        pending: number;
        failed: number;
    };
    risk?: {
        highValueTradesCount: number;
        flaggedTodayCount: number;
        flaggedUnderReview: number;
        flaggedCustomersCount: number;
    };
    financial?: {
        mostTradedCurrency: string;
        avgProcessingMinutes: number;
    };
}

export interface AgentActivity {
    agent: string;
    trades: number;
    volume: string;
    status: "Active" | "Inactive";
}

export const transactionsApi = {
    getTransactions: async (filters?: TransactionFilters): Promise<TransactionListResponse> => {
        const response = await api.get("/admin/transactions", { params: filters });
        return response.data;
    },

    getDashboardStats: async (): Promise<DashboardStats> => {
        const response = await api.get("/admin/dashboard/stats");
        return response.data;
    },

    getAgentActivity: async (): Promise<AgentActivity[]> => {
        // Derived from agents list — top agents by trade count
        const response = await api.get("/admin/agents");
        const agents = Array.isArray(response.data) ? response.data : [];
        return agents.slice(0, 7).map((a: any) => ({
            agent: a.name || a.email || "Agent",
            trades: a.activeTrades || 0,
            volume: "₦0",
            status: a.status === "Active" ? "Active" : "Inactive",
        }));
    },

    deleteTransaction: async (id: string): Promise<void> => {
        await api.delete(`/admin/transactions/${id}`);
    },

    getTransaction: async (id: string) => {
        const response = await api.get(`/admin/transactions/${id}`);
        return response.data;
    },

    freezeTrade: async (id: string) => {
        const response = await api.patch(`/admin/transactions/${id}/freeze`, {});
        return response.data;
    },

    unfreezeTrade: async (id: string) => {
        const response = await api.patch(`/admin/transactions/${id}/unfreeze`, {});
        return response.data;
    },

    uploadReceipt: async (id: string, file: File): Promise<any> => {
        const formData = new FormData();
        formData.append("receipt", file);
        const response = await api.patch(
            `/admin/transactions/${id}/receipt`,
            formData,
            { headers: { "Content-Type": "multipart/form-data" } }
        );
        return response.data;
    },

    approveNegotiation: async (id: string): Promise<any> => {
        const response = await api.post(`/admin/transactions/${id}/negotiate/approve`, {});
        return response.data;
    },

    rejectNegotiation: async (id: string): Promise<any> => {
        const response = await api.post(`/admin/transactions/${id}/negotiate/reject`, {});
        return response.data;
    },

    createTransaction: async (payload: {
        customerId: string;
        recipientName: string;
        supplierBankName?: string;
        supplierAccountNumber?: string;
        swiftBic?: string;
        destinationCountry?: string;
        sendCurrency: string;
        receiveCurrency: string;
        amount: string | number;
        payoutAmount?: string | number;
        fxRate?: string | number;
        route?: string;
        status?: string;
        dueDate?: string;
        purpose?: string;
    }): Promise<any> => {
        const response = await api.post("/admin/transactions", payload);
        return response.data;
    },

    getFvBankBalance: async (): Promise<{
        currency: string;
        totalUsdBalance: number;
        accountCount: number;
        accounts: Array<{
            userId: string;
            name: string;
            email: string;
            accountNumber: string;
            status: string;
            isMainAccount: boolean;
            availableBalance: number;
            currentBalance: number;
        }>;
        fetchedAt: string;
    }> => {
        const response = await api.get("/banking/fvbank/balance");
        return response.data;
    },

    simulateFvBankTransaction: async (payload: {
        action: "accept" | "deny" | "cancel";
        transactionNumber: string;
        comments?: string;
        tradeId?: string;
    }): Promise<{ action: string; transactionNumber: string; message: string; data: any }> => {
        const response = await api.post("/banking/fvbank/transactions/simulate", payload);
        return response.data;
    },

    getFvBankTransactions: async (page = 1, limit = 25): Promise<{
        transactions: Array<{
            TransactionNumber: string;
            Date: string;
            Amount: string;
            TransferType: string;
            DisplayTransferType: string;
            AuthorizationStatus: string;
            Currency: string;
            CreationType?: string;
            FromName?: string;
            ToName?: string;
            Description?: string;
        }>;
        totalCount: number;
        currentPage: number;
        pageSize: number;
        fetchedAt: string;
    }> => {
        const response = await api.get("/banking/fvbank/transactions", { params: { page, limit } });
        return response.data;
    },
};
