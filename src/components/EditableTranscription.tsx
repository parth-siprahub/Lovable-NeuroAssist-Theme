import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Lock, Pencil, Brain, Loader2 } from "lucide-react";

export interface EditableTranscriptionProps {
    /** The current transcription text (editable) */
    transcriptionText: string;
    /** Callback when transcription text changes */
    onTranscriptionChange: (text: string) => void;
    /** The original AI-generated transcript (immutable) */
    originalAiTranscript: string;
    /** Whether transcription is currently being generated */
    isTranscribing?: boolean;
    /** Whether the component is visible */
    show?: boolean;
    /** Custom title (default: "Transcribed Symptoms") */
    title?: string;
    /** Custom description for read-only mode */
    readOnlyDescription?: string;
    /** Custom description for edit mode */
    editModeDescription?: string;
    /** Compact mode for tighter layouts */
    compact?: boolean;
}

/**
 * Reusable Editable Transcription Component
 * 
 * Provides read-only by default AI transcription with explicit edit mode.
 * User edits are visually distinct (blue color).
 * 
 * Used in:
 * - Patient Console (Book Appointment)
 * - Front Desk (Patient Check-in)
 */
export function EditableTranscription({
    transcriptionText,
    onTranscriptionChange,
    originalAiTranscript,
    isTranscribing = false,
    show = true,
    title = "Transcribed Symptoms",
    readOnlyDescription = "Review the AI-generated transcription. Click 'Edit Transcription' to make changes.",
    editModeDescription = "Make your corrections below. User edits appear in blue.",
    compact = false,
}: EditableTranscriptionProps) {
    const [isEditMode, setIsEditMode] = useState(false);

    // Derived state: has the user made edits?
    const hasUserEdited = transcriptionText !== originalAiTranscript && originalAiTranscript !== "";

    // Don't render if not visible or still transcribing
    if (!show && !isTranscribing) return null;

    // Loading state
    if (isTranscribing) {
        return (
            <div className={`space-y-3 ${compact ? 'p-4' : 'p-6'} rounded-2xl bg-muted/20 border border-border/40`}>
                <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-primary" />
                    <span className="text-sm font-bold text-foreground">AI Transcription</span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Generating transcription...
                    </span>
                </div>
                <div
                    className="min-h-[80px] p-4 rounded-xl bg-background border border-border/40 text-sm text-muted-foreground italic"
                >
                    Processing audio...
                </div>
            </div>
        );
    }

    const handleCancel = () => {
        onTranscriptionChange(originalAiTranscript);
        setIsEditMode(false);
    };

    const handleSave = () => {
        setIsEditMode(false);
    };

    return (
        <Card className="border-primary/30 bg-primary/5">
            <CardHeader className={compact ? "pb-3" : "pb-4"}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className={`flex items-center gap-2 ${compact ? 'text-base' : 'text-xl'}`}>
                        <CheckCircle2 className={`${compact ? 'h-4 w-4' : 'h-5 w-5'} text-primary`} />
                        {title}
                        {!isEditMode && (
                            <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground bg-muted px-2 py-1 rounded">
                                <Lock className="h-3 w-3" />
                                Read-only
                            </span>
                        )}
                        {hasUserEdited && (
                            <Badge variant="outline" className="text-blue-600 border-blue-300 bg-blue-50">
                                Edited
                            </Badge>
                        )}
                    </CardTitle>
                    {!isEditMode ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsEditMode(true)}
                            className="flex items-center gap-2"
                        >
                            <Pencil className="h-4 w-4" />
                            Edit Transcription
                        </Button>
                    ) : (
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleCancel}
                            >
                                Cancel
                            </Button>
                            <Button
                                size="sm"
                                onClick={handleSave}
                            >
                                Save Changes
                            </Button>
                        </div>
                    )}
                </div>
                <CardDescription>
                    {isEditMode ? editModeDescription : readOnlyDescription}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isEditMode ? (
                    /* Edit Mode: Editable Textarea */
                    <Textarea
                        placeholder="Your transcribed symptoms will appear here..."
                        value={transcriptionText}
                        onChange={(e) => onTranscriptionChange(e.target.value)}
                        rows={compact ? 4 : 6}
                        className="resize-none bg-background"
                        style={{ color: transcriptionText !== originalAiTranscript ? '#2563eb' : 'inherit' }}
                    />
                ) : (
                    /* Read-Only Mode: Styled Display */
                    <div
                        className={`${compact ? 'min-h-[80px]' : 'min-h-[150px]'} p-4 rounded-md border bg-background`}
                        style={{
                            color: hasUserEdited ? '#2563eb' : 'inherit',
                            whiteSpace: 'pre-wrap'
                        }}
                    >
                        {transcriptionText || <span className="text-muted-foreground">No transcription available.</span>}
                    </div>
                )}
                <p className="text-xs text-muted-foreground">
                    <strong>Important:</strong> This text will be used for AI triage and shared with your doctor.
                    {hasUserEdited && (
                        <span className="text-blue-600 ml-1">
                            (You have made edits to the original AI transcription.)
                        </span>
                    )}
                </p>
            </CardContent>
        </Card>
    );
}
