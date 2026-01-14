import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { AudioRecorder } from "@/components/audio/AudioRecorder";
import { TranscriptView } from "@/components/audio/TranscriptView";
import { PreConsultationBrief } from "./PreConsultationBrief";
import { SafetyAlerts } from "./SafetyAlerts";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
    FileText,
    BrainCircuit,
    CheckCircle,
    ChevronRight,
    ChevronLeft,
    Stethoscope,
    AlertCircle,
    Save,
    Sparkles,
    Loader2,
    LayoutDashboard,
    Mic,
    RefreshCw,
    ExternalLink
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ActiveConsultationProps {
    consultationId: string | null;
    patientName: string | null;
    onComplete: () => void;
}

// Refactored to 3 Steps
type Step = 1 | 2 | 3;

export function ActiveConsultation({ consultationId, patientName, onComplete }: ActiveConsultationProps) {
    const [loading, setLoading] = useState(false);
    const [consultation, setConsultation] = useState<any>(null);
    const [currentStep, setCurrentStep] = useState<Step>(1);

    // Intake Summary state (patient's pre-visit recording)
    const [intakeData, setIntakeData] = useState<{
        has_intake: boolean;
        intake_audio_url: string | null;
        intake_transcript: string | null;
        intake_transcript_edited: string | null;
        recorded_at: string | null;
        source: string;
    } | null>(null);
    const [loadingIntake, setLoadingIntake] = useState(false);

    // Clinical Data
    const [notes, setNotes] = useState("");
    const [diagnosis, setDiagnosis] = useState("");
    const [prescription, setPrescription] = useState("");
    const [safetyWarnings, setSafetyWarnings] = useState<any[]>([]);

    // AI & Transcription State
    const [aiStatus, setAiStatus] = useState<"idle" | "processing" | "transcript_ready" | "soap_ready">("idle");
    const [transcriptionText, setTranscriptionText] = useState("");
    const [diarizationEnabled, setDiarizationEnabled] = useState(true);
    const [utterances, setUtterances] = useState<Array<{ speaker: "DOCTOR" | "PATIENT" | "UNKNOWN", text: string, start?: number, end?: number }>>([]);

    // Warn on Refresh if unsaved changes
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            // Warn if we have a transcript that might be lost
            if (transcriptionText && currentStep === 2) {
                e.preventDefault();
                e.returnValue = ''; // Trigger browser confirmation
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [transcriptionText, currentStep]);


    // NOTE: Polling removed - transcription is now synchronous via /transcribe endpoint

    // Fetch Data on Selection
    useEffect(() => {
        if (consultationId) {
            setCurrentStep(1); // DEFAULT TO STEP 1 (Intake Review) per user request
            fetchConsultation(false, true); // Reset temporary transcripts on fresh load
            fetchIntakeSummary();
        } else {
            resetState();
        }
    }, [consultationId]);

    const resetState = () => {
        setConsultation(null);
        setNotes(""); setDiagnosis(""); setPrescription(""); setSafetyWarnings([]);
        setAiStatus("idle");
        setIntakeData(null);
        setTranscriptionText("");
    };

    const fetchConsultation = async (silent = false, resetTemp = false) => {
        if (!silent) setLoading(true);
        try {
            // Fix: 'api' uses fetch, which doesn't support 'params'. Manually append query string.
            const url = resetTemp
                ? `/consultations/${consultationId}?reset_temp=true`
                : `/consultations/${consultationId}`;

            const res = await api.get(url);
            const data = res.data;
            setConsultation(data);
            setNotes(data.notes || "");
            setDiagnosis(data.diagnosis || "");
            setPrescription(data.prescription || "");
            setSafetyWarnings(data.safety_warnings || []);

            // Update Transcription if available
            const consultAudio = data.audio_files?.find((f: any) => f.file_type === "CONSULTATION");
            if (consultAudio && consultAudio.transcription) {
                try {
                    const parsed = JSON.parse(consultAudio.transcription);
                    if (parsed.text) {
                        setTranscriptionText(parsed.text);
                        const isEnabled = parsed.diarization_enabled ?? false;
                        setDiarizationEnabled(isEnabled);
                        // Only show segments if diarization is active
                        setUtterances(isEnabled ? (parsed.utterances || []) : []);
                    } else {

                        setTranscriptionText(consultAudio.transcription);
                    }
                } catch (e) {
                    // Fallback for legacy plain text transcripts
                    setTranscriptionText(consultAudio.transcription);
                    setUtterances([]);
                }
            }

            // Check AI Status - based on current data state, not background processing
            if (data.status === "FAILED") {
                setAiStatus("idle");
                if (!silent) toast.error("AI Analysis failed. Please review manually.");
            } else if (data.soap_note) {
                setAiStatus("soap_ready");
            } else if (data.status === "IN_PROGRESS") {
                if (consultAudio?.transcription) {
                    setAiStatus("transcript_ready");
                } else if (consultAudio) {
                    // Audio uploaded but no transcript yet -> Wait for user to trigger
                    setAiStatus("idle");
                } else {
                    // In Progress but no audio -> Waiting for user
                    setAiStatus("idle");
                }
            } else {
                setAiStatus("idle");
            }

            // AI Status update only - no auto-advance
            // Doctor must explicitly click "Begin Consultation" to move to Step 2
        } catch (e) {
            console.error("Fetch failed", e);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    const fetchIntakeSummary = async () => {
        if (!consultationId) return;
        setLoadingIntake(true);
        try {
            const res = await api.get(`/consultations/${consultationId}/intake`);
            setIntakeData(res.data);
        } catch (e) {
            console.error("Intake summary failed", e);
        } finally {
            setLoadingIntake(false);
        }
    };

    const handleRecordingComplete = async (blob: Blob) => {
        const formData = new FormData();
        formData.append("file", blob, `consultation_${consultationId}.webm`);
        formData.append("source", "CONSULTATION");

        try {
            // Step 1: Upload audio
            toast.info("Uploading audio...");
            const uploadRes = await api.post(`/consultations/${consultationId}/upload`, formData);
            toast.success("Audio uploaded. Starting transcription...");

            // Step 2: Trigger transcription (only now set processing state)
            setAiStatus("processing");
            setTranscriptionText(""); // Clear previous transcript
            setUtterances([]); // Clear previous utterances

            const transcribeRes = await api.post(`/consultations/${consultationId}/transcribe?diarization_enabled=${diarizationEnabled}`);

            if (transcribeRes.data.transcription) {
                setTranscriptionText(transcribeRes.data.transcription);
                setUtterances(transcribeRes.data.utterances || []);
                setAiStatus("transcript_ready");
                toast.success("Transcription complete!");
            } else {
                setAiStatus("idle");
                toast.error("Transcription returned empty.");
            }
        } catch (e) {
            console.error("Recording processing failed", e);
            toast.error("Failed to process recording.");
            setAiStatus("idle");
        }
    };

    const handleClearTranscript = () => {
        if (confirm("Are you sure you want to clear the transcript? This cannot be undone unless you re-transcribe.")) {
            setTranscriptionText("");
            setUtterances([]);
            toast.info("Transcript cleared.");
        }
    };

    const handleReprocessAudio = async () => {
        setAiStatus("processing");
        setTranscriptionText(""); // Clear previous transcript
        setUtterances([]); // Clear previous utterances
        try {
            const transcribeRes = await api.post(`/consultations/${consultationId}/transcribe?diarization_enabled=${diarizationEnabled}`);

            if (transcribeRes.data.transcription) {
                setTranscriptionText(transcribeRes.data.transcription);
                setUtterances(transcribeRes.data.utterances || []);
                setAiStatus("transcript_ready");
                toast.success("Transcription complete!");
            } else {
                setAiStatus("idle");
                toast.error("Transcription returned empty.");
            }
        } catch (e) {
            console.error("Transcription failed", e);
            toast.error("Failed to transcribe audio.");
            setAiStatus("idle");
        }
    };

    const handleDiarizationToggle = async (enabled: boolean) => {
        setDiarizationEnabled(enabled);
        if (!transcriptionText) return;

        try {
            const res = await api.post(`/consultations/${consultationId}/diarize?enabled=${enabled}`);
            if (res.data.utterances) {
                setUtterances(res.data.utterances);
            } else {
                setUtterances([]);
            }
        } catch (e) {
            console.error("Diarization failed", e);
            toast.error("Failed to update speaker labels.");
            // Revert on failure
            setDiarizationEnabled(!enabled);
        }
    };

    const handleSaveClinicalData = async (silent = false) => {

        try {
            await api.patch(`/consultations/${consultationId}`, {
                notes,
                diagnosis,
                prescription,
                transcript: transcriptionText // Save edited transcript
            });
            if (!silent) toast.success("Data saved successfully.");
        } catch (e) {
            console.error("Save failed", e);
            if (!silent) toast.error("Failed to save data.");
        }
    };

    const handleGenerateSoap = async () => {
        try {
            setAiStatus("processing");
            toast.info("Generating SOAP note from transcript...");

            const res = await api.post(`/consultations/${consultationId}/generate-soap`);

            if (res.data.soap_note) {
                // Update UI with generated fields
                if (res.data.ui_summary) {
                    setDiagnosis(res.data.ui_summary.diagnosis || "");
                    setPrescription(res.data.ui_summary.prescription || "");
                }

                // OPTIMISTIC UPDATE: Set SOAP note directly from response to avoid race condition
                setConsultation((prev: any) => ({
                    ...prev,
                    soap_note: { soap_json: { soap_note: res.data.soap_note } },
                    // Ensure status is updated too if needed for UI logic
                    status: "COMPLETED"
                }));

                // Fetch in background to sync fully, but don't block
                fetchConsultation(true);

                setAiStatus("soap_ready");
                setCurrentStep(3); // Navigate to clinical plan
                toast.success("SOAP note generated!");
            } else {
                setAiStatus("transcript_ready");
                toast.error("SOAP generation returned empty.");
            }
        } catch (e: any) {
            console.error("SOAP generation failed", e);
            setAiStatus("transcript_ready");
            toast.error(e.response?.data?.detail || "Failed to generate SOAP note.");
        }
    };

    const navigate = useNavigate(); // Add this hook


    const handleComplete = async () => {
        await handleSaveClinicalData(true);
        const res = await api.patch(`/consultations/${consultationId}/finish`);

        // Show Billing Confirmation
        const billAmount = res.data?.bill?.amount || 50.00; // Fallback or fetch from response
        toast.success(`Consultation completed! Bill of $${billAmount} generated.`);

        // Navigate to confirmation page
        navigate("/doctor/consultation-complete", {
            state: {
                consultationId: consultationId,
                patientName: patientName
            }
        });

        // onComplete(); // No longer needed as we navigate away
    };

    if (!consultationId) {
        return (
            <Card className="h-full flex items-center justify-center bg-muted/20 border-dashed border-2">
                <div className="text-center text-muted-foreground">
                    <div className="h-20 w-20 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-6 border border-muted-foreground/10">
                        <LayoutDashboard className="h-10 w-10 opacity-40" />
                    </div>
                    <h3 className="text-xl font-semibold">No Consultation Selected</h3>
                    <p className="max-w-[300px] mt-2 opacity-70">
                        Select a patient from the Queue or Dashboard to begin.
                    </p>
                </div>
            </Card>
        );
    }

    if (loading && !consultation) {
        return (
            <div className="flex-1 p-8 space-y-8">
                <Skeleton className="h-20 w-full rounded-xl" />
                <div className="grid grid-cols-3 gap-8">
                    <Skeleton className="col-span-2 h-[600px] rounded-xl" />
                    <Skeleton className="h-[600px] rounded-xl" />
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500 p-2">

            {/* Stepper Header */}
            <div className="flex items-center justify-between bg-card border rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-4 md:gap-8 overflow-x-auto no-scrollbar pb-1">
                    {[
                        { step: 1, label: "Intake", icon: Stethoscope },
                        { step: 2, label: "Consult", icon: Mic },
                        { step: 3, label: "Plan", icon: CheckCircle }
                    ].map((s) => (
                        <div key={s.step} className={cn(
                            "flex items-center gap-2 transition-colors shrink-0",
                            currentStep === s.step ? "text-primary font-bold" :
                                currentStep > s.step ? "text-green-600 font-medium" : "text-muted-foreground"
                        )}>
                            <div className={cn(
                                "h-7 w-7 md:h-8 md:w-8 rounded-full flex items-center justify-center border-2 text-xs md:text-sm",
                                currentStep === s.step ? "border-primary bg-primary/10" :
                                    currentStep > s.step ? "border-green-600 bg-green-50" : "border-muted-foreground/30"
                            )}>
                                {currentStep > s.step ? <CheckCircle className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                            </div>
                            <span className="text-xs md:text-sm">{s.label}</span>
                            {s.step < 3 && <div className={cn("h-[2px] w-4 md:w-8 mx-1 md:mx-2", currentStep > s.step ? "bg-green-600" : "bg-muted")} />}
                        </div>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    {/* HIDE NAVIGATION ON STEP 1 */}
                    {currentStep > 1 && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentStep(prev => Math.max(1, prev - 1) as Step)}
                        >
                            <ChevronLeft className="h-4 w-4 mr-1" /> Back
                        </Button>
                    )}

                    {currentStep > 1 && currentStep < 3 && (
                        <Button
                            size="sm"
                            disabled={aiStatus === "processing"}
                            onClick={() => setCurrentStep(prev => Math.min(3, prev + 1) as Step)}
                        >
                            Next <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                    )}

                    {currentStep === 3 && (
                        <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700 text-white"
                            onClick={handleComplete}
                        >
                            Complete <CheckCircle className="h-4 w-4 ml-1" />
                        </Button>
                    )}
                </div>
            </div>

            {/* Step Content */}
            <div className="flex-1 min-h-0 relative">

                {/* Step 1: Intake Review */}
                {currentStep === 1 && (
                    <div className="h-full flex flex-col gap-6 animate-in slide-in-from-right-4 duration-300">
                        <PreConsultationBrief
                            patient={consultation?.patient_profile || consultation?.appointment?.patient?.patient_profile}
                            intakeSummary={intakeData?.intake_transcript}
                            intakeTranscript={intakeData?.intake_transcript}
                            appointmentReason={consultation?.appointment?.reason || consultation?.notes}
                            intakeAudioUrl={intakeData?.intake_audio_url}
                            intakeRecordedAt={intakeData?.recorded_at}
                            hasIntake={intakeData?.has_intake}
                        />
                        <div className="flex justify-center sm:justify-end mt-4">
                            <Button size="lg" onClick={() => setCurrentStep(2)} className="shadow-lg w-full sm:w-auto">
                                Begin Consultation <ChevronRight className="h-4 w-4 ml-2" />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Step 2: Consultation & Transcript (Merged) */}
                {currentStep === 2 && (
                    <div className="h-full flex flex-col lg:grid lg:grid-cols-2 gap-6 animate-in slide-in-from-right-4 duration-300">

                        {/* LEFT COLUMN: Record & Status */}
                        <div className="flex flex-col gap-6">
                            <Card className="border-primary/20 shadow-md">
                                <CardHeader className="bg-primary/5 border-b border-primary/10">
                                    <CardTitle className="flex items-center gap-2">
                                        <Mic className="h-5 w-5 text-primary" /> Audio Documentation
                                    </CardTitle>
                                    <CardDescription>
                                        Record the consultation. Transcript will appear on the right.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="p-8">
                                    <AudioRecorder
                                        onRecordingComplete={(blob) => handleRecordingComplete(blob)}
                                        className="bg-background shadow-inner"
                                    />

                                    <div className="relative mt-6 pt-6 border-t border-border flex flex-col items-center">
                                        <p className="text-xs text-muted-foreground mb-3 font-semibold uppercase tracking-wider">or upload existing file</p>
                                        <div className="flex gap-3 w-full">
                                            <Input
                                                type="file"
                                                accept=".mp3,.wav,.m4a,.webm"
                                                className="hidden"
                                                id="audio-upload"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) handleRecordingComplete(file);
                                                }}
                                            />
                                            <Button
                                                variant="outline"
                                                className="w-full border-dashed border-2 hover:bg-accent/50 hover:border-primary/50 transition-all font-medium text-muted-foreground"
                                                onClick={() => document.getElementById('audio-upload')?.click()}
                                                disabled={aiStatus === "processing"}
                                            >
                                                <ExternalLink className="h-4 w-4 mr-2" />
                                                Select Audio File (MP3/WAV/M4A)
                                            </Button>
                                        </div>
                                        <p className="text-[10px] text-muted-foreground mt-2">Max size: 50MB. Securely encrypted.</p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Processing Indicator */}
                            {aiStatus === "processing" && (
                                <Card className="border-blue-200 bg-blue-50/50">
                                    <CardContent className="flex items-center gap-4 p-6">
                                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                                        <div>
                                            <h4 className="font-bold text-blue-800">Analyzing Audio...</h4>
                                            <p className="text-sm text-blue-600">Generating transcript...</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Audio Player (if exists) */}
                            {consultation?.audio_files?.[0]?.file_url && (
                                <Card className="mt-4 border-none shadow-sm bg-muted/20">
                                    <CardContent className="p-4">
                                        <div className="flex justify-between items-center mb-2">
                                            <p className="text-xs font-semibold">Last Recording</p>
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                className="h-6 text-xs bg-white hover:bg-white/80 border shadow-sm"
                                                onClick={handleReprocessAudio}
                                                disabled={aiStatus === "processing"}
                                                title="Re-run transcription on this file"
                                            >
                                                <Sparkles className="h-3 w-3 mr-1 text-blue-600" /> Transcribe This
                                            </Button>
                                        </div>
                                        <audio
                                            controls
                                            className="w-full h-8"
                                            src={`http://localhost:8000/uploads/${consultation.audio_files[0].file_name}`}
                                        />
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                        {/* RIGHT COLUMN: Transcript View */}
                        <div className="flex flex-col h-full gap-4 min-h-0">
                            <div className="flex items-center justify-between px-1">
                                <h4 className="text-sm font-bold flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-primary" /> Consultation Transcript
                                </h4>
                                <div className="flex items-center space-x-2 bg-muted/50 px-2 py-1 rounded-md border shadow-sm transition-all hover:bg-muted">
                                    <Switch
                                        id="diarization-toggle-inline"
                                        checked={diarizationEnabled}
                                        onCheckedChange={handleDiarizationToggle}
                                        disabled={aiStatus === "processing"}
                                        className="scale-75 origin-right"
                                    />
                                    <Label htmlFor="diarization-toggle-inline" className="text-[10px] font-bold uppercase tracking-tight cursor-pointer select-none">
                                        Speaker Labels
                                    </Label>
                                </div>
                            </div>
                            <TranscriptView
                                transcript={transcriptionText}
                                utterances={utterances}
                                isTranscribing={aiStatus === "processing"}
                                onTranscriptChange={setTranscriptionText}
                                onUtterancesChange={setUtterances}
                                onClear={handleClearTranscript}
                                readOnly={false}
                                className="flex-1"
                            />
                            {transcriptionText && (
                                <div className="flex justify-between items-center bg-muted/30 p-4 rounded-xl shrink-0">
                                    <p className="text-xs text-muted-foreground">Edits can be saved as draft.</p>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="ghost" onClick={handleReprocessAudio} title="Regenerate Transcript (Retries AI)">
                                            <RefreshCw className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => handleSaveClinicalData()}>
                                            <Save className="h-4 w-4 mr-2" /> Save Draft
                                        </Button>
                                        <Button
                                            size="sm"
                                            onClick={handleGenerateSoap}
                                            disabled={aiStatus === "processing"}
                                        >
                                            {aiStatus === "processing" ? (
                                                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating...</>
                                            ) : (
                                                <>Generate SOAP <ChevronRight className="h-4 w-4 ml-2" /></>
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                )}

                {/* Step 3: Clinical Plan */}
                {
                    currentStep === 3 && (
                        <div className="h-full flex flex-col lg:grid lg:grid-cols-2 gap-6 animate-in slide-in-from-right-4 duration-300">
                            {/* Left: AI & Transcript Reference */}
                            <div className="flex flex-col gap-4 h-full min-h-0">
                                <Card className="flex flex-col border-none shadow-md h-full bg-slate-50/80">
                                    <CardHeader className="py-3 border-b">
                                        <CardTitle className="text-sm font-bold flex items-center gap-2">
                                            <BrainCircuit className="h-4 w-4 text-primary" /> AI SOAP Note
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="flex-1 overflow-y-auto p-4 text-sm">
                                        {consultation?.soap_note?.soap_json ? (
                                            <div className="space-y-4">
                                                <div className="p-3 bg-white rounded-lg shadow-sm border">
                                                    <h5 className="font-bold text-xs uppercase text-muted-foreground mb-1">Subjective</h5>
                                                    <Textarea
                                                        defaultValue={consultation.soap_note.soap_json.soap_note.subjective}
                                                        className="min-h-[80px] text-sm"
                                                    />
                                                </div>
                                                <div className="p-3 bg-white rounded-lg shadow-sm border">
                                                    <h5 className="font-bold text-xs uppercase text-muted-foreground mb-1">Objective</h5>
                                                    <Textarea
                                                        defaultValue={consultation.soap_note.soap_json.soap_note.objective}
                                                        className="min-h-[80px] text-sm"
                                                    />
                                                </div>
                                                <div className="p-3 bg-white rounded-lg shadow-sm border">
                                                    <h5 className="font-bold text-xs uppercase text-muted-foreground mb-1">Assessment</h5>
                                                    <Textarea
                                                        defaultValue={consultation.soap_note.soap_json.soap_note.assessment}
                                                        className="min-h-[80px] text-sm"
                                                    />
                                                </div>
                                                <div className="p-3 bg-white rounded-lg shadow-sm border">
                                                    <h5 className="font-bold text-xs uppercase text-muted-foreground mb-1">Plan</h5>
                                                    <Textarea
                                                        defaultValue={consultation.soap_note.soap_json.soap_note.plan}
                                                        className="min-h-[80px] text-sm"
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-40 text-center text-muted-foreground">
                                                <Loader2 className="h-6 w-6 animate-spin mb-2" />
                                                <p>Generating SOAP...</p>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                                <SafetyAlerts warnings={safetyWarnings} />
                            </div>

                            {/* Right: Final Documentation */}
                            <Card className="flex flex-col border-none shadow-md h-full">
                                <CardHeader className="py-3 border-b bg-green-50/30">
                                    <CardTitle className="text-sm font-bold flex items-center gap-2 text-green-800">
                                        <FileText className="h-4 w-4" /> Final Documentation
                                    </CardTitle>
                                </CardHeader>
                                <ScrollArea className="flex-1">
                                    <CardContent className="p-6 space-y-6">
                                        <div className="space-y-2">
                                            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Diagnosis (ICD-10)</Label>
                                            <Input
                                                value={diagnosis}
                                                onChange={e => setDiagnosis(e.target.value)}
                                                className="bg-white"
                                                placeholder="Primary Diagnosis"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Prescription</Label>
                                            <Textarea
                                                value={prescription}
                                                onChange={e => setPrescription(e.target.value)}
                                                className="bg-white min-h-[100px]"
                                                placeholder="Rx details..."
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Clinical Notes / Private</Label>
                                            <Textarea
                                                value={notes}
                                                onChange={e => setNotes(e.target.value)}
                                                className="bg-white min-h-[100px]"
                                                placeholder="Internal notes..."
                                            />
                                        </div>
                                    </CardContent>
                                </ScrollArea>
                                <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
                                    <span className="text-xs text-muted-foreground">Changes autosaved.</span>
                                    <Button onClick={() => handleSaveClinicalData()} variant="outline" size="sm">
                                        <Save className="h-4 w-4 mr-2" /> Save Draft
                                    </Button>
                                </div>
                            </Card>
                        </div>
                    )
                }
            </div >
        </div >
    );
}
