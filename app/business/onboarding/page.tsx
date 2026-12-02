"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth-store";
import { useOnboardingStore, type OnboardingStep } from "@/store/onboarding-store";
import OnboardingWizard from "@/components/business/OnboardingWizard";
import OrgDetailsForm from "@/components/business/OrgDetailsForm";
import QualificationForm from "@/components/business/QualificationForm";
import VerificationReview from "@/components/business/VerificationReview";

const STEP_ORDER: OnboardingStep[] = ["org-details", "qualification", "review"];

export default function OnboardingPage() {
    const router = useRouter();
    const { isAuthenticated } = useAuthStore();
    const { currentStep, completedSteps, setStep, markStepComplete, savedOrgId, setSavedOrg } = useOnboardingStore();
    const [isSubmitting, setIsSubmitting] = useState(false);

    // If a persisted session was on legacy internal KYC/KYB steps, advance directly to review
    useEffect(() => {
        if (currentStep === "kyc" || currentStep === "kyb") {
            setStep("review");
        }
    }, [currentStep, setStep]);

    // Auth guard & User Org Sync
    useEffect(() => {
        if (!isAuthenticated) {
            router.push("/business/auth/signin");
            return;
        }

        // Fetch organization for the currently authenticated user
        import("@/lib/api/organizations").then(({ organizationsApi }) => {
            organizationsApi.getMyOrganization()
                .then((res) => {
                    if (res?.organization) {
                        setSavedOrg(res.organization);
                        if (res.organization.id) markStepComplete("org-details");
                        if (res.organization.qualification) markStepComplete("qualification");
                    }
                })
                .catch(() => {
                    // New user with no organization draft yet — proceed to Step 1
                });
        });
    }, [isAuthenticated, router, setSavedOrg, markStepComplete]);

    const goToNext = () => {
        const idx = STEP_ORDER.indexOf(currentStep);
        if (idx < STEP_ORDER.length - 1) {
            setStep(STEP_ORDER[idx + 1]);
        }
    };

    const goToPrev = () => {
        const idx = STEP_ORDER.indexOf(currentStep);
        if (idx > 0) {
            setStep(STEP_ORDER[idx - 1]);
        }
    };

    const handleFinalSubmit = async () => {
        if (!savedOrgId) {
            toast.error("Organization ID missing. Please complete Organization Details first.");
            return;
        }
        setIsSubmitting(true);
        try {
            const { organizationsApi } = await import("@/lib/api/organizations");
            const res = await organizationsApi.submitToFvBank(savedOrgId);
            markStepComplete("review");
            toast.success("Submitted to FV Bank onboarding!", {
                description: res.kycLink
                    ? "Your application is created with FV Bank. Complete your FV Bank verification from your dashboard."
                    : "Your application has been sent directly to FV Bank for verification.",
                duration: 6000
            });
            if (res.kycLink) {
                window.open(res.kycLink, "_blank", "noopener,noreferrer");
            }
            router.push("/customer/dashboard");
        } catch (err: any) {
            toast.error(err?.response?.data?.error || err?.message || "Failed to submit to FV Bank");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isAuthenticated) return null;

    return (
        <OnboardingWizard currentStep={currentStep} completedSteps={completedSteps}>
            {currentStep === "org-details" && (
                <OrgDetailsForm onNext={goToNext} />
            )}
            {currentStep === "qualification" && (
                <QualificationForm onNext={goToNext} onBack={goToPrev} />
            )}
            {currentStep === "review" && (
                <VerificationReview
                    onSubmit={handleFinalSubmit}
                    onBack={goToPrev}
                    isLoading={isSubmitting}
                />
            )}
        </OnboardingWizard>
    );
}
