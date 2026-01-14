import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { History, ChevronDown, Sparkles, FileText, Play, Pause, Clock, Pencil, Lock, X, Check } from "lucide-react";
import { useState, useRef } from "react";
import { FormattedText } from "@/components/FormattedText";

interface PreConsultationBriefProps {
    patient: any;
    intakeSummary?: string;
    intakeTranscript?: string;
    appointmentReason?: string;
    // New: Audio data from intake_summary endpoint
    intakeAudioUrl?: string;
    intakeRecordedAt?: string;
    hasIntake?: boolean;
    // Callback for transcript edits
    onTranscriptEdit?: (editedText: string) => void;
}

export function PreConsultationBrief({
    patient,
    intakeSummary,
    intakeTranscript,
    appointmentReason,
    intakeAudioUrl,
    intakeRecordedAt,
    hasIntake,
    onTranscriptEdit
}: PreConsultationBriefProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editedTranscript, setEditedTranscript] = useState(intakeTranscript || "");
    const [hasEdited, setHasEdited] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    if (!patient) return null;

    const handlePlayPause = () => {
        if (!audioRef.current && intakeAudioUrl) {
            audioRef.current = new Audio(`http://localhost:8000${intakeAudioUrl}`);
            audioRef.current.onended = () => setIsPlaying(false);
        }
        if (audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause();
            } else {
                audioRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleSaveEdit = () => {
        setHasEdited(editedTranscript !== intakeTranscript);
        setIsEditMode(false);
        if (onTranscriptEdit) {
            onTranscriptEdit(editedTranscript);
        }
    };

    const handleCancelEdit = () => {
        setEditedTranscript(intakeTranscript || "");
        setIsEditMode(false);
    };

    return (
        <Card className="border-primary/20 bg-primary/5 shadow-md">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-xl text-primary">
                    <Sparkles className="h-5 w-5" />
                    Pre-Consultation Brief
                    <Badge variant="outline" className="ml-2 text-xs font-normal bg-blue-50 text-blue-700 border-blue-200">
                        Patient Intake
                    </Badge>
                </CardTitle>
                <CardDescription className="text-primary/70">
                    Patient-recorded symptoms from appointment booking. Review before starting consultation.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">

                {/* Patient Audio Playback Section */}
                {hasIntake && intakeAudioUrl && (
                    <div className="bg-white/60 dark:bg-slate-900/40 p-4 rounded-xl border border-primary/10 animate-in fade-in duration-500">
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
                                <History className="h-4 w-4" />
                                Patient Symptom Recording
                            </h4>
                            {intakeRecordedAt && (
                                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    Recorded: {new Date(intakeRecordedAt).toLocaleString()}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-4">
                            <Button
                                onClick={handlePlayPause}
                                variant="outline"
                                size="lg"
                                className="rounded-full w-14 h-14 border-primary/30 text-primary hover:bg-primary/10"
                            >
                                {isPlaying ? (
                                    <Pause className="h-6 w-6" />
                                ) : (
                                    <Play className="h-6 w-6 ml-0.5" />
                                )}
                            </Button>
                            <div className="flex-1">
                                <p className="text-sm font-medium text-foreground">Patient's symptom description</p>
                                <p className="text-xs text-muted-foreground">Recorded during appointment booking</p>
                            </div>
                            <Badge variant="secondary" className="text-xs">
                                Read-Only Source
                            </Badge>
                        </div>
                    </div>
                )}

                {/* Intake Summary Section */}
                {intakeSummary && (
                    <div className="bg-white/60 dark:bg-slate-900/40 p-4 rounded-xl border border-primary/10 animate-in fade-in duration-500">
                        <h4 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary mb-3">
                            <Sparkles className="h-4 w-4" />
                            AI Intake Summary
                        </h4>
                        <p className="text-base leading-relaxed font-medium text-slate-800 dark:text-slate-200">
                            {intakeSummary}
                        </p>
                    </div>
                )}

                {/* Patient Context Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-1">
                        <p className="text-[10px] md:text-sm font-bold text-muted-foreground uppercase tracking-widest">Age / Gender</p>
                        <p className="text-base md:text-lg font-semibold">{patient.age || 'N/A'}y / {patient.gender || patient.gender_identity || 'N/A'}</p>
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                        <p className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-widest truncate">Reason for Visit</p>
                        <p className="text-base md:text-lg font-semibold truncate" title={appointmentReason || "Checks ups"}>{appointmentReason || 'Routine Checkup'}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-widest">Medical History</p>
                        <p className="text-base md:text-lg font-semibold truncate" title={patient.medical_history}>{patient.medical_history || 'None'}</p>
                    </div>
                </div>

                {/* Editable Intake Transcript */}
                {intakeTranscript && (
                    <div className="pt-2 border-t border-primary/10">
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Patient Intake Transcript
                                {!isEditMode && (
                                    <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground bg-muted px-2 py-1 rounded">
                                        <Lock className="h-3 w-3" />
                                        Read-only
                                    </span>
                                )}
                                {hasEdited && (
                                    <Badge variant="outline" className="text-blue-600 border-blue-300 bg-blue-50">
                                        Doctor Edited
                                    </Badge>
                                )}
                            </h4>
                            <div className="flex gap-2">
                                {!isEditMode ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setIsEditMode(true)}
                                        className="h-8 gap-2"
                                    >
                                        <Pencil className="h-3 w-3" />
                                        Edit Transcript
                                    </Button>
                                ) : (
                                    <>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={handleCancelEdit}
                                            className="h-8 gap-1"
                                        >
                                            <X className="h-3 w-3" />
                                            Cancel
                                        </Button>
                                        <Button
                                            size="sm"
                                            onClick={handleSaveEdit}
                                            className="h-8 gap-1"
                                        >
                                            <Check className="h-3 w-3" />
                                            Save
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>

                        {isEditMode ? (
                            <Textarea
                                value={editedTranscript}
                                onChange={(e) => setEditedTranscript(e.target.value)}
                                className="min-h-[150px] bg-white border-blue-200 focus:border-blue-400"
                                style={{ color: editedTranscript !== intakeTranscript ? '#2563eb' : 'inherit' }}
                                placeholder="Patient intake transcript..."
                            />
                        ) : (
                            <div
                                className="p-4 bg-muted/30 rounded-lg text-sm leading-relaxed max-h-60 overflow-y-auto border border-muted ring-1 ring-black/5"
                                style={{ color: hasEdited ? '#2563eb' : 'inherit' }}
                            >
                                <FormattedText text={hasEdited ? editedTranscript : intakeTranscript} />
                            </div>
                        )}

                        <p className="text-xs text-muted-foreground mt-2">
                            <strong>Note:</strong> This is the patient's pre-visit recording transcription.
                            {hasEdited && <span className="text-blue-600 ml-1">(Doctor corrections applied)</span>}
                        </p>
                    </div>
                )}

                {/* No Intake Data Message */}
                {!hasIntake && !intakeTranscript && !intakeSummary && (
                    <div className="text-center py-8 text-muted-foreground border border-dashed border-muted-foreground/30 rounded-lg bg-muted/20">
                        <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p className="font-medium text-base">No pre-visit intake was recorded for this appointment.</p>
                        <p className="text-sm mt-1 opacity-80">The patient did not submit audio or symptoms prior to this visit.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
