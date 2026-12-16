"use client";

import React, { useState, useEffect } from "react";
import {
    X, Building2, MapPin, Users, Activity, BarChart3,
    Loader2, CheckCircle2, Plus, Trash2, AlertCircle
} from "lucide-react";
import { complianceApi } from "@/lib/api/compliance-kyc-kyb";
import { toast } from "sonner";

interface FvBankApplicationFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    organization: {
        id: string;
        businessName?: string;
        country?: string;
        registrationNumber?: string;
        taxId?: string;
        businessAddress?: string;
    };
    user?: {
        firstName?: string;
        lastName?: string;
        email?: string;
        phone?: string;
    } | null;
}

interface AdditionalPerson {
    fullName: string;
    role: "DIRECTOR" | "UBO" | "AUTHORIZED_SIGNATORY";
    email: string;
    nationality: string;
    dateOfBirth: string;
    ownershipPercentage: string;
}

interface RelatedEntity {
    relationship: "subsidiary" | "affiliate" | "shareholder";
    name: string;
    countryOfIncorporation: string;
    website: string;
    natureOfBusiness: string;
    yearOfIncorporation: string;
}

const SOURCE_OF_FUNDS_OPTIONS = [
    { value: "revenue_from_business_operations", label: "Revenue from Business Operations" },
    { value: "intercompany_transfers", label: "Intercompany Transfers" },
    { value: "customer_payments", label: "Customer Payments" },
    { value: "capital_contribution", label: "Capital Contribution / Investors" },
    { value: "loans_and_financing", label: "Loans and Financing" },
    { value: "investment_income", label: "Investment Income" },
    { value: "retained_earnings", label: "Retained Earnings" },
];

const SOURCE_OF_WEALTH_OPTIONS = [
    { value: "employment_compensation", label: "Employment compensation (salaries, bonuses)" },
    { value: "proceeds_from_sale", label: "Sale of real estate / personal assets" },
    { value: "inheritance", label: "Inheritance" },
    { value: "investments", label: "Investments (Equities, Crypto)" },
    { value: "bank_loan", label: "Bank / Business Loan" },
    { value: "gifts_from_family", label: "Gifts from family members" },
];

const PROHIBITED_INDUSTRY_OPTIONS = [
    { value: "marjuana_or_cannabis", label: "Marijuana or Cannabis" },
    { value: "gambling", label: "Gambling" },
    { value: "cash_transactions", label: "Cash transactions" },
    { value: "guns_arms_or_ammunition", label: "Guns, Arms or Ammunition" },
    { value: "adult_content_or_pornography", label: "Adult content or Pornography" },
    { value: "precious_metals", label: "Precious Metals" },
    { value: "none_of_the_above", label: "None of the Above" },
];

const REGION_OPTIONS = [
    { value: "usa", label: "USA" },
    { value: "canada", label: "Canada" },
    { value: "europe", label: "Europe" },
    { value: "asia", label: "Asia (Excluding China)" },
    { value: "china", label: "China" },
    { value: "africa", label: "Africa" },
    { value: "middle_east", label: "Middle East" },
    { value: "south_america", label: "South America" },
    { value: "central_america", label: "Central America" },
    { value: "caribbean", label: "Caribbean" },
    { value: "australia_nz", label: "Australia / NZ" },
];

function toggleArrayItem(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((i) => i !== value) : [...list, value];
}

export function FvBankApplicationFormModal({
    isOpen,
    onClose,
    onSuccess,
    organization,
    user,
}: FvBankApplicationFormModalProps) {
    const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitError, setSubmitError] = useState<string | null>(null);

    // Step 1: Business Identity
    const [confirmNotFintechMsb, setConfirmNotFintechMsb] = useState(true);
    const [businessName, setBusinessName] = useState(organization.businessName || "");
    const [doingBusinessAs, setDoingBusinessAs] = useState(organization.businessName || "");
    const [entityType, setEntityType] = useState("Limited_Liability_Company");
    const [industryType, setIndustryType] = useState("wholesale");
    const [inOperation, setInOperation] = useState(true);
    const [countryOfRegistration, setCountryOfRegistration] = useState(organization.country || "US");
    const [registrationState, setRegistrationState] = useState("");
    const [businessRegistrationNumber, setBusinessRegistrationNumber] = useState(organization.registrationNumber || "");
    const [formationDate, setFormationDate] = useState("2020-01-01");
    const [businessTaxId, setBusinessTaxId] = useState(organization.taxId || "");
    const [hasWebsite, setHasWebsite] = useState(false);
    const [websiteUrl, setWebsiteUrl] = useState("");
    const [countriesOfOperations, setCountriesOfOperations] = useState(organization.country || "US");
    const [bizSourceOfFunds, setBizSourceOfFunds] = useState<string[]>(["revenue_from_business_operations"]);
    const [bizSourceOfWealth, setBizSourceOfWealth] = useState<string[]>(["employment_compensation"]);
    const [hasSanctionedExposure, setHasSanctionedExposure] = useState(false);

    // Step 2: Contact & Addresses
    const [mobileCountryCode, setMobileCountryCode] = useState("1");
    const [mobilePhone, setMobilePhone] = useState(user?.phone || "");
    const [landlinePhone, setLandlinePhone] = useState("");
    const [bizBuildingNumber, setBizBuildingNumber] = useState("");
    const [bizStreet, setBizStreet] = useState((organization.businessAddress || "").slice(0, 40));
    const [bizCity, setBizCity] = useState("");
    const [bizState, setBizState] = useState("");
    const [bizPostalCode, setBizPostalCode] = useState("");
    const [bizCountry, setBizCountry] = useState(organization.country || "US");
    const [regSameAsPrincipal, setRegSameAsPrincipal] = useState(true);
    const [regBuilding, setRegBuilding] = useState("");
    const [regStreet, setRegStreet] = useState("");
    const [regCity, setRegCity] = useState("");
    const [regState, setRegState] = useState("");
    const [regPostal, setRegPostal] = useState("");
    const [regCountry, setRegCountry] = useState(organization.country || "US");
    const [mailSameAsPrincipal, setMailSameAsPrincipal] = useState(true);
    const [mailBuilding, setMailBuilding] = useState("");
    const [mailStreet, setMailStreet] = useState("");
    const [mailCity, setMailCity] = useState("");
    const [mailState, setMailState] = useState("");
    const [mailPostal, setMailPostal] = useState("");
    const [mailCountry, setMailCountry] = useState(organization.country || "US");

    // Step 3: People & Ownership
    const [firstName, setFirstName] = useState(user?.firstName || "");
    const [middleName, setMiddleName] = useState("");
    const [lastName, setLastName] = useState(user?.lastName || "");
    const [username, setUsername] = useState("");
    const [gender, setGender] = useState<"male" | "female" | "Gender_X">("male");
    const [motherMaidenName, setMotherMaidenName] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [nationality, setNationality] = useState(organization.country || "NG");
    const [countryOfBirth, setCountryOfBirth] = useState(organization.country || "NG");
    const [email, setEmail] = useState(user?.email || "");
    const [indMobilePhone, setIndMobilePhone] = useState(user?.phone || "");
    const [passportNumber, setPassportNumber] = useState("");
    const [countryOfIssuance, setCountryOfIssuance] = useState(organization.country || "NG");
    const [taxId, setTaxId] = useState("");
    const [ssn, setSsn] = useState("");
    const [role, setRole] = useState("ceo");
    const [accessType, setAccessType] = useState("NoGroup");
    const [ownershipPercentage, setOwnershipPercentage] = useState("100");
    const [isShareHolder, setIsShareHolder] = useState(true);
    const [isAuthorizedUser, setIsAuthorizedUser] = useState(true);
    const [isControlPerson, setIsControlPerson] = useState(true);
    const [isDirector, setIsDirector] = useState(true);
    const [isAuthorizedContact, setIsAuthorizedContact] = useState(true);
    const [isAgentWithPoa, setIsAgentWithPoa] = useState(false);
    const [indSourceOfWealth, setIndSourceOfWealth] = useState<string[]>(["employment_compensation"]);
    const [indBuildingNumber, setIndBuildingNumber] = useState("");
    const [indStreet, setIndStreet] = useState("");
    const [indCity, setIndCity] = useState("");
    const [indState, setIndState] = useState("");
    const [indPostalCode, setIndPostalCode] = useState("");
    const [indCountry, setIndCountry] = useState(organization.country || "NG");
    const [additionalPeople, setAdditionalPeople] = useState<AdditionalPerson[]>([]);
    const [hasRelatedEntity, setHasRelatedEntity] = useState(false);
    const [relatedEntities, setRelatedEntities] = useState<RelatedEntity[]>([]);

    // Step 4: Business Activity
    const [primaryBusinessActivities, setPrimaryBusinessActivities] = useState("Cross-border trade and commercial operations.");
    const [customerDescription, setCustomerDescription] = useState("Commercial and wholesale trade partners.");
    const [illegalImmoralDisclosure, setIllegalImmoralDisclosure] = useState<string[]>(["none_of_the_above"]);
    const [depositLocations, setDepositLocations] = useState<string[]>(["usa"]);
    const [paymentLocations, setPaymentLocations] = useState<string[]>(["usa"]);
    const [customersInSanctioned, setCustomersInSanctioned] = useState(false);

    // Step 5: Volume & Declaration
    const [expectedDepositVolumeTier, setExpectedDepositVolumeTier] = useState("low");
    const [expectedDepositVolumeTierOther, setExpectedDepositVolumeTierOther] = useState("");
    const [expectedPaymentVolumeTier, setExpectedPaymentVolumeTier] = useState("low");
    const [expectedPaymentVolumeTierOther, setExpectedPaymentVolumeTierOther] = useState("");
    const [purposeOfAccount, setPurposeOfAccount] = useState("operational");
    const [annualRevenue, setAnnualRevenue] = useState("tier2");
    const [signature, setSignature] = useState("");
    const [agreed, setAgreed] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
        setErrors({});
        setSubmitError(null);
        if (user?.firstName && !firstName) setFirstName(user.firstName);
        if (user?.lastName && !lastName) setLastName(user.lastName);
        if (user?.email && !email) setEmail(user.email);
        if (user?.phone && !mobilePhone) setMobilePhone(user.phone);
        if (user?.phone && !indMobilePhone) setIndMobilePhone(user.phone);
        if (organization.businessName && !businessName) setBusinessName(organization.businessName);
        if (organization.businessName && !doingBusinessAs) setDoingBusinessAs(organization.businessName);
        if (!username && (user?.firstName || user?.lastName)) {
            setUsername(`${user?.firstName || ""}${user?.lastName || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14) + "01");
        }
        if (!signature && (user?.firstName || user?.lastName)) {
            setSignature(`${user?.firstName || ""} ${user?.lastName || ""}`.trim());
        }
    }, [isOpen, user, organization]);

    if (!isOpen) return null;

    const clearError = (key: string) => {
        setSubmitError(null);
        setErrors((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const setFieldError = (key: string, msg: string | null) => {
        setErrors((prev) => {
            if (!msg) {
                if (!prev[key]) return prev;
                const next = { ...prev };
                delete next[key];
                return next;
            }
            return { ...prev, [key]: msg };
        });
    };

    const isUsNationality = nationality.trim().toUpperCase() === "US" || nationality.trim().toUpperCase() === "USA";

    const validateAddressField = (val: string, label: string, minLen: number, maxLen: number): string | null => {
        const trimmed = val.trim();
        if (!trimmed) return `${label} is required.`;
        if (trimmed.length < minLen) return `${label} must be at least ${minLen} characters.`;
        if (trimmed.length > maxLen) return `${label} must be ${maxLen} characters or fewer (${trimmed.length}/${maxLen}). Shorten it or move unit/apt details to Building.`;
        return null;
    };

    const collectStepErrors = (targetStep: 1 | 2 | 3 | 4 | 5): Record<string, string> => {
        const e: Record<string, string> = {};
        if (targetStep === 1) {
            if (!confirmNotFintechMsb) e.confirmNotFintechMsb = "Confirm your business is not a Fintech or MSB.";
            const bName = businessName.trim();
            if (bName.length < 2 || bName.length > 100) e.businessName = "Business legal name must be between 2 and 100 characters.";
            if (doingBusinessAs.trim().length > 100) e.doingBusinessAs = "DBA must be 100 characters or fewer.";
            if (countryOfRegistration.trim().length < 2) e.countryOfRegistration = "Enter a 2-letter ISO country code (e.g. US, NG, GB).";
            const regNo = businessRegistrationNumber.trim();
            if (regNo.length < 2 || regNo.length > 50) e.businessRegistrationNumber = "Registration number must be between 2 and 50 characters.";
            if (!formationDate) e.formationDate = "Select the business registration date.";
            const bTax = businessTaxId.trim();
            if (bTax.length < 2 || bTax.length > 20) e.businessTaxId = "Business Tax ID / EIN must be between 2 and 20 characters.";
            if (!countriesOfOperations.trim()) e.countriesOfOperations = "Enter at least one country code (e.g. US, NG).";
            if (hasWebsite) {
                const u = websiteUrl.trim();
                if (u.length < 5 || u.length > 500 || !/^https?:\/\/.+/i.test(u)) {
                    e.websiteUrl = "Enter a valid website URL starting with http:// or https:// (5–500 chars).";
                }
            }
            if (bizSourceOfFunds.length === 0) e.bizSourceOfFunds = "Select at least one source of funds.";
            if (bizSourceOfWealth.length === 0) e.bizSourceOfWealth = "Select at least one source of wealth.";
        } else if (targetStep === 2) {
            if (!mobileCountryCode.trim() || !/^\d{1,4}$/.test(mobileCountryCode.trim())) e.mobileCountryCode = "Enter digits only (e.g. 1 for US, 234 for NG).";
            const digits = mobilePhone.replace(/\D/g, "");
            if (digits.length < 7 || digits.length > 15) e.mobilePhone = "Enter 7–15 digits for mobile phone.";
            if (bizBuildingNumber.trim().length > 40) e.bizBuildingNumber = `Building/Unit must be 40 characters or fewer (${bizBuildingNumber.trim().length}/40).`;
            const sErr = validateAddressField(bizStreet, "Street", 2, 40);
            if (sErr) e.bizStreet = sErr;
            const cErr = validateAddressField(bizCity, "City", 2, 40);
            if (cErr) e.bizCity = cErr;
            const stErr = validateAddressField(bizState, "State / Province", 2, 40);
            if (stErr) e.bizState = stErr;
            if (!bizPostalCode.trim()) e.bizPostalCode = "Postal / ZIP code is required.";
            if (bizCountry.trim().length < 2) e.bizCountry = "Enter a 2-letter ISO country code (e.g. US, NG).";

            if (!regSameAsPrincipal) {
                if (regBuilding.trim().length > 40) e.regBuilding = "Building must be 40 characters or fewer.";
                const rs = validateAddressField(regStreet, "Registered street", 2, 40); if (rs) e.regStreet = rs;
                const rc = validateAddressField(regCity, "Registered city", 2, 40); if (rc) e.regCity = rc;
                const rst = validateAddressField(regState, "Registered state", 2, 40); if (rst) e.regState = rst;
                if (!regPostal.trim()) e.regPostal = "Registered postal code is required.";
                if (regCountry.trim().length < 2) e.regCountry = "Enter a valid country code.";
            }
            if (!mailSameAsPrincipal) {
                if (mailBuilding.trim().length > 40) e.mailBuilding = "Building must be 40 characters or fewer.";
                const ms = validateAddressField(mailStreet, "Mailing street", 2, 40); if (ms) e.mailStreet = ms;
                const mc = validateAddressField(mailCity, "Mailing city", 2, 40); if (mc) e.mailCity = mc;
                const mst = validateAddressField(mailState, "Mailing state", 2, 40); if (mst) e.mailState = mst;
                if (!mailPostal.trim()) e.mailPostal = "Mailing postal code is required.";
                if (mailCountry.trim().length < 2) e.mailCountry = "Enter a valid country code.";
            }
        } else if (targetStep === 3) {
            if (firstName.trim().length < 2 || firstName.trim().length > 50) e.firstName = "First name must be 2–50 characters.";
            if (middleName.trim().length > 50) e.middleName = "Middle name must be 50 characters or fewer.";
            if (lastName.trim().length < 2 || lastName.trim().length > 50) e.lastName = "Last name must be 2–50 characters.";
            if (username.trim().length < 3) e.username = "Username must be at least 3 characters.";
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email address.";
            const indDigits = indMobilePhone.replace(/\D/g, "");
            if (indDigits.length < 7 || indDigits.length > 15) e.indMobilePhone = "Enter 7–15 digits for mobile phone.";
            if (!dateOfBirth) e.dateOfBirth = "Date of birth is required.";
            if (!motherMaidenName.trim()) e.motherMaidenName = "Mother's maiden name is required by FV Bank.";
            if (nationality.trim().length < 2) e.nationality = "Enter a 2-letter ISO code (e.g. NG, US).";
            if (countryOfBirth.trim().length < 2) e.countryOfBirth = "Enter a 2-letter ISO code (e.g. NG, US).";
            if ((isShareHolder || isAuthorizedUser || isControlPerson || isDirector) && (!taxId.trim() || taxId.trim().length > 20)) {
                e.taxId = "Personal Tax ID / NIN / BVN is required (1–20 characters).";
            }
            if (isUsNationality && ssn.replace(/\D/g, "").length !== 9) {
                e.ssn = "US citizens must provide a 9-digit SSN (no spaces).";
            }
            if (indSourceOfWealth.length === 0) e.indSourceOfWealth = "Select at least one source of wealth.";

            const ibErr = validateAddressField(indBuildingNumber, "Building / Apt", 1, 40); if (ibErr) e.indBuildingNumber = ibErr;
            const isErr = validateAddressField(indStreet, "Residential street", 2, 40); if (isErr) e.indStreet = isErr;
            const icErr = validateAddressField(indCity, "City", 2, 40); if (icErr) e.indCity = icErr;
            const istErr = validateAddressField(indState, "State", 2, 40); if (istErr) e.indState = istErr;
            if (!indPostalCode.trim()) e.indPostalCode = "Postal code is required.";
            if (indCountry.trim().length < 2) e.indCountry = "Enter a 2-letter ISO code.";
        } else if (targetStep === 4) {
            if (primaryBusinessActivities.trim().length < 10) e.primaryBusinessActivities = "Describe your primary business activities (at least 10 characters).";
            if (customerDescription.trim().length < 5) e.customerDescription = "Describe who your customers are (at least 5 characters).";
            if (illegalImmoralDisclosure.length === 0) e.illegalImmoralDisclosure = "Select at least one option (or None of the Above).";
            if (depositLocations.length === 0) e.depositLocations = "Select at least one deposit location.";
            if (paymentLocations.length === 0) e.paymentLocations = "Select at least one payment location.";
        } else if (targetStep === 5) {
            if (expectedDepositVolumeTier === "other" && !expectedDepositVolumeTierOther.trim()) {
                e.expectedDepositVolumeTierOther = "Specify your expected deposit volume (e.g. 100K-1M).";
            }
            if (expectedPaymentVolumeTier === "other" && !expectedPaymentVolumeTierOther.trim()) {
                e.expectedPaymentVolumeTierOther = "Specify your expected payment volume (e.g. 100K-1M).";
            }
            if (!agreed) e.agreed = "You must accept the Terms & Conditions and Declaration.";
            if (signature.trim().length < 2) e.signature = "Enter your full name as an electronic signature.";
        }
        return e;
    };

    const validateAndNext = () => {
        const stepErrors = collectStepErrors(step);
        if (Object.keys(stepErrors).length > 0) {
            setErrors((prev) => ({ ...prev, ...stepErrors }));
            return;
        }
        setStep((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5);
    };

    const handleStepClick = (targetNum: 1 | 2 | 3 | 4 | 5) => {
        if (targetNum <= step) {
            setStep(targetNum);
            return;
        }
        const stepErrors = collectStepErrors(step);
        if (Object.keys(stepErrors).length > 0) {
            setErrors((prev) => ({ ...prev, ...stepErrors }));
            return;
        }
        setStep(targetNum);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitError(null);

        for (const s of [1, 2, 3, 4, 5] as const) {
            const stepErrors = collectStepErrors(s);
            if (Object.keys(stepErrors).length > 0) {
                setErrors((prev) => ({ ...prev, ...stepErrors }));
                setStep(s);
                return;
            }
        }

        setSubmitting(true);
        try {
            const parsedCountries = countriesOfOperations
                .split(",")
                .map((c) => c.trim())
                .filter(Boolean);

            await complianceApi.submitFvBankApplicationForm({
                organizationId: organization.id,
                business: {
                    businessName: businessName.trim(),
                    doingBusinessAs: doingBusinessAs.trim() || businessName.trim(),
                    entityType,
                    countryOfRegistration: countryOfRegistration.trim() || "US",
                    registrationState: registrationState.trim() || bizState.trim(),
                    businessRegistrationNumber: businessRegistrationNumber.trim(),
                    taxIdentification: businessTaxId.trim(),
                    formationDate,
                    industryType,
                    inOperation,
                    isFinancialInstitution: !confirmNotFintechMsb,
                    hasWebsite,
                    websiteUrl: hasWebsite ? websiteUrl.trim() : undefined,
                    countriesOfOperations: parsedCountries.length ? parsedCountries : [countryOfRegistration.trim() || "US"],
                    sourceOfFunds: bizSourceOfFunds.length ? bizSourceOfFunds : ["revenue_from_business_operations"],
                    sourceOfWealth: bizSourceOfWealth.length ? bizSourceOfWealth : ["employment_compensation"],
                    hasSanctionedCountryExposure: hasSanctionedExposure,
                    customersInSanctionedCountries: customersInSanctioned,
                    illegalImmoralDisclosure: illegalImmoralDisclosure.length ? illegalImmoralDisclosure : ["none_of_the_above"],
                    depositLocations,
                    paymentLocations,
                    primaryBusinessActivities: primaryBusinessActivities.trim(),
                    customerDescription: customerDescription.trim(),
                    purposeOfAccount,
                    annualRevenue,
                    expectedDepositVolumeTier,
                    expectedDepositVolumeTierOther: expectedDepositVolumeTier === "other" ? expectedDepositVolumeTierOther.trim() : undefined,
                    expectedPaymentVolumeTier,
                    expectedPaymentVolumeTierOther: expectedPaymentVolumeTier === "other" ? expectedPaymentVolumeTierOther.trim() : undefined,
                    buildingNumber: bizBuildingNumber.trim() || "1",
                    street: bizStreet.trim(),
                    city: bizCity.trim(),
                    state: bizState.trim(),
                    postalCode: bizPostalCode.trim(),
                    country: bizCountry.trim() || countryOfRegistration.trim(),
                    registeredAddress: regSameAsPrincipal
                        ? undefined
                        : { buildingNumber: regBuilding, street: regStreet, city: regCity, state: regState, postalCode: regPostal, country: regCountry },
                    mailingAddress: mailSameAsPrincipal
                        ? undefined
                        : { buildingNumber: mailBuilding, street: mailStreet, city: mailCity, state: mailState, postalCode: mailPostal, country: mailCountry },
                    mobileCountryCode: Number(mobileCountryCode) || 1,
                    mobilePhone: mobilePhone.replace(/\D/g, ""),
                    landlinePhone: landlinePhone.replace(/\D/g, "") || undefined,
                    hasEntity: hasRelatedEntity,
                    relatedEntities: hasRelatedEntity ? relatedEntities : [],
                    signature: signature.trim(),
                },
                primaryIndividual: {
                    firstName: firstName.trim(),
                    middleName: middleName.trim() || undefined,
                    lastName: lastName.trim(),
                    username: username.trim(),
                    gender,
                    motherMaidenName: motherMaidenName.trim() || "NA",
                    dateOfBirth,
                    nationality: nationality.trim(),
                    countryOfBirth: countryOfBirth.trim(),
                    email: email.trim(),
                    mobileCountryCode: Number(mobileCountryCode) || 1,
                    mobilePhone: indMobilePhone.replace(/\D/g, ""),
                    passportNumber: passportNumber.trim() || undefined,
                    countryOfIssuance: countryOfIssuance.trim() || nationality.trim(),
                    taxId: taxId.trim() || undefined,
                    ssn: isUsNationality ? (ssn.replace(/\D/g, "").slice(0, 9) || undefined) : undefined,
                    role,
                    accessType,
                    ownershipPercentage: Number(ownershipPercentage) || 100,
                    isShareHolder,
                    isAuthorizedUser,
                    isControlPerson,
                    isDirector,
                    isAuthorizedContact,
                    isAgentWithAttorneyPower: isAgentWithPoa,
                    sourceOfWealthList: indSourceOfWealth.length ? indSourceOfWealth : ["employment_compensation"],
                    buildingNumber: indBuildingNumber.trim(),
                    street: indStreet.trim(),
                    city: indCity.trim(),
                    state: indState.trim(),
                    postalCode: indPostalCode.trim(),
                    country: indCountry.trim(),
                },
                additionalPeople: additionalPeople
                    .filter((p) => p.fullName.trim())
                    .map((p) => ({
                        fullName: p.fullName.trim(),
                        role: p.role,
                        email: p.email.trim() || undefined,
                        nationality: p.nationality.trim() || undefined,
                        dateOfBirth: p.dateOfBirth || undefined,
                        ownershipPercentage: p.ownershipPercentage ? Number(p.ownershipPercentage) : undefined,
                    })),
            });
            toast.success("Business Plus application details saved! Remember to upload any required documents and complete Identity KYC.");
            onSuccess();
            onClose();
        } catch (err: any) {
            const msg = err?.response?.data?.error || err?.message || "Failed to submit application details.";
            setSubmitError(msg);
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const getInputCls = (field?: string) =>
        `w-full px-3 py-2 border rounded-lg text-sm outline-none transition-colors ${
            field && errors[field]
                ? "border-red-500 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                : "border-gray-200 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
        }`;
    const labelCls = "block text-xs font-medium text-gray-600 mb-1";
    const renderError = (field: string) =>
        errors[field] ? <p className="text-[11px] text-red-600 mt-1">{errors[field]}</p> : null;
    const renderCounter = (val: string, max = 40) => (
        <span className={`text-[10px] float-right ${val.trim().length > max ? "text-red-600 font-bold" : "text-gray-400"}`}>
            {val.trim().length}/{max}
        </span>
    );

    const stepsMeta = [
        { num: 1, label: "Identity", icon: Building2 },
        { num: 2, label: "Contact", icon: MapPin },
        { num: 3, label: "People", icon: Users },
        { num: 4, label: "Activity", icon: Activity },
        { num: 5, label: "Volume & Sign", icon: BarChart3 },
    ] as const;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Business Plus Application Form</h3>
                        <p className="text-xs text-gray-500">
                            Step {step} of 5 — {stepsMeta.find((s) => s.num === step)?.label}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Step Pills */}
                <div className="flex flex-wrap items-center gap-2 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-medium">
                    {stepsMeta.map(({ num, label, icon: Icon }) => (
                        <button
                            key={num}
                            type="button"
                            onClick={() => handleStepClick(num)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors ${
                                step === num
                                    ? "bg-amber-600 text-white"
                                    : num < step
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-white text-gray-600 border border-gray-200"
                            }`}
                        >
                            <Icon className="w-3.5 h-3.5" /> {num}. {label}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
                    {submitError && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                            <div>
                                <p className="font-semibold">Please review the highlighted issue:</p>
                                <p>{submitError}</p>
                            </div>
                        </div>
                    )}

                    {step === 1 && (
                        <div className="space-y-4">
                            <div>
                                <label className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs ${errors.confirmNotFintechMsb ? "bg-red-50 border-red-400 text-red-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
                                    <input
                                        type="checkbox"
                                        checked={confirmNotFintechMsb}
                                        onChange={(e) => { setConfirmNotFintechMsb(e.target.checked); clearError("confirmNotFintechMsb"); }}
                                        className="mt-0.5 rounded"
                                    />
                                    <span>
                                        <strong>Confirm you are not a Fintech or Money Service Business (MSB) company *</strong> — Managed accounts are available to non-financial commercial businesses.
                                    </span>
                                </label>
                                {renderError("confirmNotFintechMsb")}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Business Legal Name * {renderCounter(businessName, 100)}</label>
                                    <input
                                        className={getInputCls("businessName")}
                                        value={businessName}
                                        maxLength={100}
                                        onChange={(e) => { setBusinessName(e.target.value); clearError("businessName"); }}
                                        onBlur={() => setFieldError("businessName", businessName.trim().length >= 2 ? null : "Business legal name must be 2–100 characters.")}
                                    />
                                    {renderError("businessName")}
                                </div>
                                <div>
                                    <label className={labelCls}>Doing Business As (DBA) {renderCounter(doingBusinessAs, 100)}</label>
                                    <input className={getInputCls("doingBusinessAs")} maxLength={100} value={doingBusinessAs} onChange={(e) => { setDoingBusinessAs(e.target.value); clearError("doingBusinessAs"); }} />
                                    {renderError("doingBusinessAs")}
                                </div>
                                <div>
                                    <label className={labelCls}>Entity Type *</label>
                                    <select className={getInputCls()} value={entityType} onChange={(e) => setEntityType(e.target.value)}>
                                        <option value="Limited_Liability_Company">Limited Liability Company (LLC)</option>
                                        <option value="Corporation">Corporation (C-Corp)</option>
                                        <option value="S_Corporation">S Corporation (S-Corp)</option>
                                        <option value="Sole_Proprietorship">Sole Proprietorship</option>
                                        <option value="Partnership">Partnership</option>
                                        <option value="Limited_Partnership">Limited Partnership (LP)</option>
                                        <option value="Limited_Liability_Partnership">Limited Liability Partnership (LLP)</option>
                                        <option value="Cooperative">Cooperative (Co-op)</option>
                                        <option value="Non_Profit_Organisation">Non-Profit Organisation (NPO)</option>
                                        <option value="Benefit_Corporation">Benefit Corporation (B-Corp)</option>
                                        <option value="Trust">Trust</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Industry / NAICS *</label>
                                    <select className={getInputCls()} value={industryType} onChange={(e) => setIndustryType(e.target.value)}>
                                        <option value="wholesale">Wholesale Trade</option>
                                        <option value="retail">Retail Trade</option>
                                        <option value="manufacturing">Manufacturing</option>
                                        <option value="information">Information / Technology</option>
                                        <option value="professional">Professional / Technical Services</option>
                                        <option value="transportation">Transportation &amp; Warehousing</option>
                                        <option value="agriculture">Agriculture &amp; Commodities</option>
                                        <option value="construction">Construction</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Country of Business Registration (2-letter ISO) *</label>
                                    <input
                                        className={getInputCls("countryOfRegistration")}
                                        value={countryOfRegistration}
                                        onChange={(e) => { setCountryOfRegistration(e.target.value); clearError("countryOfRegistration"); }}
                                        onBlur={() => setFieldError("countryOfRegistration", countryOfRegistration.trim().length >= 2 ? null : "Enter a 2-letter ISO country code (e.g. US, NG, GB).")}
                                        placeholder="e.g. US, NG, GB, CA"
                                    />
                                    {renderError("countryOfRegistration")}
                                </div>
                                <div>
                                    <label className={labelCls}>Registration State / Province</label>
                                    <input className={getInputCls()} value={registrationState} onChange={(e) => setRegistrationState(e.target.value)} placeholder="e.g. DE, NY, Lagos" />
                                </div>
                                <div>
                                    <label className={labelCls}>Business Registration Number (2–50 chars) *</label>
                                    <input
                                        className={getInputCls("businessRegistrationNumber")}
                                        maxLength={50}
                                        value={businessRegistrationNumber}
                                        onChange={(e) => { setBusinessRegistrationNumber(e.target.value); clearError("businessRegistrationNumber"); }}
                                        onBlur={() => setFieldError("businessRegistrationNumber", businessRegistrationNumber.trim().length >= 2 ? null : "Registration number must be 2–50 characters.")}
                                    />
                                    {renderError("businessRegistrationNumber")}
                                </div>
                                <div>
                                    <label className={labelCls}>Business Registration Date *</label>
                                    <input
                                        type="date"
                                        className={getInputCls("formationDate")}
                                        value={formationDate}
                                        onChange={(e) => { setFormationDate(e.target.value); clearError("formationDate"); }}
                                        onBlur={() => setFieldError("formationDate", formationDate ? null : "Select the business registration date.")}
                                    />
                                    {renderError("formationDate")}
                                </div>
                                <div>
                                    <label className={labelCls}>Business Tax ID / EIN (2–20 chars) *</label>
                                    <input
                                        className={getInputCls("businessTaxId")}
                                        maxLength={20}
                                        value={businessTaxId}
                                        onChange={(e) => { setBusinessTaxId(e.target.value); clearError("businessTaxId"); }}
                                        onBlur={() => setFieldError("businessTaxId", businessTaxId.trim().length >= 2 ? null : "Business Tax ID / EIN must be 2–20 characters.")}
                                    />
                                    {renderError("businessTaxId")}
                                </div>
                                <div>
                                    <label className={labelCls}>Country(ies) of Operations (comma-separated ISO2) *</label>
                                    <input
                                        className={getInputCls("countriesOfOperations")}
                                        value={countriesOfOperations}
                                        onChange={(e) => { setCountriesOfOperations(e.target.value); clearError("countriesOfOperations"); }}
                                        onBlur={() => setFieldError("countriesOfOperations", countriesOfOperations.trim() ? null : "Enter at least one country code (e.g. US, NG).")}
                                        placeholder="e.g. US, NG, GB"
                                    />
                                    {renderError("countriesOfOperations")}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <div className="p-3 border border-gray-200 rounded-xl space-y-2">
                                    <div className="text-xs font-semibold text-gray-700">Has the company started operations? *</div>
                                    <div className="flex gap-4 text-xs">
                                        <label className="flex items-center gap-1.5"><input type="radio" checked={inOperation} onChange={() => setInOperation(true)} /> Yes</label>
                                        <label className="flex items-center gap-1.5"><input type="radio" checked={!inOperation} onChange={() => setInOperation(false)} /> No</label>
                                    </div>
                                </div>
                                <div className={`p-3 border rounded-xl space-y-2 ${errors.websiteUrl ? "border-red-400" : "border-gray-200"}`}>
                                    <div className="text-xs font-semibold text-gray-700">Does the company have a website? *</div>
                                    <div className="flex items-center gap-4 text-xs">
                                        <label className="flex items-center gap-1.5"><input type="radio" checked={hasWebsite} onChange={() => setHasWebsite(true)} /> Yes</label>
                                        <label className="flex items-center gap-1.5"><input type="radio" checked={!hasWebsite} onChange={() => { setHasWebsite(false); clearError("websiteUrl"); }} /> No</label>
                                        {hasWebsite && (
                                            <input
                                                className={`flex-1 px-2.5 py-1 border rounded text-xs ${errors.websiteUrl ? "border-red-500" : "border-gray-200"}`}
                                                value={websiteUrl}
                                                maxLength={500}
                                                onChange={(e) => { setWebsiteUrl(e.target.value); clearError("websiteUrl"); }}
                                                onBlur={() => setFieldError("websiteUrl", !hasWebsite || /^https?:\/\/.{3,}/i.test(websiteUrl.trim()) ? null : "Must start with http:// or https://")}
                                                placeholder="https://company.com"
                                            />
                                        )}
                                    </div>
                                    {renderError("websiteUrl")}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className={labelCls}>Source of Funds *</label>
                                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs p-2 rounded-xl border ${errors.bizSourceOfFunds ? "border-red-400 bg-red-50/20" : "border-transparent"}`}>
                                    {SOURCE_OF_FUNDS_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer hover:bg-gray-50">
                                            <input type="checkbox" checked={bizSourceOfFunds.includes(opt.value)} onChange={() => { setBizSourceOfFunds((prev) => toggleArrayItem(prev, opt.value)); clearError("bizSourceOfFunds"); }} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {renderError("bizSourceOfFunds")}
                            </div>

                            <div className="space-y-2">
                                <label className={labelCls}>Business Source of Wealth *</label>
                                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs p-2 rounded-xl border ${errors.bizSourceOfWealth ? "border-red-400 bg-red-50/20" : "border-transparent"}`}>
                                    {SOURCE_OF_WEALTH_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer hover:bg-gray-50">
                                            <input type="checkbox" checked={bizSourceOfWealth.includes(opt.value)} onChange={() => { setBizSourceOfWealth((prev) => toggleArrayItem(prev, opt.value)); clearError("bizSourceOfWealth"); }} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {renderError("bizSourceOfWealth")}
                            </div>

                            <div className="p-3 border border-gray-200 rounded-xl flex items-center justify-between gap-4 text-xs">
                                <span className="font-medium text-gray-700">Does the entity conduct business or have investments in sanctioned countries? *</span>
                                <div className="flex gap-4 shrink-0">
                                    <label className="flex items-center gap-1.5"><input type="radio" checked={hasSanctionedExposure} onChange={() => setHasSanctionedExposure(true)} /> Yes</label>
                                    <label className="flex items-center gap-1.5"><input type="radio" checked={!hasSanctionedExposure} onChange={() => setHasSanctionedExposure(false)} /> No</label>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Business Contact Numbers</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Country Code (digits only) *</label>
                                    <input
                                        className={getInputCls("mobileCountryCode")}
                                        value={mobileCountryCode}
                                        onChange={(e) => { setMobileCountryCode(e.target.value); clearError("mobileCountryCode"); }}
                                        onBlur={() => setFieldError("mobileCountryCode", /^\d{1,4}$/.test(mobileCountryCode.trim()) ? null : "Enter digits only (e.g. 1 or 234).")}
                                        placeholder="1 or 234"
                                    />
                                    {renderError("mobileCountryCode")}
                                </div>
                                <div>
                                    <label className={labelCls}>Mobile Phone (7–15 digits) *</label>
                                    <input
                                        className={getInputCls("mobilePhone")}
                                        value={mobilePhone}
                                        onChange={(e) => { setMobilePhone(e.target.value); clearError("mobilePhone"); }}
                                        onBlur={() => {
                                            const d = mobilePhone.replace(/\D/g, "");
                                            setFieldError("mobilePhone", d.length >= 7 && d.length <= 15 ? null : "Enter 7–15 digits.");
                                        }}
                                    />
                                    {renderError("mobilePhone")}
                                </div>
                                <div>
                                    <label className={labelCls}>Landline (optional)</label>
                                    <input className={getInputCls()} value={landlinePhone} onChange={(e) => setLandlinePhone(e.target.value)} />
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Principal Place of Business *</h4>
                                <span className="text-[11px] text-gray-400">FV Bank limit: max 40 chars per address field</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Building / Unit {renderCounter(bizBuildingNumber, 40)}</label>
                                    <input
                                        className={getInputCls("bizBuildingNumber")}
                                        value={bizBuildingNumber}
                                        onChange={(e) => { setBizBuildingNumber(e.target.value); clearError("bizBuildingNumber"); }}
                                        onBlur={() => setFieldError("bizBuildingNumber", bizBuildingNumber.trim().length <= 40 ? null : "Building/Unit must be 40 characters or fewer.")}
                                        placeholder="100"
                                    />
                                    {renderError("bizBuildingNumber")}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelCls}>Street * {renderCounter(bizStreet, 40)}</label>
                                    <input
                                        className={getInputCls("bizStreet")}
                                        value={bizStreet}
                                        onChange={(e) => { setBizStreet(e.target.value); clearError("bizStreet"); }}
                                        onBlur={() => setFieldError("bizStreet", validateAddressField(bizStreet, "Street", 2, 40))}
                                    />
                                    {renderError("bizStreet")}
                                </div>
                                <div>
                                    <label className={labelCls}>City (2–40 chars) * {renderCounter(bizCity, 40)}</label>
                                    <input
                                        className={getInputCls("bizCity")}
                                        value={bizCity}
                                        onChange={(e) => { setBizCity(e.target.value); clearError("bizCity"); }}
                                        onBlur={() => setFieldError("bizCity", validateAddressField(bizCity, "City", 2, 40))}
                                    />
                                    {renderError("bizCity")}
                                </div>
                                <div>
                                    <label className={labelCls}>State / Province (2–40 chars) * {renderCounter(bizState, 40)}</label>
                                    <input
                                        className={getInputCls("bizState")}
                                        value={bizState}
                                        onChange={(e) => { setBizState(e.target.value); clearError("bizState"); }}
                                        onBlur={() => setFieldError("bizState", validateAddressField(bizState, "State / Province", 2, 40))}
                                    />
                                    {renderError("bizState")}
                                </div>
                                <div>
                                    <label className={labelCls}>Postal Code *</label>
                                    <input
                                        className={getInputCls("bizPostalCode")}
                                        value={bizPostalCode}
                                        onChange={(e) => { setBizPostalCode(e.target.value); clearError("bizPostalCode"); }}
                                        onBlur={() => setFieldError("bizPostalCode", bizPostalCode.trim() ? null : "Postal / ZIP code is required.")}
                                    />
                                    {renderError("bizPostalCode")}
                                </div>
                                <div>
                                    <label className={labelCls}>Country (2-letter ISO) *</label>
                                    <input
                                        className={getInputCls("bizCountry")}
                                        value={bizCountry}
                                        onChange={(e) => { setBizCountry(e.target.value); clearError("bizCountry"); }}
                                        onBlur={() => setFieldError("bizCountry", bizCountry.trim().length >= 2 ? null : "Enter a 2-letter ISO code (e.g. US, NG).")}
                                    />
                                    {renderError("bizCountry")}
                                </div>
                            </div>

                            <div className="pt-2 border-t border-gray-100 space-y-2">
                                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                                    <input type="checkbox" checked={regSameAsPrincipal} onChange={(e) => setRegSameAsPrincipal(e.target.checked)} />
                                    Registered Address of Business is the same as Principal Place of Business
                                </label>
                                {!regSameAsPrincipal && (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-gray-50 rounded-xl">
                                        <div>
                                            <input className={getInputCls("regBuilding")} placeholder="Building (max 40)" value={regBuilding} onChange={(e) => { setRegBuilding(e.target.value); clearError("regBuilding"); }} />
                                            {renderError("regBuilding")}
                                        </div>
                                        <div className="sm:col-span-2">
                                            <input className={getInputCls("regStreet")} placeholder="Street * (max 40)" value={regStreet} onChange={(e) => { setRegStreet(e.target.value); clearError("regStreet"); }} />
                                            {renderError("regStreet")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("regCity")} placeholder="City * (2–40)" value={regCity} onChange={(e) => { setRegCity(e.target.value); clearError("regCity"); }} />
                                            {renderError("regCity")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("regState")} placeholder="State * (2–40)" value={regState} onChange={(e) => { setRegState(e.target.value); clearError("regState"); }} />
                                            {renderError("regState")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("regPostal")} placeholder="Postal Code *" value={regPostal} onChange={(e) => { setRegPostal(e.target.value); clearError("regPostal"); }} />
                                            {renderError("regPostal")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("regCountry")} placeholder="Country (ISO2) *" value={regCountry} onChange={(e) => { setRegCountry(e.target.value); clearError("regCountry"); }} />
                                            {renderError("regCountry")}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="pt-2 border-t border-gray-100 space-y-2">
                                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                                    <input type="checkbox" checked={mailSameAsPrincipal} onChange={(e) => setMailSameAsPrincipal(e.target.checked)} />
                                    Mailing Address of Business is the same as Principal Place of Business
                                </label>
                                {!mailSameAsPrincipal && (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-gray-50 rounded-xl">
                                        <div>
                                            <input className={getInputCls("mailBuilding")} placeholder="Building (max 40)" value={mailBuilding} onChange={(e) => { setMailBuilding(e.target.value); clearError("mailBuilding"); }} />
                                            {renderError("mailBuilding")}
                                        </div>
                                        <div className="sm:col-span-2">
                                            <input className={getInputCls("mailStreet")} placeholder="Street * (max 40)" value={mailStreet} onChange={(e) => { setMailStreet(e.target.value); clearError("mailStreet"); }} />
                                            {renderError("mailStreet")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("mailCity")} placeholder="City * (2–40)" value={mailCity} onChange={(e) => { setMailCity(e.target.value); clearError("mailCity"); }} />
                                            {renderError("mailCity")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("mailState")} placeholder="State * (2–40)" value={mailState} onChange={(e) => { setMailState(e.target.value); clearError("mailState"); }} />
                                            {renderError("mailState")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("mailPostal")} placeholder="Postal Code *" value={mailPostal} onChange={(e) => { setMailPostal(e.target.value); clearError("mailPostal"); }} />
                                            {renderError("mailPostal")}
                                        </div>
                                        <div>
                                            <input className={getInputCls("mailCountry")} placeholder="Country (ISO2) *" value={mailCountry} onChange={(e) => { setMailCountry(e.target.value); clearError("mailCountry"); }} />
                                            {renderError("mailCountry")}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Primary Contact / Owner / Control Prong</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>First Name (2–50 chars) *</label>
                                    <input className={getInputCls("firstName")} maxLength={50} value={firstName} onChange={(e) => { setFirstName(e.target.value); clearError("firstName"); }} onBlur={() => setFieldError("firstName", firstName.trim().length >= 2 ? null : "First name must be 2–50 characters.")} />
                                    {renderError("firstName")}
                                </div>
                                <div>
                                    <label className={labelCls}>Middle Name</label>
                                    <input className={getInputCls("middleName")} maxLength={50} value={middleName} onChange={(e) => { setMiddleName(e.target.value); clearError("middleName"); }} />
                                    {renderError("middleName")}
                                </div>
                                <div>
                                    <label className={labelCls}>Last Name (2–50 chars) *</label>
                                    <input className={getInputCls("lastName")} maxLength={50} value={lastName} onChange={(e) => { setLastName(e.target.value); clearError("lastName"); }} onBlur={() => setFieldError("lastName", lastName.trim().length >= 2 ? null : "Last name must be 2–50 characters.")} />
                                    {renderError("lastName")}
                                </div>
                                <div>
                                    <label className={labelCls}>Username (min 3 chars) *</label>
                                    <input className={getInputCls("username")} value={username} onChange={(e) => { setUsername(e.target.value); clearError("username"); }} onBlur={() => setFieldError("username", username.trim().length >= 3 ? null : "Username must be at least 3 characters.")} />
                                    {renderError("username")}
                                </div>
                                <div>
                                    <label className={labelCls}>Email *</label>
                                    <input type="email" className={getInputCls("email")} value={email} onChange={(e) => { setEmail(e.target.value); clearError("email"); }} onBlur={() => setFieldError("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : "Enter a valid email address.")} />
                                    {renderError("email")}
                                </div>
                                <div>
                                    <label className={labelCls}>Mobile Phone (7–15 digits) *</label>
                                    <input className={getInputCls("indMobilePhone")} value={indMobilePhone} onChange={(e) => { setIndMobilePhone(e.target.value); clearError("indMobilePhone"); }} onBlur={() => {
                                        const d = indMobilePhone.replace(/\D/g, "");
                                        setFieldError("indMobilePhone", d.length >= 7 && d.length <= 15 ? null : "Enter 7–15 digits.");
                                    }} />
                                    {renderError("indMobilePhone")}
                                </div>
                                <div>
                                    <label className={labelCls}>Date of Birth *</label>
                                    <input type="date" className={getInputCls("dateOfBirth")} value={dateOfBirth} onChange={(e) => { setDateOfBirth(e.target.value); clearError("dateOfBirth"); }} onBlur={() => setFieldError("dateOfBirth", dateOfBirth ? null : "Date of birth is required.")} />
                                    {renderError("dateOfBirth")}
                                </div>
                                <div>
                                    <label className={labelCls}>Gender *</label>
                                    <select className={getInputCls()} value={gender} onChange={(e) => setGender(e.target.value as any)}>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="Gender_X">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Mother&apos;s Maiden Name *</label>
                                    <input className={getInputCls("motherMaidenName")} value={motherMaidenName} onChange={(e) => { setMotherMaidenName(e.target.value); clearError("motherMaidenName"); }} onBlur={() => setFieldError("motherMaidenName", motherMaidenName.trim() ? null : "Mother's maiden name is required.")} placeholder="Required for KYC" />
                                    {renderError("motherMaidenName")}
                                </div>
                                <div>
                                    <label className={labelCls}>Nationality (2-letter ISO) *</label>
                                    <input className={getInputCls("nationality")} value={nationality} onChange={(e) => { setNationality(e.target.value); clearError("nationality"); }} onBlur={() => setFieldError("nationality", nationality.trim().length >= 2 ? null : "Enter a 2-letter ISO code (e.g. NG, US).")} />
                                    {renderError("nationality")}
                                </div>
                                <div>
                                    <label className={labelCls}>Country of Birth (2-letter ISO) *</label>
                                    <input className={getInputCls("countryOfBirth")} value={countryOfBirth} onChange={(e) => { setCountryOfBirth(e.target.value); clearError("countryOfBirth"); }} onBlur={() => setFieldError("countryOfBirth", countryOfBirth.trim().length >= 2 ? null : "Enter a 2-letter ISO code (e.g. NG, US).")} />
                                    {renderError("countryOfBirth")}
                                </div>
                                <div>
                                    <label className={labelCls}>Passport / ID Number (optional, alphanumeric)</label>
                                    <input className={getInputCls()} value={passportNumber} onChange={(e) => setPassportNumber(e.target.value)} placeholder="e.g. A12345678" />
                                </div>
                                <div>
                                    <label className={labelCls}>Country of ID Issuance (2-letter ISO)</label>
                                    <input className={getInputCls()} value={countryOfIssuance} onChange={(e) => setCountryOfIssuance(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Role *</label>
                                    <select className={getInputCls()} value={role} onChange={(e) => setRole(e.target.value)}>
                                        <option value="ceo">CEO</option>
                                        <option value="cfo">CFO</option>
                                        <option value="coo">COO</option>
                                        <option value="president">President</option>
                                        <option value="vice_president">Vice President</option>
                                        <option value="partner">Partner</option>
                                        <option value="manager">Manager</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Account Access Type *</label>
                                    <select className={getInputCls()} value={accessType} onChange={(e) => setAccessType(e.target.value)}>
                                        <option value="NoGroup">Power User (Full Access)</option>
                                        <option value="StdApprover">Approver</option>
                                        <option value="StdBasic">Basic User</option>
                                        <option value="StdViewer">Viewer</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Ownership %</label>
                                    <input type="number" min="0" max="100" className={getInputCls()} value={ownershipPercentage} onChange={(e) => setOwnershipPercentage(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Personal Tax ID / NIN / BVN (1–20 chars) *</label>
                                    <input
                                        className={getInputCls("taxId")}
                                        maxLength={20}
                                        value={taxId}
                                        onChange={(e) => { setTaxId(e.target.value); clearError("taxId"); }}
                                        onBlur={() => setFieldError("taxId", taxId.trim() ? null : "Personal Tax ID / NIN / BVN is required by FV Bank.")}
                                        placeholder="e.g. TIN, NIN, or BVN"
                                    />
                                    {renderError("taxId")}
                                </div>
                                {isUsNationality && (
                                    <div>
                                        <label className={labelCls}>SSN (9 digits, US Citizens) *</label>
                                        <input
                                            className={getInputCls("ssn")}
                                            value={ssn}
                                            onChange={(e) => { setSsn(e.target.value); clearError("ssn"); }}
                                            onBlur={() => setFieldError("ssn", ssn.replace(/\D/g, "").length === 9 ? null : "Enter 9 digits (no hyphens).")}
                                            placeholder="123456789"
                                            maxLength={11}
                                        />
                                        {renderError("ssn")}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs pt-1">
                                <label className="flex items-center gap-2"><input type="checkbox" checked={isShareHolder} onChange={(e) => setIsShareHolder(e.target.checked)} /> Shareholder</label>
                                <label className="flex items-center gap-2"><input type="checkbox" checked={isAuthorizedUser} onChange={(e) => setIsAuthorizedUser(e.target.checked)} /> Authorized User</label>
                                <label className="flex items-center gap-2"><input type="checkbox" checked={isControlPerson} onChange={(e) => setIsControlPerson(e.target.checked)} /> Control Prong</label>
                                <label className="flex items-center gap-2"><input type="checkbox" checked={isDirector} onChange={(e) => setIsDirector(e.target.checked)} /> Director / Signatory</label>
                                <label className="flex items-center gap-2"><input type="checkbox" checked={isAuthorizedContact} onChange={(e) => setIsAuthorizedContact(e.target.checked)} /> Authorized Contact</label>
                                <label className="flex items-center gap-2"><input type="checkbox" checked={isAgentWithPoa} onChange={(e) => setIsAgentWithPoa(e.target.checked)} /> Power of Attorney</label>
                            </div>

                            <div className="space-y-1.5">
                                <label className={labelCls}>Primary Contact Source(s) of Wealth *</label>
                                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs p-2 rounded-xl border ${errors.indSourceOfWealth ? "border-red-400 bg-red-50/20" : "border-transparent"}`}>
                                    {SOURCE_OF_WEALTH_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={indSourceOfWealth.includes(opt.value)} onChange={() => { setIndSourceOfWealth((prev) => toggleArrayItem(prev, opt.value)); clearError("indSourceOfWealth"); }} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {renderError("indSourceOfWealth")}
                            </div>

                            <div className="flex items-center justify-between pt-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Residential Address *</h4>
                                <span className="text-[11px] text-gray-400">Max 40 chars per field</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Building / Apt * {renderCounter(indBuildingNumber, 40)}</label>
                                    <input className={getInputCls("indBuildingNumber")} placeholder="e.g. Apt 4B" value={indBuildingNumber} onChange={(e) => { setIndBuildingNumber(e.target.value); clearError("indBuildingNumber"); }} onBlur={() => setFieldError("indBuildingNumber", validateAddressField(indBuildingNumber, "Building / Apt", 1, 40))} />
                                    {renderError("indBuildingNumber")}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelCls}>Street Address * {renderCounter(indStreet, 40)}</label>
                                    <input className={getInputCls("indStreet")} placeholder="Max 40 chars" value={indStreet} onChange={(e) => { setIndStreet(e.target.value); clearError("indStreet"); }} onBlur={() => setFieldError("indStreet", validateAddressField(indStreet, "Residential street", 2, 40))} />
                                    {renderError("indStreet")}
                                </div>
                                <div>
                                    <label className={labelCls}>City (2–40 chars) * {renderCounter(indCity, 40)}</label>
                                    <input className={getInputCls("indCity")} value={indCity} onChange={(e) => { setIndCity(e.target.value); clearError("indCity"); }} onBlur={() => setFieldError("indCity", validateAddressField(indCity, "City", 2, 40))} />
                                    {renderError("indCity")}
                                </div>
                                <div>
                                    <label className={labelCls}>State (2–40 chars) * {renderCounter(indState, 40)}</label>
                                    <input className={getInputCls("indState")} value={indState} onChange={(e) => { setIndState(e.target.value); clearError("indState"); }} onBlur={() => setFieldError("indState", validateAddressField(indState, "State", 2, 40))} />
                                    {renderError("indState")}
                                </div>
                                <div>
                                    <label className={labelCls}>Postal Code *</label>
                                    <input className={getInputCls("indPostalCode")} value={indPostalCode} onChange={(e) => { setIndPostalCode(e.target.value); clearError("indPostalCode"); }} onBlur={() => setFieldError("indPostalCode", indPostalCode.trim() ? null : "Postal code is required.")} />
                                    {renderError("indPostalCode")}
                                </div>
                                <div>
                                    <label className={labelCls}>Country (2-letter ISO) *</label>
                                    <input className={getInputCls("indCountry")} value={indCountry} onChange={(e) => { setIndCountry(e.target.value); clearError("indCountry"); }} onBlur={() => setFieldError("indCountry", indCountry.trim().length >= 2 ? null : "Enter a 2-letter ISO code.")} />
                                    {renderError("indCountry")}
                                </div>
                            </div>

                            {/* Additional Directors / Beneficial Owners */}
                            <div className="pt-3 border-t border-gray-100 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-gray-700">Additional Directors / Shareholders (25%+) / Control Prongs</span>
                                    <button
                                        type="button"
                                        onClick={() => setAdditionalPeople((p) => [...p, { fullName: "", role: "UBO", email: "", nationality: countryOfRegistration, dateOfBirth: "", ownershipPercentage: "25" }])}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100"
                                    >
                                        <Plus className="w-3.5 h-3.5" /> Add Person
                                    </button>
                                </div>
                                {additionalPeople.map((person, idx) => (
                                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-6 gap-2 p-2.5 bg-gray-50 rounded-xl items-center">
                                        <input className={`${getInputCls()} sm:col-span-2`} placeholder="Full Name" value={person.fullName} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, fullName: e.target.value } : item))} />
                                        <select className={getInputCls()} value={person.role} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, role: e.target.value as any } : item))}>
                                            <option value="UBO">Beneficial Owner</option>
                                            <option value="DIRECTOR">Director</option>
                                            <option value="AUTHORIZED_SIGNATORY">Authorized User</option>
                                        </select>
                                        <input className={getInputCls()} placeholder="Email" value={person.email} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, email: e.target.value } : item))} />
                                        <input className={getInputCls()} placeholder="% Own" value={person.ownershipPercentage} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, ownershipPercentage: e.target.value } : item))} />
                                        <button type="button" onClick={() => setAdditionalPeople((prev) => prev.filter((_, i) => i !== idx))} className="p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-end">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* Related Entities */}
                            <div className="pt-2 border-t border-gray-100 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-semibold text-gray-700">Does your organization have any parent, subsidiary, or affiliate?</span>
                                    <div className="flex gap-3">
                                        <label className="flex items-center gap-1"><input type="radio" checked={hasRelatedEntity} onChange={() => { setHasRelatedEntity(true); if (relatedEntities.length === 0) setRelatedEntities([{ relationship: "subsidiary", name: "", countryOfIncorporation: "US", website: "", natureOfBusiness: "", yearOfIncorporation: "2020" }]); }} /> Yes</label>
                                        <label className="flex items-center gap-1"><input type="radio" checked={!hasRelatedEntity} onChange={() => setHasRelatedEntity(false)} /> No</label>
                                    </div>
                                </div>
                                {hasRelatedEntity && relatedEntities.map((ent, idx) => (
                                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-gray-50 rounded-xl">
                                        <select className={getInputCls()} value={ent.relationship} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, relationship: e.target.value as any } : item))}>
                                            <option value="subsidiary">Subsidiary</option>
                                            <option value="affiliate">Affiliate</option>
                                            <option value="shareholder">Corporate Shareholder</option>
                                        </select>
                                        <input className={getInputCls()} placeholder="Entity Name" value={ent.name} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, name: e.target.value } : item))} />
                                        <input className={getInputCls()} placeholder="Country (ISO2)" value={ent.countryOfIncorporation} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, countryOfIncorporation: e.target.value } : item))} />
                                        <input className={getInputCls()} placeholder="Website" value={ent.website} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, website: e.target.value } : item))} />
                                        <input className={getInputCls()} placeholder="Nature of Business" value={ent.natureOfBusiness} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, natureOfBusiness: e.target.value } : item))} />
                                        <input className={getInputCls()} placeholder="Year of Inc." value={ent.yearOfIncorporation} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, yearOfIncorporation: e.target.value } : item))} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-4">
                            <div>
                                <label className={labelCls}>Describe in detail your company&apos;s current primary business activities *</label>
                                <textarea
                                    className={getInputCls("primaryBusinessActivities")}
                                    rows={3}
                                    value={primaryBusinessActivities}
                                    onChange={(e) => { setPrimaryBusinessActivities(e.target.value); clearError("primaryBusinessActivities"); }}
                                    onBlur={() => setFieldError("primaryBusinessActivities", primaryBusinessActivities.trim().length >= 10 ? null : "Describe your primary business activities (at least 10 characters).")}
                                />
                                {renderError("primaryBusinessActivities")}
                            </div>
                            <div>
                                <label className={labelCls}>Describe who your customers are *</label>
                                <textarea
                                    className={getInputCls("customerDescription")}
                                    rows={2}
                                    value={customerDescription}
                                    onChange={(e) => { setCustomerDescription(e.target.value); clearError("customerDescription"); }}
                                    onBlur={() => setFieldError("customerDescription", customerDescription.trim().length >= 5 ? null : "Describe who your customers are (at least 5 characters).")}
                                />
                                {renderError("customerDescription")}
                            </div>

                            <div className="space-y-1.5">
                                <label className={labelCls}>Is your business involved in any of the following? *</label>
                                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs p-2 rounded-xl border ${errors.illegalImmoralDisclosure ? "border-red-400 bg-red-50/20" : "border-transparent"}`}>
                                    {PROHIBITED_INDUSTRY_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={illegalImmoralDisclosure.includes(opt.value)} onChange={() => { setIllegalImmoralDisclosure((prev) => toggleArrayItem(prev, opt.value)); clearError("illegalImmoralDisclosure"); }} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {renderError("illegalImmoralDisclosure")}
                            </div>

                            <div className="space-y-1.5">
                                <label className={labelCls}>Locations you intend on receiving deposits from *</label>
                                <div className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs p-2 rounded-xl border ${errors.depositLocations ? "border-red-400 bg-red-50/20" : "border-transparent"}`}>
                                    {REGION_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-1.5 p-1.5 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={depositLocations.includes(opt.value)} onChange={() => { setDepositLocations((prev) => toggleArrayItem(prev, opt.value)); clearError("depositLocations"); }} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {renderError("depositLocations")}
                            </div>

                            <div className="space-y-1.5">
                                <label className={labelCls}>Locations you intend on making payments to *</label>
                                <div className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs p-2 rounded-xl border ${errors.paymentLocations ? "border-red-400 bg-red-50/20" : "border-transparent"}`}>
                                    {REGION_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-1.5 p-1.5 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={paymentLocations.includes(opt.value)} onChange={() => { setPaymentLocations((prev) => toggleArrayItem(prev, opt.value)); clearError("paymentLocations"); }} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {renderError("paymentLocations")}
                            </div>

                            <div className="p-3 border border-gray-200 rounded-xl flex items-center justify-between gap-4 text-xs">
                                <span className="font-medium text-gray-700">Do you have customers in sanctioned / high-risk countries? *</span>
                                <div className="flex gap-4 shrink-0">
                                    <label className="flex items-center gap-1.5"><input type="radio" checked={customersInSanctioned} onChange={() => setCustomersInSanctioned(true)} /> Yes</label>
                                    <label className="flex items-center gap-1.5"><input type="radio" checked={!customersInSanctioned} onChange={() => setCustomersInSanctioned(false)} /> No</label>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 5 && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Expected Deposit Volume Tier *</label>
                                    <select className={getInputCls()} value={expectedDepositVolumeTier} onChange={(e) => { setExpectedDepositVolumeTier(e.target.value); clearError("expectedDepositVolumeTierOther"); }}>
                                        <option value="low">Low (&lt; $100k/mo)</option>
                                        <option value="medium">Medium ($100k - $1M/mo)</option>
                                        <option value="other">Other (Specify)</option>
                                    </select>
                                </div>
                                {expectedDepositVolumeTier === "other" && (
                                    <div>
                                        <label className={labelCls}>Expected Deposit Volume (Specify) *</label>
                                        <input className={getInputCls("expectedDepositVolumeTierOther")} value={expectedDepositVolumeTierOther} onChange={(e) => { setExpectedDepositVolumeTierOther(e.target.value); clearError("expectedDepositVolumeTierOther"); }} placeholder="e.g. $1M - $5M/mo" />
                                        {renderError("expectedDepositVolumeTierOther")}
                                    </div>
                                )}
                                <div>
                                    <label className={labelCls}>Expected Payment Volume Tier *</label>
                                    <select className={getInputCls()} value={expectedPaymentVolumeTier} onChange={(e) => { setExpectedPaymentVolumeTier(e.target.value); clearError("expectedPaymentVolumeTierOther"); }}>
                                        <option value="low">Low (&lt; $100k/mo)</option>
                                        <option value="medium">Medium ($100k - $1M/mo)</option>
                                        <option value="other">Other (Specify)</option>
                                    </select>
                                </div>
                                {expectedPaymentVolumeTier === "other" && (
                                    <div>
                                        <label className={labelCls}>Expected Payment Volume (Specify) *</label>
                                        <input className={getInputCls("expectedPaymentVolumeTierOther")} value={expectedPaymentVolumeTierOther} onChange={(e) => { setExpectedPaymentVolumeTierOther(e.target.value); clearError("expectedPaymentVolumeTierOther"); }} placeholder="e.g. $1M - $5M/mo" />
                                        {renderError("expectedPaymentVolumeTierOther")}
                                    </div>
                                )}
                                <div>
                                    <label className={labelCls}>Business Purpose of Account *</label>
                                    <select className={getInputCls()} value={purposeOfAccount} onChange={(e) => setPurposeOfAccount(e.target.value)}>
                                        <option value="operational">Operational / Treasury</option>
                                        <option value="payment_processing">Payment Processing</option>
                                        <option value="payroll">Payroll</option>
                                        <option value="investments">Investments</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Annual Revenue *</label>
                                    <select className={getInputCls()} value={annualRevenue} onChange={(e) => setAnnualRevenue(e.target.value)}>
                                        <option value="nil">Newly Formed ($0)</option>
                                        <option value="tier1">Under $1M</option>
                                        <option value="tier2">$1M - $10M</option>
                                        <option value="tier3">$10M - $50M</option>
                                        <option value="tier4">Over $50M</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-gray-100 space-y-3">
                                <div>
                                    <label className={`flex items-start gap-2 text-xs p-2.5 rounded-xl border ${errors.agreed ? "border-red-400 bg-red-50 text-red-800" : "border-transparent text-gray-700"}`}>
                                        <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); clearError("agreed"); }} className="mt-0.5 rounded" />
                                        <span>
                                            I certify that all information provided in this Business Plus application is true, complete, and accurate, and I accept the Terms &amp; Conditions and Declaration Agreement.
                                        </span>
                                    </label>
                                    {renderError("agreed")}
                                </div>
                                <div>
                                    <label className={labelCls}>Authorized Electronic Signature (Full Name) *</label>
                                    <input
                                        className={getInputCls("signature")}
                                        value={signature}
                                        onChange={(e) => { setSignature(e.target.value); clearError("signature"); }}
                                        onBlur={() => setFieldError("signature", signature.trim().length >= 2 ? null : "Enter your full name as an electronic signature.")}
                                    />
                                    {renderError("signature")}
                                </div>
                            </div>
                        </div>
                    )}
                </form>

                <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50">
                    {step > 1 ? (
                        <button type="button" onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)} className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
                            Back
                        </button>
                    ) : (
                        <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-700">
                            Cancel
                        </button>
                    )}

                    {step < 5 ? (
                        <button type="button" onClick={validateAndNext} className="px-5 py-2 text-xs font-bold text-white bg-amber-600 rounded-lg hover:bg-amber-700">
                            Continue →
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={submitting}
                            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                        >
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                            {submitting ? "Submitting..." : "Submit Application Form"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
