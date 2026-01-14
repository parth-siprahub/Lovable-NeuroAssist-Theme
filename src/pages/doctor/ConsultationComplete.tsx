
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle, ArrowRight, User, FileText } from "lucide-react";

export default function ConsultationComplete() {
    const location = useLocation();
    const navigate = useNavigate();
    const { consultationId, patientName } = location.state || {};

    useEffect(() => {
        if (!consultationId) {
            // If accessed directly without state, redirect to dashboard
            navigate("/doctor/dashboard");
        }
    }, [consultationId, navigate]);

    if (!consultationId) return null;

    return (
        <div className="container max-w-2xl mx-auto py-12 px-4 animate-in fade-in zoom-in duration-500">
            <Card className="border-none shadow-xl bg-white/50 backdrop-blur-sm">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto h-20 w-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
                        <CheckCircle className="h-10 w-10 text-green-600" />
                    </div>
                    <CardTitle className="text-3xl font-bold text-green-800">Consultation Completed</CardTitle>
                    <CardDescription className="text-lg mt-2">
                        The consultation has been finalized and saved successfully.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8 pt-6">
                    <div className="bg-slate-50 rounded-xl p-6 space-y-4 border">
                        <div className="flex items-center gap-3 text-slate-700">
                            <User className="h-5 w-5 text-muted-foreground" />
                            <span className="font-semibold">Patient:</span>
                            <span className="text-lg">{patientName || "Unknown Patient"}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-700">
                            <FileText className="h-5 w-5 text-muted-foreground" />
                            <span className="font-semibold">Consultation ID:</span>
                            <span className="font-mono text-xs bg-slate-200 px-2 py-1 rounded">
                                {consultationId}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                        <Button
                            size="lg"
                            variant="outline"
                            className="w-full sm:w-auto"
                            onClick={() => navigate("/doctor/dashboard")}
                        >
                            Return to Dashboard
                        </Button>
                        <Button
                            size="lg"
                            className="w-full sm:w-auto bg-primary hover:bg-primary/90"
                            onClick={() => navigate("/doctor/queue")}
                        >
                            Back to Patient Queue <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
