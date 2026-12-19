'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { TargetedOffers } from '@/components/ads/TargetedOffers';
import { 
    FileImage, Plus, Trash2, Download, ArrowRight, ArrowLeft, 
    Activity, HeartPulse, Receipt, Sparkles, Loader2, Printer, 
    FileText, CheckCircle2, User, Building, Users, Calendar, 
    Stethoscope, Clock, ShieldCheck, MapPin 
} from 'lucide-react';
import { 
    MedicalFormData, 
    initialMedicalFormData, 
    calculateMedicalTotals 
} from '@/utils/medicalCalculations';

export default function MedicalPage() {
    const [formData, setFormData] = useState<MedicalFormData>(initialMedicalFormData);
    const [activeTab, setActiveTab] = useState('employee');
    const [newPathology, setNewPathology] = useState({ receipt_no: '', date: '', amount: '' });
    const [newMedicine, setNewMedicine] = useState({ receipt_no: '', date: '', amount: '' });
    const [docxLoading, setDocxLoading] = useState(false);
    const [isPdfGenerating, setIsPdfGenerating] = useState(false);

    // Auto-calculate room rent totals on days/rate change
    const handleRoomChange = (prefix: 'gw' | 'semi' | 'pvt' | 'icu', field: 'days' | 'rates' | 'total', value: string) => {
        setFormData(prev => {
            const next: MedicalFormData = { ...prev, [`${prefix}_${field}`]: value };
            if (field === 'days' || field === 'rates') {
                const days = field === 'days' ? (Number(value) || 0) : (Number((prev as any)[`${prefix}_days`]) || 0);
                const rate = field === 'rates' ? (Number(value) || 0) : (Number((prev as any)[`${prefix}_rates`]) || 0);
                (next as any)[`${prefix}_total`] = (days > 0 && rate > 0) ? (days * rate) : '';
            }
            return next;
        });
    };

    // Auto-compose emp_name_designation_marathi when employee name or designation changes
    const handleEmployeeFieldChange = (field: string, val: string) => {
        setFormData(prev => {
            const next = { ...prev, [field]: val };
            const mName = field === 'emp_name_marathi' ? val : (prev.emp_name_marathi || '');
            const mDesig = field === 'emp_designation_marathi' ? val : (prev.emp_designation_marathi || '');
            const eName = field === 'emp_name_english' ? val : (prev.emp_name_english || '');
            const eDesig = field === 'emp_designation_english' ? val : (prev.emp_designation_english || '');

            if (mName && mDesig) {
                next.emp_name_designation_marathi = `${mName} (${mDesig})`;
            } else if (mName) {
                next.emp_name_designation_marathi = mName;
            } else if (eName && eDesig) {
                next.emp_name_designation_marathi = `${eName} (${eDesig})`;
            } else if (eName) {
                next.emp_name_designation_marathi = eName;
            } else {
                next.emp_name_designation_marathi = '';
            }
            return next;
        });
    };

    // Handle standard inputs
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Calculate duration of hospitalization in days
    const hospitalizationDays = useMemo(() => {
        if (!formData.admit_date_from || !formData.admit_date_to) return null;
        const d1 = new Date(formData.admit_date_from);
        const d2 = new Date(formData.admit_date_to);
        const diffTime = d2.getTime() - d1.getTime();
        if (diffTime < 0) return 0;
        return Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive of discharge day
    }, [formData.admit_date_from, formData.admit_date_to]);

    // Helper to format ISO YYYY-MM-DD or raw date into DD/MM/YYYY
    const formatDateDisplay = (d?: string | number) => {
        if (!d || d === '-') return '-';
        const s = String(d).trim();
        if (s.includes('-')) {
            const parts = s.split('-');
            if (parts.length === 3 && parts[0].length === 4) {
                return `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
        }
        return s;
    };

    // Handle Receipt Arrays
    const addPathology = () => {
        if (!newPathology.receipt_no.trim()) {
            alert('कृपया चाचणी / लॅब बिल क्रमांक प्रविष्ट करा / Please enter Pathology Bill / Receipt No.');
            return;
        }
        if (!newPathology.amount || Number(newPathology.amount) <= 0) {
            alert('कृपया वैध रक्कम प्रविष्ट करा / Please enter a valid Amount.');
            return;
        }
        setFormData(prev => ({ 
            ...prev, 
            pathology_receipts: [
                ...(prev.pathology_receipts || []), 
                {
                    receipt_no: newPathology.receipt_no.trim(),
                    date: newPathology.date || '',
                    amount: Number(newPathology.amount)
                }
            ] 
        }));
        setNewPathology({ receipt_no: '', date: '', amount: '' });
    };

    const addMedicine = () => {
        if (!newMedicine.receipt_no.trim()) {
            alert('कृपया औषध बिल / पावती क्रमांक प्रविष्ट करा / Please enter Medicine Bill / Cash Memo No.');
            return;
        }
        if (!newMedicine.amount || Number(newMedicine.amount) <= 0) {
            alert('कृपया वैध रक्कम प्रविष्ट करा / Please enter a valid Amount.');
            return;
        }
        setFormData(prev => ({ 
            ...prev, 
            medicine_receipts: [
                ...(prev.medicine_receipts || []), 
                {
                    receipt_no: newMedicine.receipt_no.trim(),
                    date: newMedicine.date || '',
                    amount: Number(newMedicine.amount)
                }
            ] 
        }));
        setNewMedicine({ receipt_no: '', date: '', amount: '' });
    };

    const removePathology = (idx: number) => {
        setFormData(prev => ({ ...prev, pathology_receipts: prev.pathology_receipts.filter((_, i) => i !== idx) }));
    };

    const removeMedicine = (idx: number) => {
        setFormData(prev => ({ ...prev, medicine_receipts: prev.medicine_receipts.filter((_, i) => i !== idx) }));
    };

    // Calculate totals on the fly using useMemo
    const totals = useMemo(() => calculateMedicalTotals(formData), [formData]);

    // Load sample data for 1-click test
    const loadSampleData = () => {
        setFormData({
            emp_name_english: 'Shri Rajesh V. Deshmukh',
            emp_designation_english: 'Senior Clerk',
            emp_name_marathi: 'श्री. राजेश वि. देशमुख',
            emp_designation_marathi: 'वरिष्ठ लिपिक',
            emp_name_designation_marathi: 'श्री. राजेश वि. देशमुख (वरिष्ठ लिपिक)',
            office_name_english: 'Treasury Office, Latur',
            office_name_marathi: 'कोषागार कार्यालय लातूर',
            work_place_marathi: 'लातूर',
            basic_pay: 35400,
            appointment_date: '2018-07-15',
            retirement_date: '2046-05-31',
            res_address_english: 'Plot 15, Shivaji Nagar, Latur - 413512',
            res_address_marathi: 'प्लॉट क्र. १५, शिवाजी नगर, लातूर - ४१३५१२',

            patient_name_english: 'Rajesh V. Deshmukh',
            patient_name: 'राजेश वि. देशमुख',
            patient_name_marathi: 'राजेश वि. देशमुख',
            patient_relation: 'Self',
            patient_relation_marathi: 'स्वतः',
            patient_age: 38,
            place_of_illness: 'Latur',
            hospital_name_english: 'Patil Multispeciality Hospital, Latur',
            hospital_name_marathi: 'पाटील मल्टीस्पेशालिटी हॉस्पिटल, लातूर',
            treating_doctor_name_english: 'Dr. Suresh N. Patil, MS',
            dr_name_marathi: 'डॉ. सुरेश एन. पाटील',
            admit_date_from: '2026-09-01',
            admit_date_to: '2026-09-10',
            cert_place: 'लातूर',
            cert_date: '2026-09-10',

            gw_days: 5, gw_rates: 1000, gw_total: 5000,
            semi_days: '', semi_rates: '', semi_total: '',
            pvt_days: '', pvt_rates: '', pvt_total: '',
            icu_days: 5, icu_rates: 2000, icu_total: 10000,

            pathology_receipts: [
                { receipt_no: 'LAB-10492', date: '2026-09-02', amount: 1650 },
                { receipt_no: 'LAB-10515', date: '2026-09-05', amount: 2800 },
                { receipt_no: 'LAB-10602', date: '2026-09-08', amount: 950 }
            ],
            medicine_receipts: [
                { receipt_no: 'MED-78901', date: '2026-09-02', amount: 4850 },
                { receipt_no: 'MED-78945', date: '2026-09-06', amount: 3620 },
                { receipt_no: 'MED-79012', date: '2026-09-09', amount: 1450 }
            ],

            admission_charges: 500,
            surgeon_charges: 50000,
            asst_surgeon_charges: 0,
            anesthesia_charges: 5000,
            ot_charges: 4000,
            ot_assistant_charges: 5000,
            rmo_charges: 0,
            nursing_charges: 4500,
            iv_infusion_charges: 800,
            doctor_visit_charges: 3000,
            special_visit_charges: 2500,
            monitor_charges: 1500,
            oxygen_charges: 1200,
            radiology_charges: 4500,
            ecg_charges: 500,
            bsl_charges: 300,
            other_charges: 1000,

            m_name_1: 'Priya R. Deshmukh', m_rel_1: 'Wife', m_age_1: 34,
            m_name_2: 'Aarav R. Deshmukh', m_rel_2: 'Son', m_age_2: 7,
            m_name_3: '', m_rel_3: '', m_age_3: '',
            m_name_4: '', m_rel_4: '', m_age_4: '',
            m_name_5: '', m_rel_5: '', m_age_5: ''
        });
    };

    // Official Maharashtra Government Medical Proposal PDF Download (Prioritizes official docx converted PDF)
    const handleDownloadPDF = async () => {
        const empName = formData.emp_name_english || formData.emp_name_marathi;
        if (!empName && !formData.patient_name_english && !formData.patient_name_marathi) {
            alert('कृपया कर्मचाऱ्याचे नाव किंवा रुग्णाचे नाव प्रविष्ट करा / Please enter Employee Name or Patient Name before downloading the PDF.');
            return;
        }
        setIsPdfGenerating(true);
        const safeName = (formData.emp_name_english || formData.emp_name_marathi || 'Medical_Claim').trim().replace(/[^a-zA-Z0-9_-]/g, '_');

        try {
            // 1. Try server route to generate official government proposal PDF from public/medical_form.docx
            const res = await fetch('/api/generate-medical-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: formData, totals })
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || `Server PDF route returned ${res.status}`);
            }

            const isDocxFallback = res.headers.get('X-Fallback') === 'True';
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Medical-Proposal-${safeName}.${isDocxFallback ? 'docx' : 'pdf'}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => window.URL.revokeObjectURL(url), 10000);
        } catch (serverErr: any) {
            console.warn('Server official PDF generation error, trying client fallback:', serverErr);
            try {
                // 2. Client-side fallback with React-PDF
                const [{ pdf }, { default: MedicalPDFDocument }] = await Promise.all([
                    import('@react-pdf/renderer'),
                    import('@/components/Medical/MedicalPDFDocument')
                ]);
                const blob = await pdf(
                    <MedicalPDFDocument data={formData} totals={totals} />
                ).toBlob();

                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Medical-Proposal-${safeName}.pdf`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => window.URL.revokeObjectURL(url), 10000);
            } catch (clientErr: any) {
                console.error('All PDF generation methods failed:', clientErr);
                alert('Failed to generate PDF: ' + (serverErr?.message || clientErr?.message || 'Unknown error'));
            }
        } finally {
            setIsPdfGenerating(false);
        }
    };

    // Official Maharashtra Government Medical Proposal PDF Preview / Print in New Tab
    const handlePreviewPDF = async () => {
        const empName = formData.emp_name_english || formData.emp_name_marathi;
        if (!empName && !formData.patient_name_english && !formData.patient_name_marathi) {
            alert('कृपया कर्मचाऱ्याचे नाव किंवा रुग्णाचे नाव प्रविष्ट करा / Please enter Employee Name or Patient Name before previewing the PDF.');
            return;
        }
        setIsPdfGenerating(true);

        // Open blank popup synchronously inside user action to prevent browser popup blocker
        let previewWindow: Window | null = null;
        try {
            previewWindow = window.open('about:blank', '_blank');
            if (previewWindow) {
                previewWindow.document.write('<div style="font-family:system-ui,-apple-system,sans-serif;padding:30px;color:#1e3a8a;text-align:center;"><h2>वैद्यकीय प्रतिपूर्ती प्रस्ताव (Medical Proposal PDF) तयार होत आहे...</h2><p style="color:#64748b;">Generating official Maharashtra Government proposal PDF, please wait a moment...</p></div>');
            }
        } catch (e) {
            // Popup blocked or not supported
        }

        try {
            // 1. Try server route to generate official government proposal PDF
            const res = await fetch('/api/generate-medical-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: formData, totals })
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || `Server PDF route returned ${res.status}`);
            }

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            if (previewWindow && !previewWindow.closed) {
                previewWindow.location.href = url;
            } else {
                window.open(url, '_blank');
            }
            setTimeout(() => window.URL.revokeObjectURL(url), 60000);
        } catch (serverErr: any) {
            console.warn('Server official PDF preview error, trying client fallback:', serverErr);
            try {
                // 2. Client-side fallback with React-PDF
                const [{ pdf }, { default: MedicalPDFDocument }] = await Promise.all([
                    import('@react-pdf/renderer'),
                    import('@/components/Medical/MedicalPDFDocument')
                ]);
                const blob = await pdf(
                    <MedicalPDFDocument data={formData} totals={totals} />
                ).toBlob();

                const url = window.URL.createObjectURL(blob);
                if (previewWindow && !previewWindow.closed) {
                    previewWindow.location.href = url;
                } else {
                    window.open(url, '_blank');
                }
                setTimeout(() => window.URL.revokeObjectURL(url), 60000);
            } catch (clientErr: any) {
                if (previewWindow) previewWindow.close();
                console.error('All PDF preview methods failed:', clientErr);
                alert('Failed to preview PDF: ' + (serverErr?.message || clientErr?.message || 'Unknown error'));
            }
        } finally {
            setIsPdfGenerating(false);
        }
    };

    // Download populated Word DOCX template from API route
    const handleDownloadDocx = async () => {
        setDocxLoading(true);
        try {
            const res = await fetch('/api/generate-medical-pdf?format=docx', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: formData, totals })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || 'Failed to generate document');
            }

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const safeName = (formData.emp_name_english || formData.emp_name_marathi || 'Medical_Claim').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
            a.download = `Medical-Claim-FormCD-${safeName}.docx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => window.URL.revokeObjectURL(url), 10000);
        } catch (error: any) {
            console.error(error);
            alert('Failed to generate document: ' + error.message);
        } finally {
            setDocxLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-blue-50/30 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-6xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                
                {/* Compact Header */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white px-4 py-3 rounded-xl shadow-sm border border-slate-200/80">
                    <h1 className="text-lg sm:text-xl font-extrabold text-blue-950 tracking-tight flex items-center gap-2">
                        <FileImage size={20} className="text-blue-600 shrink-0" />
                        <span>Medical Claim</span>
                    </h1>

                    <Button 
                        type="button" 
                        variant="outline"
                        size="sm"
                        onClick={loadSampleData}
                        className="border-blue-300 text-blue-700 bg-blue-50/50 hover:bg-blue-100/60 flex items-center gap-1.5 font-semibold text-xs sm:text-sm h-9 px-3 rounded-lg cursor-pointer"
                    >
                        <Sparkles size={14} className="text-amber-500" /> Load Sample Claim
                    </Button>
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
                    {/* Tab Navigation */}
                    <TabsList className="!grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5 !w-full !h-auto bg-white p-1.5 shadow-sm border border-slate-200 rounded-xl">
                        <TabsTrigger value="employee" className="!h-auto w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg data-[state=active]:bg-blue-600 data-[state=active]:text-white font-semibold cursor-pointer">
                            1. Patient
                        </TabsTrigger>
                        <TabsTrigger value="stay" className="!h-auto w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg data-[state=active]:bg-teal-600 data-[state=active]:text-white font-semibold cursor-pointer">
                            2. Room
                        </TabsTrigger>
                        <TabsTrigger value="receipts" className="!h-auto w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg data-[state=active]:bg-purple-600 data-[state=active]:text-white font-semibold cursor-pointer">
                            3. Meds & Path
                        </TabsTrigger>
                        <TabsTrigger value="formd" className="!h-auto w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg data-[state=active]:bg-indigo-600 data-[state=active]:text-white font-semibold cursor-pointer">
                            4. Form D
                        </TabsTrigger>
                        <TabsTrigger value="summary" className="!h-auto col-span-2 sm:col-span-1 w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white font-bold cursor-pointer">
                            5. Summary & PDF
                        </TabsTrigger>
                    </TabsList>

                    {/* Step 1: Employee, Patient & Family Members */}
                    <TabsContent value="employee" className="m-0 space-y-6">
                        {/* Section A: Employee Details */}
                        <Card className="shadow-md border-2 border-blue-200 overflow-hidden">
                            <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 px-4">
                                <CardTitle className="text-white flex items-center gap-2 text-sm sm:text-base font-bold">
                                    <User size={18} className="shrink-0" /> 
                                    I. Employee Details (कर्मचाऱ्याचे नाव व तपशील)
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                {/* Employee Name (Marathi) */}
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-bold text-xs text-blue-900">
                                        कर्मचाऱ्याचे नाव (मराठी) *
                                    </Label>
                                    <Input 
                                        name="emp_name_marathi" 
                                        value={formData.emp_name_marathi || ''} 
                                        onChange={(e) => handleEmployeeFieldChange('emp_name_marathi', e.target.value)} 
                                        placeholder="कर्मचाऱ्याचे नाव प्रविष्ट करा (उदा: श्री. राजेश देशमुख)" 
                                        className="bg-white border-blue-300 focus:border-blue-500 font-medium" 
                                    />
                                </div>

                                {/* Employee Name (English) */}
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-bold text-xs text-blue-900">
                                        Employee Name (English) *
                                    </Label>
                                    <Input 
                                        name="emp_name_english" 
                                        value={formData.emp_name_english || ''} 
                                        onChange={(e) => handleEmployeeFieldChange('emp_name_english', e.target.value)} 
                                        placeholder="Enter Employee Name (Ex: Shri Rajesh V. Deshmukh)" 
                                        className="bg-white border-blue-300 focus:border-blue-500 font-medium" 
                                        required 
                                    />
                                </div>

                                {/* Basic Pay */}
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Basic Pay / मूळ वेतन (₹)</Label>
                                    <Input 
                                        name="basic_pay" 
                                        type="number" 
                                        value={formData.basic_pay} 
                                        onChange={handleInputChange} 
                                        placeholder="उदा: 25500" 
                                        className="bg-white" 
                                    />
                                </div>

                                {/* Marathi Designation */}
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs text-slate-800">
                                        कर्मचाऱ्याचे पदनाम (मराठी) *
                                    </Label>
                                    <Input 
                                        name="emp_designation_marathi" 
                                        value={formData.emp_designation_marathi || ''} 
                                        onChange={(e) => handleEmployeeFieldChange('emp_designation_marathi', e.target.value)} 
                                        placeholder="उदा: लेखा लिपिक" 
                                        className="bg-white border-slate-200" 
                                    />
                                </div>

                                {/* English Designation */}
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs text-slate-800">
                                        Designation (English)
                                    </Label>
                                    <Input 
                                        name="emp_designation_english" 
                                        value={formData.emp_designation_english || ''} 
                                        onChange={(e) => handleEmployeeFieldChange('emp_designation_english', e.target.value)} 
                                        placeholder="Ex: Account Clerk" 
                                        className="bg-white" 
                                    />
                                </div>


                                {/* Offices and Work Place */}
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs text-blue-900">
                                        कार्यालयाचे नाव (मराठी) *
                                    </Label>
                                    <Input name="office_name_marathi" value={formData.office_name_marathi} onChange={handleInputChange} placeholder="उदा: जिल्हाधिकारी कार्यालय, पुणे" className="bg-white border-blue-200" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Office Name (English)</Label>
                                    <Input name="office_name_english" value={formData.office_name_english || ''} onChange={handleInputChange} placeholder="Ex: Collectorate Office, Pune" className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs text-blue-900">
                                        कामाचे ठिकाण (मराठी)
                                    </Label>
                                    <Input name="work_place_marathi" value={formData.work_place_marathi || ''} onChange={handleInputChange} placeholder="उदा: पुणे" className="bg-white border-blue-200" />
                                </div>

                                {/* Dates and Addresses */}
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Date of Appointment (नियुक्ती दिनांक) - DD/MM/YYYY</Label>
                                    <DateInput name="appointment_date" value={formData.appointment_date} onChange={handleInputChange} className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Date of Retirement (सेवानिवृत्ती दिनांक) - DD/MM/YYYY</Label>
                                    <DateInput name="retirement_date" value={formData.retirement_date || ''} onChange={handleInputChange} className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Certificate Place (स्थळ)</Label>
                                    <Input name="cert_place" value={formData.cert_place || ''} onChange={handleInputChange} placeholder="उदा: पुणे" className="bg-white" />
                                </div>

                                <div className="space-y-1.5 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-slate-700 font-semibold text-xs text-blue-900">राहण्याचा पत्ता (मराठी)</Label>
                                        <Input name="res_address_marathi" value={formData.res_address_marathi || ''} onChange={handleInputChange} placeholder="उदा: प्लॉट क्र. २४, कोथरूड, पुणे" className="bg-white border-blue-200" />
                                    </div>
                                    <div>
                                        <Label className="text-slate-700 font-semibold text-xs">Residential Address (English)</Label>
                                        <Input name="res_address_english" value={formData.res_address_english} onChange={handleInputChange} placeholder="Ex: Plot 24, Kothrud, Pune" className="bg-white" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Section B: Patient & Hospital Details */}
                        <Card className="shadow-md border-2 border-indigo-200 overflow-hidden">
                            <CardHeader className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3.5 px-4">
                                <CardTitle className="text-white flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold">
                                    <span className="flex items-center gap-2">
                                        <Stethoscope size={18} className="shrink-0" />
                                        II. Patient & Hospitalization Details
                                    </span>
                                    {hospitalizationDays !== null && hospitalizationDays > 0 && (
                                        <span className="text-xs bg-white/20 text-white font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                            <Clock size={12} /> Stay: {hospitalizationDays} Days
                                        </span>
                                    )}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs text-indigo-900">रुग्णाचे नाव (मराठी) *</Label>
                                    <Input name="patient_name_marathi" value={formData.patient_name_marathi || formData.patient_name || ''} onChange={(e) => {
                                        setFormData(prev => ({ ...prev, patient_name_marathi: e.target.value, patient_name: e.target.value }));
                                    }} placeholder="उदा: राजेश वि. देशमुख" className="bg-white border-indigo-200" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Patient Name (English) *</Label>
                                    <Input name="patient_name_english" value={formData.patient_name_english} onChange={handleInputChange} placeholder="Ex: Rajesh V. Deshmukh" className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Relationship with Employee (नाते)</Label>
                                    <select 
                                        name="patient_relation" 
                                        value={formData.patient_relation} 
                                        onChange={handleInputChange} 
                                        className="w-full h-10 px-3 py-2 text-sm bg-white border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                    >
                                        <option value="Self">Self (स्वतः)</option>
                                        <option value="Wife">Wife (पत्नी)</option>
                                        <option value="Husband">Husband (पती)</option>
                                        <option value="Son">Son (मुलगा)</option>
                                        <option value="Daughter">Daughter (मुलगी)</option>
                                        <option value="Father">Father (वडील)</option>
                                        <option value="Mother">Mother (आई)</option>
                                        <option value="Other">Other Dependent (इतर अवलंबून)</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Patient Age (वय - वर्षे)</Label>
                                    <Input name="patient_age" type="number" value={formData.patient_age} onChange={handleInputChange} placeholder="Ex: 36" className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Place of Illness (आजाराचे ठिकाण)</Label>
                                    <Input name="place_of_illness" value={formData.place_of_illness} onChange={handleInputChange} placeholder="Ex: Pune" className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Treating Doctor (उपचार करणारे डॉक्टर)</Label>
                                    <Input name="treating_doctor_name_english" value={formData.treating_doctor_name_english} onChange={handleInputChange} placeholder="Ex: Dr. Suresh N. Patil" className="bg-white" />
                                </div>

                                <div className="space-y-1.5 lg:col-span-2">
                                    <Label className="text-slate-700 font-semibold text-xs">Hospital Name & Address (रुग्णालयाचे नाव व पत्ता)</Label>
                                    <Input name="hospital_name_english" value={formData.hospital_name_english} onChange={handleInputChange} placeholder="Ex: Sahyadri Speciality Hospital, Pune" className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs text-indigo-900">रुग्णालयाचे नाव (मराठी)</Label>
                                    <Input name="hospital_name_marathi" value={formData.hospital_name_marathi || ''} onChange={handleInputChange} placeholder="उदा: सह्याद्री हॉस्पिटल, पुणे" className="bg-white border-indigo-200" />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Admission Date (दाखल दिनांक) - DD/MM/YYYY</Label>
                                    <DateInput name="admit_date_from" value={formData.admit_date_from} onChange={handleInputChange} className="bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-slate-700 font-semibold text-xs">Discharge Date (सुट्टी दिनांक) - DD/MM/YYYY</Label>
                                    <DateInput name="admit_date_to" value={formData.admit_date_to} onChange={handleInputChange} className="bg-white" />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Section C: Dependent Family Members */}
                        <Card className="shadow-md border-2 border-emerald-200 overflow-hidden">
                            <CardHeader className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3.5 px-4">
                                <CardTitle className="text-white flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold">
                                    <span className="flex items-center gap-2">
                                        <Users size={18} className="shrink-0" />
                                        III. Dependent Family Members
                                    </span>
                                    <span className="text-[11px] bg-white/20 text-white px-2.5 py-0.5 rounded-full font-semibold">Form-C Details</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-4 space-y-3">
                                <p className="text-xs text-slate-500">
                                    Enter eligible family members wholly dependent on the employee as per Maharashtra Medical Attendance Rules.
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                                    {[
                                        { num: 1, nameKey: 'm_name_1', relKey: 'm_rel_1', ageKey: 'm_age_1', defRel: 'Wife/Husband' },
                                        { num: 2, nameKey: 'm_name_2', relKey: 'm_rel_2', ageKey: 'm_age_2', defRel: 'Child 1' },
                                        { num: 3, nameKey: 'm_name_3', relKey: 'm_rel_3', ageKey: 'm_age_3', defRel: 'Child 2' },
                                        { num: 4, nameKey: 'm_name_4', relKey: 'm_rel_4', ageKey: 'm_age_4', defRel: 'Parent' },
                                    ].map((m) => (
                                        <div key={m.num} className="bg-white p-3 rounded-lg border border-slate-200 space-y-2">
                                            <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                                                <span>Member {m.num}</span>
                                                <span className="text-[10px] text-slate-400 font-normal">{m.defRel}</span>
                                            </div>
                                            <Input 
                                                name={m.nameKey} 
                                                value={(formData as any)[m.nameKey] || ''} 
                                                onChange={handleInputChange} 
                                                placeholder="Full Name" 
                                                className="h-8 text-xs bg-slate-50/50" 
                                            />
                                            <div className="grid grid-cols-2 gap-2">
                                                <Input 
                                                    name={m.relKey} 
                                                    value={(formData as any)[m.relKey] || ''} 
                                                    onChange={handleInputChange} 
                                                    placeholder="Relation" 
                                                    className="h-8 text-xs bg-slate-50/50" 
                                                />
                                                <Input 
                                                    name={m.ageKey} 
                                                    type="number"
                                                    value={(formData as any)[m.ageKey] || ''} 
                                                    onChange={handleInputChange} 
                                                    placeholder="Age" 
                                                    className="h-8 text-xs bg-slate-50/50" 
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex justify-end pt-4 border-t border-slate-100">
                                    <Button 
                                        type="button" 
                                        onClick={() => setActiveTab('stay')} 
                                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 flex items-center gap-2 cursor-pointer"
                                    >
                                        Next: Room Charges & Bed Rent <ArrowRight size={18} />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Step 2: Stay Rates - Automatic Real-Time Calculation */}
                    <TabsContent value="stay" className="m-0 space-y-6">
                        <Card className="shadow-lg border-2 border-teal-200 overflow-hidden">
                            <CardHeader className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white py-3.5 px-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <CardTitle className="text-white flex items-center gap-2 text-sm sm:text-base font-bold">
                                        <HeartPulse size={18} className="shrink-0" /> 
                                        Hospital Room Rent & Bed Charges
                                    </CardTitle>
                                    <span className="text-[11px] font-semibold bg-white/20 text-white px-2.5 py-1 rounded-full self-start sm:self-auto">
                                        Days × Rate = Total Claimed
                                    </span>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-4 space-y-3">
                                <div className="sm:hidden text-[11px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 rounded-lg px-3 py-1.5 text-center">
                                    ← Slide table left / right to view Rate, Total & Admissible →
                                </div>
                                <div className="overflow-x-auto rounded-xl border border-slate-200">
                                    <table className="w-full min-w-[640px] text-xs sm:text-sm text-left border-collapse [&_th]:border-b [&_th]:border-slate-200 [&_td]:border-b [&_td]:border-slate-100">
                                        <thead className="bg-slate-100 text-slate-700">
                                            <tr>
                                                <th className="px-3 py-2.5 sticky left-0 z-10 bg-slate-100 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">Ward Category</th>
                                                <th className="px-3 py-2.5 whitespace-nowrap">Limit</th>
                                                <th className="px-3 py-2.5 whitespace-nowrap">Days</th>
                                                <th className="px-3 py-2.5 whitespace-nowrap">Daily Rate (₹)</th>
                                                <th className="px-3 py-2.5 whitespace-nowrap">Total Claimed (₹)</th>
                                                <th className="px-3 py-2.5 text-right whitespace-nowrap">Admissible (₹)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {[
                                                { label: 'General Ward', limit: '95% Admissible', prefix: 'gw' as const, factor: 0.95 },
                                                { label: 'Semi-Private Room', limit: '90% Admissible', prefix: 'semi' as const, factor: 0.90 },
                                                { label: 'Private Room', limit: '75% Admissible', prefix: 'pvt' as const, factor: 0.75 },
                                                { label: 'ICU / ICCU', limit: '100% Admissible', prefix: 'icu' as const, factor: 1.0 },
                                            ].map((ward) => {
                                                const dVal = Number(formData[`${ward.prefix}_days` as keyof MedicalFormData]) || 0;
                                                const rVal = Number(formData[`${ward.prefix}_rates` as keyof MedicalFormData]) || 0;
                                                const rawTotal = formData[`${ward.prefix}_total` as keyof MedicalFormData];
                                                
                                                // Automatic dynamic display: if total exists use it, otherwise compute immediately
                                                const totalVal = (rawTotal !== '' && rawTotal !== undefined) 
                                                    ? Number(rawTotal) || 0 
                                                    : (dVal > 0 && rVal > 0 ? dVal * rVal : 0);
                                                
                                                const admVal = totalVal * ward.factor;

                                                return (
                                                    <tr key={ward.prefix} className="hover:bg-slate-50/80 bg-white">
                                                        <td className="px-3 py-2.5 font-semibold text-slate-800 sticky left-0 z-10 bg-white shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)] whitespace-nowrap">{ward.label}</td>
                                                        <td className="px-3 py-2.5 text-slate-500 font-medium whitespace-nowrap">{ward.limit}</td>
                                                        <td className="px-3 py-2.5">
                                                            <Input 
                                                                type="number" 
                                                                value={formData[`${ward.prefix}_days` as keyof MedicalFormData] as string} 
                                                                onChange={(e) => handleRoomChange(ward.prefix, 'days', e.target.value)} 
                                                                placeholder="0"
                                                                className="w-20 bg-white h-9" 
                                                            />
                                                        </td>
                                                        <td className="px-3 py-2.5">
                                                            <Input 
                                                                type="number" 
                                                                value={formData[`${ward.prefix}_rates` as keyof MedicalFormData] as string} 
                                                                onChange={(e) => handleRoomChange(ward.prefix, 'rates', e.target.value)} 
                                                                placeholder="0"
                                                                className="w-24 bg-white h-9" 
                                                            />
                                                        </td>
                                                        <td className="px-3 py-2.5">
                                                            <Input 
                                                                type="number" 
                                                                value={totalVal > 0 ? totalVal : (formData[`${ward.prefix}_total` as keyof MedicalFormData] as string)} 
                                                                onChange={(e) => handleRoomChange(ward.prefix, 'total', e.target.value)} 
                                                                placeholder="0"
                                                                className="w-28 bg-slate-50 font-bold text-blue-900 h-9" 
                                                            />
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right font-semibold text-emerald-700 whitespace-nowrap tabular-nums">
                                                            ₹ {admVal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                        <tfoot className="bg-slate-100 font-bold text-slate-800">
                                            <tr>
                                                <td colSpan={4} className="px-4 py-3 text-right">Total Room Rent:</td>
                                                <td className="px-4 py-3 text-blue-900">₹ {totals.stay_total.toLocaleString('en-IN')}</td>
                                                <td className="px-4 py-3 text-right text-emerald-700">₹ {totals.admissible_stay.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                                <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                                    <Button type="button" variant="outline" onClick={() => setActiveTab('employee')} className="font-semibold flex items-center gap-2 cursor-pointer">
                                        <ArrowLeft size={16} /> Patient Info
                                    </Button>
                                    <Button type="button" onClick={() => setActiveTab('receipts')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 flex items-center gap-2 cursor-pointer">
                                        Next: Meds & Path <ArrowRight size={18} />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Step 3: Receipts (Pathology and Medicines) */}
                    <TabsContent value="receipts" className="m-0 space-y-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Pathology */}
                            <Card className="shadow-md border-2 border-purple-200 overflow-hidden flex flex-col justify-between">
                                <div>
                                    <CardHeader className="bg-gradient-to-r from-purple-600 to-violet-600 text-white py-3.5 px-4">
                                        <CardTitle className="text-white text-sm sm:text-base font-bold flex flex-wrap items-center justify-between gap-2">
                                            <span className="flex items-center gap-2">
                                                <Receipt size={18} className="shrink-0" />
                                                Pathology & Lab Tests
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[11px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">
                                                    90% Adm
                                                </span>
                                                <span className="text-[11px] bg-white/20 text-white px-2 py-0.5 rounded-full font-semibold">
                                                    {formData.pathology_receipts?.length || 0} Bills
                                                </span>
                                            </div>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-5 space-y-4">
                                        {/* Add Form */}
                                        <div className="p-3.5 bg-purple-50/40 rounded-xl border border-purple-100/80 space-y-3">
                                            <div className="text-xs font-bold text-purple-900 uppercase tracking-wide">
                                                नवीन बिल जोडा / Add Pathology Bill
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                                <div className="sm:col-span-5">
                                                    <Input 
                                                        placeholder="Bill / Receipt No (उदा: LAB-10492)" 
                                                        value={newPathology.receipt_no} 
                                                        onChange={(e) => setNewPathology({...newPathology, receipt_no: e.target.value})} 
                                                        onKeyDown={(e) => { if (e.key === 'Enter') addPathology(); }}
                                                        className="bg-white text-sm" 
                                                    />
                                                </div>
                                                <div className="sm:col-span-4">
                                                    <DateInput 
                                                        value={newPathology.date} 
                                                        onChange={(e) => setNewPathology({...newPathology, date: e.target.value})} 
                                                        onKeyDown={(e) => { if (e.key === 'Enter') addPathology(); }}
                                                        className="bg-white text-sm" 
                                                    />
                                                </div>
                                                <div className="sm:col-span-3">
                                                    <Input 
                                                        type="number" 
                                                        placeholder="₹ Amount" 
                                                        value={newPathology.amount} 
                                                        onChange={(e) => setNewPathology({...newPathology, amount: e.target.value})} 
                                                        onKeyDown={(e) => { if (e.key === 'Enter') addPathology(); }}
                                                        className="bg-white text-sm font-semibold" 
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex justify-end">
                                                <Button 
                                                    type="button" 
                                                    onClick={addPathology} 
                                                    className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs px-4 py-2 h-auto flex items-center gap-1.5 rounded-lg cursor-pointer shadow-sm"
                                                >
                                                    <Plus size={15} /> Add Pathology Bill
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Itemized Table */}
                                        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white">
                                            <div className="overflow-x-auto max-h-72">
                                                <table className="w-full text-left text-xs border-collapse">
                                                    <thead className="bg-slate-100 text-slate-700 uppercase font-bold sticky top-0 border-b border-slate-200">
                                                        <tr>
                                                            <th className="py-2.5 px-3 text-center w-12">#</th>
                                                            <th className="py-2.5 px-3">Bill / Receipt No</th>
                                                            <th className="py-2.5 px-3 text-center w-28">Date</th>
                                                            <th className="py-2.5 px-3 text-right w-28">Amount (₹)</th>
                                                            <th className="py-2.5 px-3 text-center w-14">Action</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {!formData.pathology_receipts || formData.pathology_receipts.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                                                                    कोणतेही बिल प्रविष्ट केलेले नाही / No pathology bills added yet
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            formData.pathology_receipts.map((r, i) => (
                                                                <tr key={i} className="hover:bg-purple-50/30 transition-colors">
                                                                    <td className="py-2.5 px-3 text-center font-bold text-slate-500">{i + 1}</td>
                                                                    <td className="py-2.5 px-3 font-semibold text-slate-800">{r.receipt_no}</td>
                                                                    <td className="py-2.5 px-3 text-center text-slate-600 font-medium">
                                                                        {formatDateDisplay(r.date)}
                                                                    </td>
                                                                    <td className="py-2.5 px-3 text-right font-bold text-purple-700">
                                                                        ₹ {Number(r.amount).toLocaleString('en-IN')}
                                                                    </td>
                                                                    <td className="py-2.5 px-3 text-center">
                                                                        <Button 
                                                                            type="button" 
                                                                            variant="ghost" 
                                                                            size="sm" 
                                                                            onClick={() => removePathology(i)} 
                                                                            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-7 w-7 p-0 cursor-pointer rounded-full"
                                                                            title="Delete receipt"
                                                                        >
                                                                            <Trash2 size={14} />
                                                                        </Button>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Totals Summary Footer */}
                                            <div className="bg-purple-50/70 p-3 border-t border-purple-100 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs font-semibold">
                                                <span className="text-purple-900 font-bold">
                                                    Total Claim: <span className="text-purple-700 text-sm font-extrabold ml-1">₹ {totals.path_total.toLocaleString('en-IN')}</span>
                                                </span>
                                                <span className="text-emerald-800 font-bold">
                                                    Admissible (90%): <span className="text-emerald-700 text-sm font-extrabold ml-1">₹ {totals.admissible_path.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                                                </span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </div>
                            </Card>

                            {/* Medicines */}
                            <Card className="shadow-md border-2 border-emerald-200 overflow-hidden flex flex-col justify-between">
                                <div>
                                    <CardHeader className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3.5 px-4">
                                        <CardTitle className="text-white text-sm sm:text-base font-bold flex flex-wrap items-center justify-between gap-2">
                                            <span className="flex items-center gap-2">
                                                <Receipt size={18} className="shrink-0" />
                                                Medicine & Pharmacy
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[11px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">
                                                    90% Adm
                                                </span>
                                                <span className="text-[11px] bg-white/20 text-white px-2 py-0.5 rounded-full font-semibold">
                                                    {formData.medicine_receipts?.length || 0} Bills
                                                </span>
                                            </div>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-5 space-y-4">
                                        {/* Add Form */}
                                        <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-100/80 space-y-3">
                                            <div className="text-xs font-bold text-emerald-900 uppercase tracking-wide">
                                                नवीन औषध बिल जोडा / Add Medicine Bill
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                                <div className="sm:col-span-5">
                                                    <Input 
                                                        placeholder="Bill / Cash Memo No (उदा: MED-78901)" 
                                                        value={newMedicine.receipt_no} 
                                                        onChange={(e) => setNewMedicine({...newMedicine, receipt_no: e.target.value})} 
                                                        onKeyDown={(e) => { if (e.key === 'Enter') addMedicine(); }}
                                                        className="bg-white text-sm" 
                                                    />
                                                </div>
                                                <div className="sm:col-span-4">
                                                    <DateInput 
                                                        value={newMedicine.date} 
                                                        onChange={(e) => setNewMedicine({...newMedicine, date: e.target.value})} 
                                                        onKeyDown={(e) => { if (e.key === 'Enter') addMedicine(); }}
                                                        className="bg-white text-sm" 
                                                    />
                                                </div>
                                                <div className="sm:col-span-3">
                                                    <Input 
                                                        type="number" 
                                                        placeholder="₹ Amount" 
                                                        value={newMedicine.amount} 
                                                        onChange={(e) => setNewMedicine({...newMedicine, amount: e.target.value})} 
                                                        onKeyDown={(e) => { if (e.key === 'Enter') addMedicine(); }}
                                                        className="bg-white text-sm font-semibold" 
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex justify-end">
                                                <Button 
                                                    type="button" 
                                                    onClick={addMedicine} 
                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2 h-auto flex items-center gap-1.5 rounded-lg cursor-pointer shadow-sm"
                                                >
                                                    <Plus size={15} /> Add Medicine Bill
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Itemized Table */}
                                        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white">
                                            <div className="overflow-x-auto max-h-72">
                                                <table className="w-full text-left text-xs border-collapse">
                                                    <thead className="bg-slate-100 text-slate-700 uppercase font-bold sticky top-0 border-b border-slate-200">
                                                        <tr>
                                                            <th className="py-2.5 px-3 text-center w-12">#</th>
                                                            <th className="py-2.5 px-3">Bill / Cash Memo No</th>
                                                            <th className="py-2.5 px-3 text-center w-28">Date</th>
                                                            <th className="py-2.5 px-3 text-right w-28">Amount (₹)</th>
                                                            <th className="py-2.5 px-3 text-center w-14">Action</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {!formData.medicine_receipts || formData.medicine_receipts.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                                                                    कोणतेही बिल प्रविष्ट केलेले नाही / No medicine bills added yet
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            formData.medicine_receipts.map((r, i) => (
                                                                <tr key={i} className="hover:bg-emerald-50/30 transition-colors">
                                                                    <td className="py-2.5 px-3 text-center font-bold text-slate-500">{i + 1}</td>
                                                                    <td className="py-2.5 px-3 font-semibold text-slate-800">{r.receipt_no}</td>
                                                                    <td className="py-2.5 px-3 text-center text-slate-600 font-medium">
                                                                        {formatDateDisplay(r.date)}
                                                                    </td>
                                                                    <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                                                                        ₹ {Number(r.amount).toLocaleString('en-IN')}
                                                                    </td>
                                                                    <td className="py-2.5 px-3 text-center">
                                                                        <Button 
                                                                            type="button" 
                                                                            variant="ghost" 
                                                                            size="sm" 
                                                                            onClick={() => removeMedicine(i)} 
                                                                            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-7 w-7 p-0 cursor-pointer rounded-full"
                                                                            title="Delete receipt"
                                                                        >
                                                                            <Trash2 size={14} />
                                                                        </Button>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Totals Summary Footer */}
                                            <div className="bg-emerald-50/70 p-3 border-t border-emerald-100 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs font-semibold">
                                                <span className="text-emerald-900 font-bold">
                                                    Total Claim: <span className="text-emerald-700 text-sm font-extrabold ml-1">₹ {totals.med_total.toLocaleString('en-IN')}</span>
                                                </span>
                                                <span className="text-emerald-800 font-bold">
                                                    Admissible (90%): <span className="text-emerald-700 text-sm font-extrabold ml-1">₹ {totals.admissible_meds.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                                                </span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </div>
                            </Card>
                        </div>

                        <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                            <Button type="button" variant="outline" onClick={() => setActiveTab('stay')} className="font-semibold flex items-center gap-2 cursor-pointer">
                                <ArrowLeft size={16} /> Room Charges
                            </Button>
                            <Button type="button" onClick={() => setActiveTab('formd')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 flex items-center gap-2 cursor-pointer">
                                Next: Form D Procedures <ArrowRight size={18} />
                            </Button>
                        </div>
                    </TabsContent>

                    {/* Step 4: Form D (Procedural) Categorized & Perfectly Placed */}
                    <TabsContent value="formd" className="m-0 space-y-6">
                        {/* Group 1: Surgical & OT */}
                        <Card className="shadow-md border-2 border-blue-200 overflow-hidden">
                            <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 px-4">
                                <CardTitle className="text-white flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold">
                                    <span className="flex items-center gap-2">
                                        <Activity size={18} className="shrink-0" />
                                        1. Surgical & OT Charges
                                    </span>
                                    <span className="text-[11px] bg-white/20 text-white px-2.5 py-0.5 rounded-full font-bold">90% Adm</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Surgeon Operation Fees (₹)</Label><Input type="number" name="surgeon_charges" value={formData.surgeon_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Assistant Surgeon Charges (₹)</Label><Input type="number" name="asst_surgeon_charges" value={formData.asst_surgeon_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Anesthesia Charges (₹)</Label><Input type="number" name="anesthesia_charges" value={formData.anesthesia_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Operation Theatre (OT) (₹)</Label><Input type="number" name="ot_charges" value={formData.ot_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">OT Assistant & Nursing (₹)</Label><Input type="number" name="ot_assistant_charges" value={formData.ot_assistant_charges} onChange={handleInputChange} className="bg-white" /></div>
                            </CardContent>
                        </Card>

                        {/* Group 2: Hospital Care & Doctor Visits */}
                        <Card className="shadow-md border-2 border-indigo-200 overflow-hidden">
                            <CardHeader className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3.5 px-4">
                                <CardTitle className="text-white flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold">
                                    <span className="flex items-center gap-2">
                                        <Stethoscope size={18} className="shrink-0" />
                                        2. Hospital Care & Visits
                                    </span>
                                    <span className="text-[11px] bg-white/20 text-white px-2.5 py-0.5 rounded-full font-bold">90% Adm</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Admission / Registration (₹)</Label><Input type="number" name="admission_charges" value={formData.admission_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Resident Medical Officer (RMO) (₹)</Label><Input type="number" name="rmo_charges" value={formData.rmo_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Nursing Care Charges (₹)</Label><Input type="number" name="nursing_charges" value={formData.nursing_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Doctor Routine Visits (₹)</Label><Input type="number" name="doctor_visit_charges" value={formData.doctor_visit_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Specialist / Consultation Visits (₹)</Label><Input type="number" name="special_visit_charges" value={formData.special_visit_charges} onChange={handleInputChange} className="bg-white" /></div>
                            </CardContent>
                        </Card>

                        {/* Group 3: Diagnostics & Ancillary */}
                        <Card className="shadow-md border-2 border-emerald-200 overflow-hidden">
                            <CardHeader className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3.5 px-4">
                                <CardTitle className="text-white flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold">
                                    <span className="flex items-center gap-2">
                                        <HeartPulse size={18} className="shrink-0" />
                                        3. Diagnostics & Ancillary
                                    </span>
                                    <span className="text-[11px] bg-white/20 text-white px-2.5 py-0.5 rounded-full font-bold">90% Adm</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Radiology (X-Ray / CT / MRI) (₹)</Label><Input type="number" name="radiology_charges" value={formData.radiology_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Oxygen / Monitor / IV Infusion (₹)</Label><Input type="number" name="oxygen_charges" value={formData.oxygen_charges} onChange={handleInputChange} className="bg-white" /></div>
                                <div className="space-y-1.5"><Label className="text-slate-700 font-semibold text-xs">Other Ancillary Charges (₹)</Label><Input type="number" name="other_charges" value={formData.other_charges} onChange={handleInputChange} className="bg-white" /></div>
                            </CardContent>
                        </Card>

                        {/* Form D Total Banner */}
                        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 shadow-lg">
                            <span className="font-extrabold text-lg">Total Form D Operative & Procedural Charges:</span>
                            <div className="flex items-center gap-6">
                                <div className="text-right">
                                    <div className="text-xs text-blue-200">Claimed Amount</div>
                                    <div className="text-xl font-black text-amber-300">₹ {totals.procedural_total.toLocaleString('en-IN')}</div>
                                </div>
                                <div className="text-right border-l border-blue-700 pl-6">
                                    <div className="text-xs text-blue-200">Admissible (90%)</div>
                                    <div className="text-xl font-black text-emerald-300">₹ {totals.admissible_procedural.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-2">
                            <Button type="button" variant="outline" onClick={() => setActiveTab('receipts')} className="font-semibold flex items-center gap-2 cursor-pointer">
                                <ArrowLeft size={16} /> Meds & Path
                            </Button>
                            <Button type="button" onClick={() => setActiveTab('summary')} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 flex items-center gap-2 cursor-pointer">
                                Next: Summary & Export <ArrowRight size={18} />
                            </Button>
                        </div>
                    </TabsContent>

                    {/* Step 5: Summary & Export */}
                    <TabsContent value="summary" className="m-0 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Card className="bg-blue-50 border-blue-200 shadow-sm">
                                <CardContent className="p-4">
                                    <div className="text-xs font-bold text-blue-600 uppercase">Room Rent Claim</div>
                                    <div className="text-2xl font-black text-blue-900 mt-1">₹ {totals.stay_total.toLocaleString('en-IN')}</div>
                                    <div className="text-xs text-emerald-700 font-semibold mt-1">Adm: ₹ {totals.admissible_stay.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                                </CardContent>
                            </Card>
                            <Card className="bg-indigo-50 border-indigo-200 shadow-sm">
                                <CardContent className="p-4">
                                    <div className="text-xs font-bold text-indigo-600 uppercase">Form D Procedural</div>
                                    <div className="text-2xl font-black text-indigo-900 mt-1">₹ {totals.procedural_total.toLocaleString('en-IN')}</div>
                                    <div className="text-xs text-emerald-700 font-semibold mt-1">Adm: ₹ {totals.admissible_procedural.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                                </CardContent>
                            </Card>
                            <Card className="bg-purple-50 border-purple-200 shadow-sm">
                                <CardContent className="p-4">
                                    <div className="text-xs font-bold text-purple-600 uppercase">Pathology Tests</div>
                                    <div className="text-2xl font-black text-purple-900 mt-1">₹ {totals.path_total.toLocaleString('en-IN')}</div>
                                    <div className="text-xs text-emerald-700 font-semibold mt-1">Adm: ₹ {totals.admissible_path.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                                </CardContent>
                            </Card>
                            <Card className="bg-emerald-50 border-emerald-200 shadow-sm">
                                <CardContent className="p-4">
                                    <div className="text-xs font-bold text-emerald-600 uppercase">Medicines Claim</div>
                                    <div className="text-2xl font-black text-emerald-900 mt-1">₹ {totals.med_total.toLocaleString('en-IN')}</div>
                                    <div className="text-xs text-emerald-700 font-semibold mt-1">Adm: ₹ {totals.admissible_meds.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Receipts Breakdown Overview (देयके तपशील) */}
                        {((formData.pathology_receipts && formData.pathology_receipts.length > 0) || 
                          (formData.medicine_receipts && formData.medicine_receipts.length > 0)) && (
                            <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
                                <CardHeader className="bg-slate-50/80 border-b border-slate-200 py-3.5 px-5">
                                    <CardTitle className="text-slate-800 text-sm font-bold flex items-center justify-between">
                                        <span className="flex items-center gap-2">
                                            <Receipt size={16} className="text-blue-600" />
                                            Itemized Receipts Overview (संलग्न देयके तपशील)
                                        </span>
                                        <span className="text-xs bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full">
                                            {(formData.pathology_receipts?.length || 0) + (formData.medicine_receipts?.length || 0)} Bills Total
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Pathology Mini Table */}
                                    <div className="border border-purple-100 rounded-lg overflow-hidden">
                                        <div className="bg-purple-50 px-3 py-2 text-xs font-bold text-purple-900 border-b border-purple-100 flex justify-between items-center">
                                            <span>Pathology & Labs ({formData.pathology_receipts?.length || 0})</span>
                                            <span className="text-purple-700">Total: ₹ {totals.path_total.toLocaleString('en-IN')}</span>
                                        </div>
                                        <div className="max-h-48 overflow-y-auto">
                                            <table className="w-full text-xs">
                                                <thead className="bg-slate-50 text-slate-500 font-semibold border-b">
                                                    <tr>
                                                        <th className="py-1.5 px-2 text-center w-8">#</th>
                                                        <th className="py-1.5 px-2">Bill No</th>
                                                        <th className="py-1.5 px-2 text-center">Date</th>
                                                        <th className="py-1.5 px-2 text-right">Amount</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {!formData.pathology_receipts || formData.pathology_receipts.length === 0 ? (
                                                        <tr>
                                                            <td colSpan={4} className="py-4 text-center text-slate-400">No pathology bills</td>
                                                        </tr>
                                                    ) : (
                                                        formData.pathology_receipts.map((r, i) => (
                                                            <tr key={i} className="hover:bg-slate-50">
                                                                <td className="py-1.5 px-2 text-center text-slate-400 font-bold">{i + 1}</td>
                                                                <td className="py-1.5 px-2 font-semibold text-slate-800">{r.receipt_no}</td>
                                                                <td className="py-1.5 px-2 text-center text-slate-500">{formatDateDisplay(r.date)}</td>
                                                                <td className="py-1.5 px-2 text-right font-bold text-purple-700">₹ {Number(r.amount).toLocaleString('en-IN')}</td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Medicine Mini Table */}
                                    <div className="border border-emerald-100 rounded-lg overflow-hidden">
                                        <div className="bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 border-b border-emerald-100 flex justify-between items-center">
                                            <span>Pharmacy & Medicines ({formData.medicine_receipts?.length || 0})</span>
                                            <span className="text-emerald-700">Total: ₹ {totals.med_total.toLocaleString('en-IN')}</span>
                                        </div>
                                        <div className="max-h-48 overflow-y-auto">
                                            <table className="w-full text-xs">
                                                <thead className="bg-slate-50 text-slate-500 font-semibold border-b">
                                                    <tr>
                                                        <th className="py-1.5 px-2 text-center w-8">#</th>
                                                        <th className="py-1.5 px-2">Bill No</th>
                                                        <th className="py-1.5 px-2 text-center">Date</th>
                                                        <th className="py-1.5 px-2 text-right">Amount</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {!formData.medicine_receipts || formData.medicine_receipts.length === 0 ? (
                                                        <tr>
                                                            <td colSpan={4} className="py-4 text-center text-slate-400">No medicine bills</td>
                                                        </tr>
                                                    ) : (
                                                        formData.medicine_receipts.map((r, i) => (
                                                            <tr key={i} className="hover:bg-slate-50">
                                                                <td className="py-1.5 px-2 text-center text-slate-400 font-bold">{i + 1}</td>
                                                                <td className="py-1.5 px-2 font-semibold text-slate-800">{r.receipt_no}</td>
                                                                <td className="py-1.5 px-2 text-center text-slate-500">{formatDateDisplay(r.date)}</td>
                                                                <td className="py-1.5 px-2 text-right font-bold text-emerald-700">₹ {Number(r.amount).toLocaleString('en-IN')}</td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Proposal Consolidated Card */}
                        <Card className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white shadow-xl p-8 rounded-2xl">
                            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
                                <div className="space-y-3 text-center lg:text-left">
                                    <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-xs px-3 py-1 rounded-full font-bold">
                                        <CheckCircle2 size={14} /> Ready for Official Submission
                                    </div>
                                    <h3 className="text-3xl font-black text-white">
                                        Total Claim: <span className="text-amber-400">₹ {totals.grand_claim.toLocaleString('en-IN')}</span>
                                    </h3>
                                    <p className="text-slate-300 text-base">
                                        Sanctionable / Estimated Admissible Amount: 
                                        <span className="text-emerald-400 font-bold ml-2 text-xl">
                                            ₹ {totals.grand_admissible.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                        </span>
                                    </p>

                                    {!formData.emp_name_english && !formData.emp_name_marathi && (
                                        <div className="p-3 bg-amber-500/10 border border-amber-400/30 text-amber-200 rounded-xl text-xs font-medium">
                                            ⚠️ Notice: कृपया Tab 1 (Patient & Employee) मध्ये कर्मचाऱ्याचे नाव (Employee Name) प्रविष्ट करा.
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                                    {/* Direct Official Proposal PDF Generation & Download */}
                                    <Button 
                                        size="lg"
                                        onClick={handleDownloadPDF}
                                        disabled={isPdfGenerating || (!formData.emp_name_english && !formData.emp_name_marathi)}
                                        className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 h-auto text-sm sm:text-base cursor-pointer disabled:opacity-50"
                                    >
                                        {isPdfGenerating ? (
                                            <>
                                                <Loader2 size={20} className="animate-spin" />
                                                <span>Generating Proposal PDF...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Download size={20} />
                                                <span>Download Official Proposal (PDF)</span>
                                            </>
                                        )}
                                    </Button>

                                    {/* Preview / Print in New Tab */}
                                    <Button 
                                        size="lg"
                                        variant="outline"
                                        onClick={handlePreviewPDF}
                                        disabled={isPdfGenerating || (!formData.emp_name_english && !formData.emp_name_marathi)}
                                        className="bg-slate-800/90 hover:bg-slate-700 text-white border-slate-700 font-semibold py-3.5 px-5 rounded-xl transition-all flex items-center gap-2 h-auto text-base cursor-pointer disabled:opacity-50"
                                    >
                                        <Printer size={18} className="text-indigo-400" />
                                        <span>Preview / Print (PDF)</span>
                                    </Button>

                                    {/* Pre-filled Official Word DOCX Download */}
                                    <Button 
                                        size="lg"
                                        variant="outline"
                                        onClick={handleDownloadDocx}
                                        disabled={docxLoading || (!formData.emp_name_english && !formData.emp_name_marathi)}
                                        className="bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-slate-700 font-semibold py-3.5 px-5 rounded-xl transition-all flex items-center gap-2 h-auto text-base cursor-pointer disabled:opacity-50"
                                    >
                                        {docxLoading ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin text-blue-400" />
                                                <span>Generating Word...</span>
                                            </>
                                        ) : (
                                            <>
                                                <FileText size={18} className="text-blue-400" />
                                                <span>Download Word (.docx)</span>
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </Card>

                        <div className="flex justify-start pt-2">
                            <Button type="button" variant="outline" onClick={() => setActiveTab('formd')} className="font-semibold flex items-center gap-2 cursor-pointer">
                                <ArrowLeft size={16} /> Back to Form D Procedures
                            </Button>
                        </div>
                    </TabsContent>
                </Tabs>
                <TargetedOffers context="medical" className="mt-6" />
            </div>
        </div>
    );
}
