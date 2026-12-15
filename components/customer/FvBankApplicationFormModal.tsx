"use client";

import React, { useState, useEffect } from "react";
import {
    X, Building2, MapPin, Users, Activity, BarChart3,
    Loader2, CheckCircle2, Plus, Trash2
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
    relationship: "Subsidiary" | "Affiliate" | "Shareholder";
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
    { value: "investor_capital", label: "Investor / Venture Capital" },
    { value: "loans_financing", label: "Loans / Credit Facilities" },
];

const SOURCE_OF_WEALTH_OPTIONS = [
    { value: "employment_compensation", label: "Employment compensation (salaries, bonuses)" },
    { value: "proceeds_from_real_estate_or_assets", label: "Sale of real estate / personal assets" },
    { value: "inheritance", label: "Inheritance" },
    { value: "investments", label: "Investments (Equities, Crypto)" },
    { value: "bank_loan", label: "Bank / Business Loan" },
    { value: "gifts_from_family", label: "Gifts from family members" },
];

const PROHIBITED_INDUSTRY_OPTIONS = [
    { value: "marijuana_cannabis", label: "Marijuana or Cannabis" },
    { value: "gambling", label: "Gambling" },
    { value: "cash_transactions", label: "Cash transactions" },
    { value: "guns_arms_ammunition", label: "Guns, Arms or Ammunition" },
    { value: "adult_content", label: "Adult content or Pornography" },
    { value: "precious_metals", label: "Precious Metals" },
    { value: "none_of_the_above", label: "None of the Above" },
];

const REGION_OPTIONS = [
    { value: "usa", label: "USA" },
    { value: "canada", label: "Canada" },
    { value: "europe", label: "Europe" },
    { value: "asia_excluding_china", label: "Asia (Excluding China)" },
    { value: "china", label: "China" },
    { value: "africa", label: "Africa" },
    { value: "middle_east", label: "Middle East" },
    { value: "south_america", label: "South America" },
    { value: "central_america", label: "Central America" },
    { value: "caribbean", label: "Caribbean" },
    { value: "oceania", label: "Oceania" },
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
    const [bizStreet, setBizStreet] = useState(organization.businessAddress || "");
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

    // Step 3: People & Ownership (Primary Contact + Additional People + Related Entities)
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
    const [role, setRole] = useState("ceo");
    const [accessType, setAccessType] = useState("PowerUser");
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
    const [expectedPaymentVolumeTier, setExpectedPaymentVolumeTier] = useState("low");
    const [purposeOfAccount, setPurposeOfAccount] = useState("operational");
    const [annualRevenue, setAnnualRevenue] = useState("tier2");
    const [signature, setSignature] = useState("");
    const [agreed, setAgreed] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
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

    const validateAndNext = () => {
        if (step === 1) {
            if (!confirmNotFintechMsb) {
                toast.error("Please confirm your business is not a Fintech or Money Service Business.");
                return;
            }
            if (!businessName.trim() || !countryOfRegistration.trim()) {
                toast.error("Business Legal Name and Country of Registration are required.");
                return;
            }
            if (hasWebsite && !websiteUrl.trim()) {
                toast.error("Please enter your company website URL.");
                return;
            }
        } else if (step === 2) {
            if (!mobilePhone.trim() || !bizStreet.trim() || !bizCity.trim() || !bizState.trim() || !bizPostalCode.trim()) {
                toast.error("Please complete Mobile Phone and Principal Place of Business address.");
                return;
            }
        } else if (step === 3) {
            if (!firstName.trim() || !lastName.trim() || !username.trim() || !email.trim() || !dateOfBirth || !indMobilePhone.trim()) {
                toast.error("Please fill in First Name, Last Name, Username, Email, Date of Birth, and Mobile Phone.");
                return;
            }
            if (!indBuildingNumber.trim() || !indStreet.trim() || !indCity.trim() || !indState.trim() || !indPostalCode.trim() || !indCountry.trim()) {
                toast.error("Please complete the Primary Contact residential address.");
                return;
            }
        } else if (step === 4) {
            if (!primaryBusinessActivities.trim() || !customerDescription.trim()) {
                toast.error("Please describe both your primary business activities and who your customers are.");
                return;
            }
            if (depositLocations.length === 0 || paymentLocations.length === 0) {
                toast.error("Select at least one Deposit Location and one Payment Location.");
                return;
            }
        }
        setStep((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!agreed || !signature.trim()) {
            toast.error("Please accept the declaration and enter your electronic signature.");
            return;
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
                    expectedPaymentVolumeTier,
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
                    mobilePhone: mobilePhone.trim(),
                    landlinePhone: landlinePhone.trim() || undefined,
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
                    mobilePhone: indMobilePhone.trim(),
                    passportNumber: passportNumber.trim() || undefined,
                    countryOfIssuance: countryOfIssuance.trim() || nationality.trim(),
                    taxId: taxId.trim() || undefined,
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
            toast.error(err?.response?.data?.error || err?.message || "Failed to submit application details.");
        } finally {
            setSubmitting(false);
        }
    };

    const inputCls = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none";
    const labelCls = "block text-xs font-medium text-gray-600 mb-1";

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
                            onClick={() => setStep(num)}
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
                    {step === 1 && (
                        <div className="space-y-4">
                            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                                <input
                                    type="checkbox"
                                    checked={confirmNotFintechMsb}
                                    onChange={(e) => setConfirmNotFintechMsb(e.target.checked)}
                                    className="mt-0.5 rounded"
                                />
                                <span>
                                    <strong>Confirm you are not a Fintech or Money Service Business (MSB) company *</strong> — Managed accounts are available to non-financial commercial businesses.
                                </span>
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Business Legal Name *</label>
                                    <input className={inputCls} value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Doing Business As (DBA)</label>
                                    <input className={inputCls} value={doingBusinessAs} onChange={(e) => setDoingBusinessAs(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Entity Type *</label>
                                    <select className={inputCls} value={entityType} onChange={(e) => setEntityType(e.target.value)}>
                                        <option value="Limited_Liability_Company">Limited Liability Company (LLC)</option>
                                        <option value="Corporation">Corporation (C-Corp)</option>
                                        <option value="S_Corporation">S Corporation (S-Corp)</option>
                                        <option value="Sole_Proprietorship">Sole Proprietorship</option>
                                        <option value="Partnership">Partnership</option>
                                        <option value="Limited_Partnership">Limited Partnership (LP)</option>
                                        <option value="Limited_Liability_Partnership">Limited Liability Partnership (LLP)</option>
                                        <option value="Non_Profit_Organisation">Non-Profit Organisation (NPO)</option>
                                        <option value="Benefit_Corporation">Benefit Corporation (B-Corp)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Industry / NAICS *</label>
                                    <select className={inputCls} value={industryType} onChange={(e) => setIndustryType(e.target.value)}>
                                        <option value="wholesale">Wholesale Trade</option>
                                        <option value="retail">Retail Trade</option>
                                        <option value="manufacturing">Manufacturing</option>
                                        <option value="information">Information / Technology</option>
                                        <option value="professional">Professional / Technical Services</option>
                                        <option value="transportation">Transportation & Warehousing</option>
                                        <option value="agriculture">Agriculture & Commodities</option>
                                        <option value="construction">Construction</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Country of Business Registration (ISO2) *</label>
                                    <input className={inputCls} value={countryOfRegistration} onChange={(e) => setCountryOfRegistration(e.target.value)} placeholder="US, NG, GB, CA..." />
                                </div>
                                <div>
                                    <label className={labelCls}>Registration State / Province</label>
                                    <input className={inputCls} value={registrationState} onChange={(e) => setRegistrationState(e.target.value)} placeholder="DE, NY, Lagos..." />
                                </div>
                                <div>
                                    <label className={labelCls}>Business Registration Number *</label>
                                    <input className={inputCls} value={businessRegistrationNumber} onChange={(e) => setBusinessRegistrationNumber(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Business Registration Date *</label>
                                    <input type="date" className={inputCls} value={formationDate} onChange={(e) => setFormationDate(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Business Tax ID / EIN *</label>
                                    <input className={inputCls} value={businessTaxId} onChange={(e) => setBusinessTaxId(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Country(ies) of Operations (comma-separated ISO2) *</label>
                                    <input className={inputCls} value={countriesOfOperations} onChange={(e) => setCountriesOfOperations(e.target.value)} placeholder="US, NG, GB" />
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
                                <div className="p-3 border border-gray-200 rounded-xl space-y-2">
                                    <div className="text-xs font-semibold text-gray-700">Does the company have a website? *</div>
                                    <div className="flex items-center gap-4 text-xs">
                                        <label className="flex items-center gap-1.5"><input type="radio" checked={hasWebsite} onChange={() => setHasWebsite(true)} /> Yes</label>
                                        <label className="flex items-center gap-1.5"><input type="radio" checked={!hasWebsite} onChange={() => setHasWebsite(false)} /> No</label>
                                        {hasWebsite && (
                                            <input className="flex-1 px-2.5 py-1 border border-gray-200 rounded text-xs" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://company.com" />
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className={labelCls}>Source of Funds *</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                                    {SOURCE_OF_FUNDS_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer hover:bg-gray-50">
                                            <input type="checkbox" checked={bizSourceOfFunds.includes(opt.value)} onChange={() => setBizSourceOfFunds((prev) => toggleArrayItem(prev, opt.value))} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className={labelCls}>Business Source of Wealth *</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                                    {SOURCE_OF_WEALTH_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer hover:bg-gray-50">
                                            <input type="checkbox" checked={bizSourceOfWealth.includes(opt.value)} onChange={() => setBizSourceOfWealth((prev) => toggleArrayItem(prev, opt.value))} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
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
                                    <label className={labelCls}>Country Code *</label>
                                    <input className={inputCls} value={mobileCountryCode} onChange={(e) => setMobileCountryCode(e.target.value)} placeholder="1 or 234" />
                                </div>
                                <div>
                                    <label className={labelCls}>Mobile Phone *</label>
                                    <input className={inputCls} value={mobilePhone} onChange={(e) => setMobilePhone(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Landline (optional)</label>
                                    <input className={inputCls} value={landlinePhone} onChange={(e) => setLandlinePhone(e.target.value)} />
                                </div>
                            </div>

                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 pt-2">Principal Place of Business *</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Building / Unit</label>
                                    <input className={inputCls} value={bizBuildingNumber} onChange={(e) => setBizBuildingNumber(e.target.value)} placeholder="100" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelCls}>Street *</label>
                                    <input className={inputCls} value={bizStreet} onChange={(e) => setBizStreet(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>City *</label>
                                    <input className={inputCls} value={bizCity} onChange={(e) => setBizCity(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>State / Province *</label>
                                    <input className={inputCls} value={bizState} onChange={(e) => setBizState(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Postal Code *</label>
                                    <input className={inputCls} value={bizPostalCode} onChange={(e) => setBizPostalCode(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Country (ISO2) *</label>
                                    <input className={inputCls} value={bizCountry} onChange={(e) => setBizCountry(e.target.value)} required />
                                </div>
                            </div>

                            <div className="pt-2 border-t border-gray-100 space-y-2">
                                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                                    <input type="checkbox" checked={regSameAsPrincipal} onChange={(e) => setRegSameAsPrincipal(e.target.checked)} />
                                    Registered Address of Business is the same as Principal Place of Business
                                </label>
                                {!regSameAsPrincipal && (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-gray-50 rounded-xl">
                                        <input className={inputCls} placeholder="Building" value={regBuilding} onChange={(e) => setRegBuilding(e.target.value)} />
                                        <input className={`${inputCls} sm:col-span-2`} placeholder="Street" value={regStreet} onChange={(e) => setRegStreet(e.target.value)} />
                                        <input className={inputCls} placeholder="City" value={regCity} onChange={(e) => setRegCity(e.target.value)} />
                                        <input className={inputCls} placeholder="State" value={regState} onChange={(e) => setRegState(e.target.value)} />
                                        <input className={inputCls} placeholder="Postal Code" value={regPostal} onChange={(e) => setRegPostal(e.target.value)} />
                                        <input className={inputCls} placeholder="Country (ISO2)" value={regCountry} onChange={(e) => setRegCountry(e.target.value)} />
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
                                        <input className={inputCls} placeholder="Building" value={mailBuilding} onChange={(e) => setMailBuilding(e.target.value)} />
                                        <input className={`${inputCls} sm:col-span-2`} placeholder="Street" value={mailStreet} onChange={(e) => setMailStreet(e.target.value)} />
                                        <input className={inputCls} placeholder="City" value={mailCity} onChange={(e) => setMailCity(e.target.value)} />
                                        <input className={inputCls} placeholder="State" value={mailState} onChange={(e) => setMailState(e.target.value)} />
                                        <input className={inputCls} placeholder="Postal Code" value={mailPostal} onChange={(e) => setMailPostal(e.target.value)} />
                                        <input className={inputCls} placeholder="Country (ISO2)" value={mailCountry} onChange={(e) => setMailCountry(e.target.value)} />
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
                                    <label className={labelCls}>First Name *</label>
                                    <input className={inputCls} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Middle Name</label>
                                    <input className={inputCls} value={middleName} onChange={(e) => setMiddleName(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Last Name *</label>
                                    <input className={inputCls} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Username *</label>
                                    <input className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Email *</label>
                                    <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Mobile Phone *</label>
                                    <input className={inputCls} value={indMobilePhone} onChange={(e) => setIndMobilePhone(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Date of Birth *</label>
                                    <input type="date" className={inputCls} value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Gender *</label>
                                    <select className={inputCls} value={gender} onChange={(e) => setGender(e.target.value as any)}>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="Gender_X">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Mother&apos;s Maiden Name *</label>
                                    <input className={inputCls} value={motherMaidenName} onChange={(e) => setMotherMaidenName(e.target.value)} placeholder="Required for KYC" />
                                </div>
                                <div>
                                    <label className={labelCls}>Nationality (ISO2) *</label>
                                    <input className={inputCls} value={nationality} onChange={(e) => setNationality(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Country of Birth (ISO2) *</label>
                                    <input className={inputCls} value={countryOfBirth} onChange={(e) => setCountryOfBirth(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Passport / ID Number</label>
                                    <input className={inputCls} value={passportNumber} onChange={(e) => setPassportNumber(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Country of Issuance (ISO2)</label>
                                    <input className={inputCls} value={countryOfIssuance} onChange={(e) => setCountryOfIssuance(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Role *</label>
                                    <select className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}>
                                        <option value="ceo">CEO</option>
                                        <option value="director">Director</option>
                                        <option value="owner">Owner / UBO</option>
                                        <option value="authorized_signatory">Authorized Signatory</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Account Access Type *</label>
                                    <select className={inputCls} value={accessType} onChange={(e) => setAccessType(e.target.value)}>
                                        <option value="PowerUser">Power User</option>
                                        <option value="Approver">Approver</option>
                                        <option value="BasicUser">Basic User</option>
                                        <option value="StdViewer">Viewer</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Ownership %</label>
                                    <input type="number" min="0" max="100" className={inputCls} value={ownershipPercentage} onChange={(e) => setOwnershipPercentage(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Personal Tax ID / SSN</label>
                                    <input className={inputCls} value={taxId} onChange={(e) => setTaxId(e.target.value)} />
                                </div>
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
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                                    {SOURCE_OF_WEALTH_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={indSourceOfWealth.includes(opt.value)} onChange={() => setIndSourceOfWealth((prev) => toggleArrayItem(prev, opt.value))} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 pt-2">Residential Address *</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <input className={inputCls} placeholder="Building / Apt *" value={indBuildingNumber} onChange={(e) => setIndBuildingNumber(e.target.value)} />
                                <input className={`${inputCls} sm:col-span-2`} placeholder="Street Address *" value={indStreet} onChange={(e) => setIndStreet(e.target.value)} />
                                <input className={inputCls} placeholder="City *" value={indCity} onChange={(e) => setIndCity(e.target.value)} />
                                <input className={inputCls} placeholder="State *" value={indState} onChange={(e) => setIndState(e.target.value)} />
                                <input className={inputCls} placeholder="Postal Code *" value={indPostalCode} onChange={(e) => setIndPostalCode(e.target.value)} />
                                <input className={inputCls} placeholder="Country (ISO2) *" value={indCountry} onChange={(e) => setIndCountry(e.target.value)} />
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
                                        <input className={`${inputCls} sm:col-span-2`} placeholder="Full Name" value={person.fullName} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, fullName: e.target.value } : item))} />
                                        <select className={inputCls} value={person.role} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, role: e.target.value as any } : item))}>
                                            <option value="UBO">Beneficial Owner</option>
                                            <option value="DIRECTOR">Director</option>
                                            <option value="AUTHORIZED_SIGNATORY">Authorized User</option>
                                        </select>
                                        <input className={inputCls} placeholder="Email" value={person.email} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, email: e.target.value } : item))} />
                                        <input className={inputCls} placeholder="% Own" value={person.ownershipPercentage} onChange={(e) => setAdditionalPeople((prev) => prev.map((item, i) => i === idx ? { ...item, ownershipPercentage: e.target.value } : item))} />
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
                                        <label className="flex items-center gap-1"><input type="radio" checked={hasRelatedEntity} onChange={() => { setHasRelatedEntity(true); if (relatedEntities.length === 0) setRelatedEntities([{ relationship: "Subsidiary", name: "", countryOfIncorporation: "US", website: "", natureOfBusiness: "", yearOfIncorporation: "2020" }]); }} /> Yes</label>
                                        <label className="flex items-center gap-1"><input type="radio" checked={!hasRelatedEntity} onChange={() => setHasRelatedEntity(false)} /> No</label>
                                    </div>
                                </div>
                                {hasRelatedEntity && relatedEntities.map((ent, idx) => (
                                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-gray-50 rounded-xl">
                                        <select className={inputCls} value={ent.relationship} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, relationship: e.target.value as any } : item))}>
                                            <option value="Subsidiary">Subsidiary</option>
                                            <option value="Affiliate">Affiliate</option>
                                            <option value="Shareholder">Corporate Shareholder</option>
                                        </select>
                                        <input className={inputCls} placeholder="Entity Name" value={ent.name} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, name: e.target.value } : item))} />
                                        <input className={inputCls} placeholder="Country (ISO2)" value={ent.countryOfIncorporation} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, countryOfIncorporation: e.target.value } : item))} />
                                        <input className={inputCls} placeholder="Website" value={ent.website} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, website: e.target.value } : item))} />
                                        <input className={inputCls} placeholder="Nature of Business" value={ent.natureOfBusiness} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, natureOfBusiness: e.target.value } : item))} />
                                        <input className={inputCls} placeholder="Year of Inc." value={ent.yearOfIncorporation} onChange={(e) => setRelatedEntities((prev) => prev.map((item, i) => i === idx ? { ...item, yearOfIncorporation: e.target.value } : item))} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-4">
                            <div>
                                <label className={labelCls}>Describe in detail your company&apos;s current primary business activities *</label>
                                <textarea className={inputCls} rows={3} value={primaryBusinessActivities} onChange={(e) => setPrimaryBusinessActivities(e.target.value)} required />
                            </div>
                            <div>
                                <label className={labelCls}>Describe who your customers are *</label>
                                <textarea className={inputCls} rows={2} value={customerDescription} onChange={(e) => setCustomerDescription(e.target.value)} required />
                            </div>

                            <div className="space-y-1.5">
                                <label className={labelCls}>Is your business involved in any of the following? *</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                                    {PROHIBITED_INDUSTRY_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={illegalImmoralDisclosure.includes(opt.value)} onChange={() => setIllegalImmoralDisclosure((prev) => toggleArrayItem(prev, opt.value))} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className={labelCls}>Locations you intend on receiving deposits from *</label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                                    {REGION_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-1.5 p-1.5 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={depositLocations.includes(opt.value)} onChange={() => setDepositLocations((prev) => toggleArrayItem(prev, opt.value))} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className={labelCls}>Locations you intend on making payments to *</label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                                    {REGION_OPTIONS.map((opt) => (
                                        <label key={opt.value} className="flex items-center gap-1.5 p-1.5 rounded border border-gray-200 cursor-pointer">
                                            <input type="checkbox" checked={paymentLocations.includes(opt.value)} onChange={() => setPaymentLocations((prev) => toggleArrayItem(prev, opt.value))} />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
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
                                    <select className={inputCls} value={expectedDepositVolumeTier} onChange={(e) => setExpectedDepositVolumeTier(e.target.value)}>
                                        <option value="low">Low (&lt; $100k/mo)</option>
                                        <option value="medium">Medium ($100k - $1M/mo)</option>
                                        <option value="high">High (&gt; $1M/mo)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Expected Payment Volume Tier *</label>
                                    <select className={inputCls} value={expectedPaymentVolumeTier} onChange={(e) => setExpectedPaymentVolumeTier(e.target.value)}>
                                        <option value="low">Low (&lt; $100k/mo)</option>
                                        <option value="medium">Medium ($100k - $1M/mo)</option>
                                        <option value="high">High (&gt; $1M/mo)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Business Purpose of Account *</label>
                                    <select className={inputCls} value={purposeOfAccount} onChange={(e) => setPurposeOfAccount(e.target.value)}>
                                        <option value="operational">Operational / Treasury</option>
                                        <option value="payments">Supplier & Cross-Border Payments</option>
                                        <option value="investments">Investments</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Annual Revenue *</label>
                                    <select className={inputCls} value={annualRevenue} onChange={(e) => setAnnualRevenue(e.target.value)}>
                                        <option value="tier1">Under $500k</option>
                                        <option value="tier2">$500k - $1M</option>
                                        <option value="tier3">$1M - $10M</option>
                                        <option value="tier4">Over $10M</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-gray-100 space-y-3">
                                <label className="flex items-start gap-2 text-xs text-gray-700">
                                    <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 rounded" />
                                    <span>
                                        I certify that all information provided in this Business Plus application is true, complete, and accurate, and I accept the Terms &amp; Conditions and Declaration Agreement.
                                    </span>
                                </label>
                                <div>
                                    <label className={labelCls}>Authorized Electronic Signature (Full Name) *</label>
                                    <input className={inputCls} value={signature} onChange={(e) => setSignature(e.target.value)} required />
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
