"use client";

import React, { useState, useEffect } from "react";
import { X, Building2, UserCheck, FileSignature, Loader2, CheckCircle2 } from "lucide-react";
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

export function FvBankApplicationFormModal({
    isOpen,
    onClose,
    onSuccess,
    organization,
    user,
}: FvBankApplicationFormModalProps) {
    const [step, setStep] = useState<1 | 2>(1);
    const [submitting, setSubmitting] = useState(false);

    // Step 1: Primary Individual (the fields FV Bank requires for account creation)
    const [firstName, setFirstName] = useState(user?.firstName || "");
    const [lastName, setLastName] = useState(user?.lastName || "");
    const [username, setUsername] = useState("");
    const [gender, setGender] = useState<"male" | "female" | "Gender_X">("male");
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [nationality, setNationality] = useState(organization.country || "NG");
    const [countryOfBirth, setCountryOfBirth] = useState(organization.country || "NG");
    const [email, setEmail] = useState(user?.email || "");
    const [mobileCountryCode, setMobileCountryCode] = useState("234");
    const [mobilePhone, setMobilePhone] = useState(user?.phone || "");
    const [passportNumber, setPassportNumber] = useState("");
    const [countryOfIssuance, setCountryOfIssuance] = useState(organization.country || "NG");
    const [taxId, setTaxId] = useState("");
    const [role, setRole] = useState("ceo");
    const [ownershipPercentage, setOwnershipPercentage] = useState("100");
    const [indBuildingNumber, setIndBuildingNumber] = useState("");
    const [indStreet, setIndStreet] = useState("");
    const [indCity, setIndCity] = useState("");
    const [indState, setIndState] = useState("");
    const [indPostalCode, setIndPostalCode] = useState("");
    const [indCountry, setIndCountry] = useState(organization.country || "NG");

    // Step 2: Business Details, Activity & Declaration
    const [businessName, setBusinessName] = useState(organization.businessName || "");
    const [entityType, setEntityType] = useState("Limited_Liability_Company");
    const [countryOfRegistration, setCountryOfRegistration] = useState(organization.country || "US");
    const [registrationState, setRegistrationState] = useState("");
    const [businessRegistrationNumber, setBusinessRegistrationNumber] = useState(organization.registrationNumber || "");
    const [businessTaxId, setBusinessTaxId] = useState(organization.taxId || "");
    const [formationDate, setFormationDate] = useState("2020-01-01");
    const [industryType, setIndustryType] = useState("wholesale");
    const [primaryBusinessActivities, setPrimaryBusinessActivities] = useState("Cross-border trade and commercial operations.");
    const [purposeOfAccount, setPurposeOfAccount] = useState("operational");
    const [annualRevenue, setAnnualRevenue] = useState("tier2");
    const [expectedDepositVolumeTier, setExpectedDepositVolumeTier] = useState("low");
    const [expectedPaymentVolumeTier, setExpectedPaymentVolumeTier] = useState("low");
    const [bizBuildingNumber, setBizBuildingNumber] = useState("");
    const [bizStreet, setBizStreet] = useState(organization.businessAddress || "");
    const [bizCity, setBizCity] = useState("");
    const [bizState, setBizState] = useState("");
    const [bizPostalCode, setBizPostalCode] = useState("");
    const [bizCountry, setBizCountry] = useState(organization.country || "US");
    const [signature, setSignature] = useState("");
    const [agreed, setAgreed] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
        if (user?.firstName && !firstName) setFirstName(user.firstName);
        if (user?.lastName && !lastName) setLastName(user.lastName);
        if (user?.email && !email) setEmail(user.email);
        if (user?.phone && !mobilePhone) setMobilePhone(user.phone);
        if (organization.businessName && !businessName) setBusinessName(organization.businessName);
        if (!username && (user?.firstName || user?.lastName)) {
            setUsername(`${user?.firstName || ""}${user?.lastName || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14) + "01");
        }
        if (!signature && (user?.firstName || user?.lastName)) {
            setSignature(`${user?.firstName || ""} ${user?.lastName || ""}`.trim());
        }
    }, [isOpen, user, organization]);

    if (!isOpen) return null;

    const handleNext = () => {
        if (!firstName.trim() || !lastName.trim() || !username.trim() || !email.trim() || !dateOfBirth || !mobilePhone.trim()) {
            toast.error("Please fill in First Name, Last Name, Username, Email, Date of Birth, and Mobile Phone.");
            return;
        }
        if (!indBuildingNumber.trim() || !indStreet.trim() || !indCity.trim() || !indState.trim() || !indPostalCode.trim() || !indCountry.trim()) {
            toast.error("Please complete your residential address (Building/Number, Street, City, State, Postal Code, Country).");
            return;
        }
        setStep(2);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!businessName.trim() || !bizStreet.trim() || !bizCity.trim() || !bizState.trim() || !bizPostalCode.trim()) {
            toast.error("Please complete the Business Name and Business Address fields.");
            return;
        }
        if (!agreed || !signature.trim()) {
            toast.error("Please accept the declaration and enter your electronic signature.");
            return;
        }

        setSubmitting(true);
        try {
            await complianceApi.submitFvBankApplicationForm({
                organizationId: organization.id,
                business: {
                    businessName: businessName.trim(),
                    doingBusinessAs: businessName.trim(),
                    entityType,
                    countryOfRegistration: countryOfRegistration.trim() || "US",
                    registrationState: registrationState.trim() || bizState.trim(),
                    businessRegistrationNumber: businessRegistrationNumber.trim(),
                    taxIdentification: businessTaxId.trim(),
                    formationDate,
                    industryType,
                    primaryBusinessActivities: primaryBusinessActivities.trim(),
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
                    mobileCountryCode: Number(mobileCountryCode) || 1,
                    mobilePhone: mobilePhone.trim(),
                    signature: signature.trim(),
                },
                primaryIndividual: {
                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    username: username.trim(),
                    gender,
                    dateOfBirth,
                    nationality: nationality.trim(),
                    countryOfBirth: countryOfBirth.trim(),
                    email: email.trim(),
                    mobileCountryCode: Number(mobileCountryCode) || 1,
                    mobilePhone: mobilePhone.trim(),
                    passportNumber: passportNumber.trim() || undefined,
                    countryOfIssuance: countryOfIssuance.trim() || nationality.trim(),
                    taxId: taxId.trim() || undefined,
                    role,
                    ownershipPercentage: Number(ownershipPercentage) || 100,
                    buildingNumber: indBuildingNumber.trim(),
                    street: indStreet.trim(),
                    city: indCity.trim(),
                    state: indState.trim(),
                    postalCode: indPostalCode.trim(),
                    country: indCountry.trim(),
                },
            });
            toast.success("Business Plus application details saved to FV Bank!");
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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Business Plus Application Form</h3>
                        <p className="text-xs text-gray-500">
                            Step {step} of 2: {step === 1 ? "Primary Individual & Identity" : "Business Details, Activity & Signature"}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Step Pills */}
                <div className="flex items-center gap-2 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-medium">
                    <button
                        type="button"
                        onClick={() => setStep(1)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${step === 1 ? "bg-amber-600 text-white" : "bg-white text-gray-700 border border-gray-200"}`}
                    >
                        <UserCheck className="w-3.5 h-3.5" /> 1. Primary Individual
                    </button>
                    <button
                        type="button"
                        onClick={() => setStep(2)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${step === 2 ? "bg-amber-600 text-white" : "bg-white text-gray-700 border border-gray-200"}`}
                    >
                        <Building2 className="w-3.5 h-3.5" /> 2. Business & Activity
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
                    {step === 1 ? (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>First Name *</label>
                                    <input className={inputCls} value={firstName} onChange={e => setFirstName(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Last Name *</label>
                                    <input className={inputCls} value={lastName} onChange={e => setLastName(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Username *</label>
                                    <input className={inputCls} value={username} onChange={e => setUsername(e.target.value)} placeholder="e.g. johndoe01" required />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Date of Birth *</label>
                                    <input type="date" className={inputCls} value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Gender *</label>
                                    <select className={inputCls} value={gender} onChange={e => setGender(e.target.value as any)}>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="Gender_X">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Role *</label>
                                    <select className={inputCls} value={role} onChange={e => setRole(e.target.value)}>
                                        <option value="ceo">CEO</option>
                                        <option value="director">Director</option>
                                        <option value="cfo">CFO</option>
                                        <option value="coo">COO</option>
                                        <option value="owner">Beneficial Owner</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Email *</label>
                                    <input type="email" className={inputCls} value={email} onChange={e => setEmail(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Country Code (e.g. 234, 1) *</label>
                                    <input className={inputCls} value={mobileCountryCode} onChange={e => setMobileCountryCode(e.target.value)} placeholder="234" required />
                                </div>
                                <div>
                                    <label className={labelCls}>Mobile Phone *</label>
                                    <input className={inputCls} value={mobilePhone} onChange={e => setMobilePhone(e.target.value)} placeholder="8012345678" required />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Nationality (ISO-2) *</label>
                                    <input className={inputCls} value={nationality} onChange={e => setNationality(e.target.value)} placeholder="NG" maxLength={2} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Country of Birth (ISO-2) *</label>
                                    <input className={inputCls} value={countryOfBirth} onChange={e => setCountryOfBirth(e.target.value)} placeholder="NG" maxLength={2} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Ownership %</label>
                                    <input type="number" min={0} max={100} className={inputCls} value={ownershipPercentage} onChange={e => setOwnershipPercentage(e.target.value)} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Passport / ID Number</label>
                                    <input className={inputCls} value={passportNumber} onChange={e => setPassportNumber(e.target.value)} placeholder="A12345678" />
                                </div>
                                <div>
                                    <label className={labelCls}>Country of Issuance (ISO-2)</label>
                                    <input className={inputCls} value={countryOfIssuance} onChange={e => setCountryOfIssuance(e.target.value)} placeholder="NG" maxLength={2} />
                                </div>
                                <div>
                                    <label className={labelCls}>Tax ID / BVN / TIN</label>
                                    <input className={inputCls} value={taxId} onChange={e => setTaxId(e.target.value)} placeholder="TIN12345678" />
                                </div>
                            </div>

                            <div className="pt-2 border-t border-gray-100">
                                <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-3">Residential Address</h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className={labelCls}>Building and Number *</label>
                                        <input className={inputCls} value={indBuildingNumber} onChange={e => setIndBuildingNumber(e.target.value)} placeholder="14B" required />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className={labelCls}>Street *</label>
                                        <input className={inputCls} value={indStreet} onChange={e => setIndStreet(e.target.value)} placeholder="Admiralty Way" required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>City *</label>
                                        <input className={inputCls} value={indCity} onChange={e => setIndCity(e.target.value)} placeholder="Lagos" required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>State / Province *</label>
                                        <input className={inputCls} value={indState} onChange={e => setIndState(e.target.value)} placeholder="LA" required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>Postal / Zip Code *</label>
                                        <input className={inputCls} value={indPostalCode} onChange={e => setIndPostalCode(e.target.value)} placeholder="100001" required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>Country (ISO-2) *</label>
                                        <input className={inputCls} value={indCountry} onChange={e => setIndCountry(e.target.value)} placeholder="NG" maxLength={2} required />
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Legal Business Name *</label>
                                    <input className={inputCls} value={businessName} onChange={e => setBusinessName(e.target.value)} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Entity Type *</label>
                                    <select className={inputCls} value={entityType} onChange={e => setEntityType(e.target.value)}>
                                        <option value="Limited_Liability_Company">Limited Liability Company (LLC)</option>
                                        <option value="Corporation">Corporation</option>
                                        <option value="Sole_Proprietorship">Sole Proprietorship</option>
                                        <option value="Partnership">Partnership</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                <div>
                                    <label className={labelCls}>Reg. Country (ISO-2) *</label>
                                    <input className={inputCls} value={countryOfRegistration} onChange={e => setCountryOfRegistration(e.target.value)} maxLength={2} required />
                                </div>
                                <div>
                                    <label className={labelCls}>Reg. State</label>
                                    <input className={inputCls} value={registrationState} onChange={e => setRegistrationState(e.target.value)} placeholder="NY / LA" />
                                </div>
                                <div>
                                    <label className={labelCls}>Registration No.</label>
                                    <input className={inputCls} value={businessRegistrationNumber} onChange={e => setBusinessRegistrationNumber(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Formation Date</label>
                                    <input type="date" className={inputCls} value={formationDate} onChange={e => setFormationDate(e.target.value)} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Business Tax ID / EIN</label>
                                    <input className={inputCls} value={businessTaxId} onChange={e => setBusinessTaxId(e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Industry</label>
                                    <select className={inputCls} value={industryType} onChange={e => setIndustryType(e.target.value)}>
                                        <option value="wholesale">Wholesale / Import-Export</option>
                                        <option value="technology">Technology / Software</option>
                                        <option value="retail">Retail / E-commerce</option>
                                        <option value="professional_services">Professional Services</option>
                                        <option value="manufacturing">Manufacturing</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Purpose of Account</label>
                                    <select className={inputCls} value={purposeOfAccount} onChange={e => setPurposeOfAccount(e.target.value)}>
                                        <option value="operational">Operational / Trade Payments</option>
                                        <option value="treasury">Treasury Management</option>
                                        <option value="payroll">Payroll & Vendor Payouts</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className={labelCls}>Primary Business Activities</label>
                                <input className={inputCls} value={primaryBusinessActivities} onChange={e => setPrimaryBusinessActivities(e.target.value)} />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Annual Revenue Tier</label>
                                    <select className={inputCls} value={annualRevenue} onChange={e => setAnnualRevenue(e.target.value)}>
                                        <option value="tier1">Under $500k</option>
                                        <option value="tier2">$500k - $2M</option>
                                        <option value="tier3">$2M - $10M</option>
                                        <option value="tier4">$10M+</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Expected Deposit Volume</label>
                                    <select className={inputCls} value={expectedDepositVolumeTier} onChange={e => setExpectedDepositVolumeTier(e.target.value)}>
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Expected Payment Volume</label>
                                    <select className={inputCls} value={expectedPaymentVolumeTier} onChange={e => setExpectedPaymentVolumeTier(e.target.value)}>
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-gray-100">
                                <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-3">Business Address</h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className={labelCls}>Building and Number</label>
                                        <input className={inputCls} value={bizBuildingNumber} onChange={e => setBizBuildingNumber(e.target.value)} placeholder="1" />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className={labelCls}>Street *</label>
                                        <input className={inputCls} value={bizStreet} onChange={e => setBizStreet(e.target.value)} required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>City *</label>
                                        <input className={inputCls} value={bizCity} onChange={e => setBizCity(e.target.value)} required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>State / Province *</label>
                                        <input className={inputCls} value={bizState} onChange={e => setBizState(e.target.value)} required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>Postal / Zip Code *</label>
                                        <input className={inputCls} value={bizPostalCode} onChange={e => setBizPostalCode(e.target.value)} required />
                                    </div>
                                    <div>
                                        <label className={labelCls}>Country (ISO-2) *</label>
                                        <input className={inputCls} value={bizCountry} onChange={e => setBizCountry(e.target.value)} maxLength={2} required />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-gray-100 space-y-3">
                                <div className="flex items-start gap-2">
                                    <input id="fv-tnc" type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-1" />
                                    <label htmlFor="fv-tnc" className="text-xs text-gray-600">
                                        I certify that all information provided is accurate and agree to the FV Bank Business Plus Account Terms &amp; Conditions.
                                    </label>
                                </div>
                                <div>
                                    <label className={labelCls}>Electronic Signature (Full Legal Name) *</label>
                                    <input className={inputCls} value={signature} onChange={e => setSignature(e.target.value)} required />
                                </div>
                            </div>
                        </>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        {step === 1 ? (
                            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">
                                Cancel
                            </button>
                        ) : (
                            <button type="button" onClick={() => setStep(1)} className="px-4 py-2 text-sm text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-lg">
                                Back
                            </button>
                        )}

                        {step === 1 ? (
                            <button
                                type="button"
                                onClick={handleNext}
                                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-lg"
                            >
                                Next: Business Details
                            </button>
                        ) : (
                            <button
                                type="submit"
                                disabled={submitting}
                                className="inline-flex items-center gap-2 px-5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg"
                            >
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                                {submitting ? "Submitting to FV Bank..." : "Submit Application Details"}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
