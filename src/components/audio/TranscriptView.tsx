import { Loader2, AlertCircle, RefreshCw, CheckCircle2, User, Stethoscope, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface Utterance {
    speaker: "DOCTOR" | "PATIENT" | "UNKNOWN";
    text: string;
    start?: number;
    end?: number;
    start_time?: number;
    end_time?: number;
}

interface TranscriptViewProps {
    transcript: string;
    utterances?: Utterance[];
    isTranscribing: boolean;
    error?: string | null;
    onTranscriptChange: (text: string) => void;
    onUtterancesChange?: (utterances: Utterance[]) => void;
    onRetry?: () => void;
    onClear?: () => void;
    className?: string;
    readOnly?: boolean;
}

export function TranscriptView({
    transcript,
    utterances,
    isTranscribing,
    error,
    onTranscriptChange,
    onUtterancesChange,
    onRetry,
    onClear,
    className,
    readOnly = false
}: TranscriptViewProps) {
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [editText, setEditText] = useState("");

    const handleEditStart = (index: number, text: string) => {
        setEditingIndex(index);
        setEditText(text);
    };

    const handleEditSave = (index: number) => {
        if (onUtterancesChange && utterances && utterances.length > 0) {
            const updated = [...utterances];
            updated[index] = { ...updated[index], text: editText };
            onUtterancesChange(updated);

            // Also update flat transcript
            const newFullText = updated.map(u => u.text).join(" ");
            onTranscriptChange(newFullText);
        }
        setEditingIndex(null);
        setEditText("");
    };

    const handleEditCancel = () => {
        setEditingIndex(null);
        setEditText("");
    };

    if (isTranscribing) {
        return (
            <Card className="border-primary/30 bg-primary/5 h-full">
                <CardContent className="py-8 flex flex-col items-center justify-center h-full">
                    <div className="flex flex-col items-center gap-4">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <div className="text-center">
                            <p className="font-medium text-foreground">Transcribing consultation...</p>
                            <p className="text-sm text-muted-foreground">Analyzing speaker segments</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (error) {
        return (
            <Card className="border-destructive/50 bg-destructive/5">
                <CardContent className="py-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <p className="font-medium text-destructive">Transcription Failed</p>
                            <p className="text-sm text-muted-foreground mt-1">{error}</p>
                            {onRetry && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-3"
                                    onClick={onRetry}
                                >
                                    <RefreshCw className="h-4 w-4 mr-2" />
                                    Try Again
                                </Button>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!transcript && !isTranscribing && !error) {
        return null;
    }

    // Render dialogue view if utterances available
    const hasUtterances = utterances && utterances.length > 0;

    return (
        <Card className={cn("border-primary/30 bg-primary/5", className)}>
            <CardHeader className="pb-4 flex flex-row items-start justify-between space-y-0">
                <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2 text-xl">
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                        Consultation Transcript
                    </CardTitle>
                    <CardDescription>
                        {hasUtterances
                            ? "Doctor and patient dialogue from the consultation recording."
                            : "Consultation audio transcription."}
                    </CardDescription>
                </div>
                {!readOnly && onClear && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={onClear}
                        title="Clear Transcript"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
            </CardHeader>
            <CardContent className="space-y-4">
                {hasUtterances ? (
                    // Dialogue view with speaker labels
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                        {utterances!.map((utterance, index) => (
                            <div
                                key={index}
                                className={cn(
                                    "flex gap-3 p-3 rounded-lg",
                                    utterance.speaker === "DOCTOR"
                                        ? "bg-blue-50 border border-blue-200"
                                        : "bg-green-50 border border-green-200"
                                )}
                            >
                                <div className={cn(
                                    "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
                                    utterance.speaker === "DOCTOR"
                                        ? "bg-blue-500 text-white"
                                        : "bg-green-500 text-white"
                                )}>
                                    {utterance.speaker === "DOCTOR"
                                        ? <Stethoscope className="h-4 w-4" />
                                        : <User className="h-4 w-4" />
                                    }
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={cn(
                                        "text-xs font-bold uppercase tracking-wider mb-1",
                                        utterance.speaker === "DOCTOR"
                                            ? "text-blue-700"
                                            : "text-green-700"
                                    )}>
                                        {utterance.speaker}
                                    </p>
                                    {editingIndex === index ? (
                                        <div className="space-y-2">
                                            <Textarea
                                                value={editText}
                                                onChange={(e) => setEditText(e.target.value)}
                                                className="min-h-[60px] bg-white"
                                                autoFocus
                                            />
                                            <div className="flex gap-2">
                                                <Button size="sm" onClick={() => handleEditSave(index)}>
                                                    Save
                                                </Button>
                                                <Button size="sm" variant="ghost" onClick={handleEditCancel}>
                                                    Cancel
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <p
                                            className={cn(
                                                "text-sm leading-relaxed",
                                                !readOnly && "cursor-pointer hover:bg-white/50 rounded px-1 -mx-1 transition-colors"
                                            )}
                                            onClick={() => !readOnly && handleEditStart(index, utterance.text)}
                                            title={!readOnly ? "Click to edit" : undefined}
                                        >
                                            {utterance.text}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    // Fallback: single textarea for legacy transcripts
                    <Textarea
                        placeholder="Transcription text..."
                        value={transcript}
                        onChange={(e) => onTranscriptChange(e.target.value)}
                        rows={6}
                        className="resize-none bg-background"
                        disabled={readOnly}
                    />
                )}

                {!readOnly && (
                    <p className="text-xs text-muted-foreground">
                        {hasUtterances
                            ? <><strong>Tip:</strong> Click any message to edit. Speaker labels are preserved.</>
                            : <><strong>Note:</strong> You can edit the transcription if needed.</>
                        }
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
