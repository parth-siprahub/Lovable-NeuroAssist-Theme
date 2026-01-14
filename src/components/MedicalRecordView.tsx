import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { ArrowLeft, FileText, CheckCircle, User, Calendar, Printer } from "lucide-react";
import { format } from "date-fns";

interface MedicalRecordViewProps {
    consultation: any;
    role: "DOCTOR" | "PATIENT";
    onBack: () => void;
}

export function MedicalRecordView({ consultation, role, onBack }: MedicalRecordViewProps) {
    if (!consultation) return null;

    const getPatientName = (c: any) => {
        const p = c.patient_profile || c.patient?.patient_profile || c.appointment?.patient?.patient_profile;
        return p ? `${p.first_name} ${p.last_name}` : "Unknown Patient";
    };

    const getDoctorName = (c: any) => {
        const d = c.doctor_profile || c.doctor?.doctor_profile;
        return d ? `${d.first_name} ${d.last_name}` : "Unknown Doctor";
    };

    const displayName = role === "DOCTOR" ? getPatientName(consultation) : getDoctorName(consultation);
    const displayLabel = role === "DOCTOR" ? "Patient" : "Doctor";
    const dateStr = consultation.end_time || consultation.created_at;

    return (
        <div className="h-full flex flex-col space-y-6 animate-in slide-in-from-right-4 duration-500 max-w-6xl mx-auto w-full p-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4 mr-1" /> Back
                    </Button>
                    <div>
                        <h2 className="text-2xl font-bold flex items-center gap-2">
                            Medical Record <Badge variant="outline" className="text-green-600 border-green-200">Finalized</Badge>
                        </h2>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                            <span className="flex items-center gap-1">
                                <User className="h-3 w-3" /> {displayLabel}: {displayName}
                            </span>
                            <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> {dateStr ? format(new Date(dateStr), "PPP p") : "N/A"}
                            </span>
                            <span className="font-mono text-xs">ID: {consultation.id.slice(0, 8)}</span>
                        </div>
                    </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                    <Printer className="h-4 w-4 mr-2" /> Print Record
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: SOAP Note (Read Only) */}
                <Card className="col-span-2 border-none shadow-md bg-slate-50/50">
                    <CardHeader className="py-4 border-b bg-white rounded-t-xl">
                        <CardTitle className="text-base font-bold flex items-center gap-2 text-primary">
                            <FileText className="h-4 w-4" /> SOAP Documentation
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-250px)]">
                        {consultation.soap_note?.soap_json?.soap_note ? (
                            <>
                                <div>
                                    <Label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Subjective</Label>
                                    <div className="bg-white p-3 rounded-md border text-sm leading-relaxed whitespace-pre-wrap">
                                        {consultation.soap_note.soap_json.soap_note.subjective}
                                    </div>
                                </div>
                                <div>
                                    <Label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Objective</Label>
                                    <div className="bg-white p-3 rounded-md border text-sm leading-relaxed whitespace-pre-wrap">
                                        {consultation.soap_note.soap_json.soap_note.objective}
                                    </div>
                                </div>
                                <div>
                                    <Label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Assessment</Label>
                                    <div className="bg-white p-3 rounded-md border text-sm leading-relaxed whitespace-pre-wrap">
                                        {consultation.soap_note.soap_json.soap_note.assessment}
                                    </div>
                                </div>
                                <div>
                                    <Label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Plan</Label>
                                    <div className="bg-white p-3 rounded-md border text-sm leading-relaxed whitespace-pre-wrap">
                                        {consultation.soap_note.soap_json.soap_note.plan}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-10 text-muted-foreground">
                                No SOAP note recorded for this consultation.
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Right: Clinical Summary */}
                <div className="space-y-6">
                    <Card className="border-green-100 shadow-sm">
                        <CardHeader className="py-3 bg-green-50/50 border-b border-green-100">
                            <CardTitle className="text-sm font-bold flex items-center gap-2 text-green-800">
                                <CheckCircle className="h-4 w-4" /> Clinical Outcomes
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-5 space-y-5">
                            <div>
                                <Label className="text-xs font-bold uppercase text-muted-foreground">Primary Diagnosis</Label>
                                <div className="mt-1 font-medium text-slate-800">
                                    {consultation.diagnosis || "No diagnosis recorded"}
                                </div>
                            </div>
                            <div>
                                <Label className="text-xs font-bold uppercase text-muted-foreground">Prescription</Label>
                                <div className="mt-1 bg-slate-50 p-2 rounded border text-sm font-mono text-slate-700 min-h-[60px]">
                                    {consultation.prescription || "No medications prescribed"}
                                </div>
                            </div>

                            {/* Private Notes - DOCTOR only */}
                            {role === "DOCTOR" && (
                                <div>
                                    <Label className="text-xs font-bold uppercase text-muted-foreground">Private Notes</Label>
                                    <div className="mt-1 text-sm text-slate-500 italic">
                                        {consultation.notes || "No private notes"}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Meta Info */}
                    <Card>
                        <CardContent className="p-5 text-sm space-y-3 text-muted-foreground">
                            <div className="flex justify-between">
                                <span>Status:</span>
                                <Badge variant="secondary">Completed</Badge>
                            </div>

                            <div className="flex justify-between">
                                <span>Last Updated:</span>
                                <span>{dateStr ? format(new Date(dateStr), "PP") : "N/A"}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
