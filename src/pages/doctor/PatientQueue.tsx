import { useState, useEffect } from "react";
import api, { apiRequest } from "@/lib/api";
import { formatName } from "@/lib/formatName";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityChip } from "@/components/PriorityChip";
import { WaitTimer } from "@/components/WaitTimer";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import {
    Users,
    AlertTriangle,
    CheckCircle,
    User,
    Calendar,
    Stethoscope,
    Phone,
    X,
    Loader2,
    Clock,
    Search
} from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

interface TriagePatient {
    id: string;
    appointment_id: string;
    patient_id: string;
    name: string;
    triageScore: number;
    triageCategory: string;
    triageReason: string | null;
    status: string;
    scheduledAt: string;
    assignedDoctor: string | null;
    checkInTime: Date;
    waitTime: number;
}

export default function PatientQueue() {
    const { toast } = useToast();
    const navigate = useNavigate();
    const [patients, setPatients] = useState<TriagePatient[]>([]);
    const [filteredPatients, setFilteredPatients] = useState<TriagePatient[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        fetchData();
        // Poll every 15s
        const interval = setInterval(fetchData, 15000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredPatients(patients);
        } else {
            const query = searchQuery.toLowerCase();
            setFilteredPatients(patients.filter(p =>
                p.name.toLowerCase().includes(query) ||
                p.patient_id.toLowerCase().includes(query)
            ));
        }
    }, [searchQuery, patients]);

    async function fetchData() {
        try {
            // Use doctor-scoped queue endpoint (filters by doctor_id on backend)
            const queueData = await apiRequest("/dashboard/queue");
            const mappedQueue = queueData.map((p: any) => ({
                id: p.consultation_id,
                appointment_id: p.consultation_id, // consultation_id is used for navigation
                patient_id: p.consultation_id,
                name: p.patient_name,
                triageScore: p.urgency_score || 0,
                triageCategory: p.triage_category || "ROUTINE",
                triageReason: p.reason || null,
                status: "WAITING",
                scheduledAt: new Date().toISOString(),
                assignedDoctor: null,
                checkInTime: new Date(Date.now() - (p.wait_time_minutes || 0) * 60000),
                waitTime: p.wait_time_minutes || 0
            }));
            setPatients(mappedQueue);
        } catch (error) {
            console.error("Failed to load queue", error);
        } finally {
            setIsLoading(false);
        }
    }

    const handlePatientSelect = async (patient: TriagePatient) => {
        try {
            // Use consultation ID directly for navigation
            const consultationId = patient.id;
            navigate(`/doctor/dashboard?consultationId=${consultationId}&patientName=${encodeURIComponent(patient.name)}`);
        } catch (error) {
            console.error("Failed to start consultation", error);
            toast({
                title: "Error",
                description: "Failed to initialize consultation record.",
                variant: "destructive"
            });
        }
    };

    return (
        <div className="h-full space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 px-1">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
                        <Users className="h-6 w-6 md:h-8 md:w-8 text-primary" /> Patient Queue
                    </h2>
                    <p className="text-muted-foreground text-sm mt-1">Live triage list. Select a patient to begin consultation.</p>
                </div>
                <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search patient name..."
                        className="pl-9 bg-background/50 border-border/50 focus:bg-background transition-all"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Main Queue Table */}
            <Card className="border-border/40 shadow-sm overflow-hidden glass-card">
                <CardHeader className="bg-muted/30 border-b border-border/40 pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                            Live Queue Status
                        </CardTitle>
                        <Badge variant="outline" className="bg-white/50 backdrop-blur-sm border-primary/20 text-primary font-bold">
                            {filteredPatients.length} Patients Waiting
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="h-64 flex items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <>
                            {/* Desktop Table View */}
                            <div className="hidden md:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/10 hover:bg-muted/10 border-none">
                                            <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4 px-6">Priority</TableHead>
                                            <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4 px-6">Patient</TableHead>
                                            <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4 px-6">Status</TableHead>
                                            <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4 px-6">Wait Time</TableHead>
                                            <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4 px-6">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredPatients.length > 0 ? (
                                            filteredPatients.map((patient) => (
                                                <TableRow
                                                    key={patient.id}
                                                    className="hover:bg-accent/40 transition-all border-b border-border/40 cursor-pointer group"
                                                    onClick={() => handlePatientSelect(patient)}
                                                >
                                                    <TableCell className="px-6 py-4">
                                                        <PriorityChip
                                                            triageCategory={patient.triageCategory}
                                                            triageScore={patient.triageScore}
                                                            className="shadow-none group-hover:scale-105 transition-transform"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="px-6 py-4">
                                                        <p className="font-bold text-foreground group-hover:text-primary transition-colors">{formatName(patient.name)}</p>
                                                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">ID: {patient.patient_id.slice(0, 8)}</p>
                                                    </TableCell>
                                                    <TableCell className="px-6 py-4">
                                                        <span className={cn(
                                                            "inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm border",
                                                            patient.status === 'CHECKED_IN' ? 'bg-green-50 border-green-200 text-green-700' :
                                                                patient.status === 'SCHEDULED' ? 'bg-blue-50 border-blue-200 text-blue-700' :
                                                                    patient.status === 'IN_PROGRESS' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' :
                                                                        'bg-muted border-border text-muted-foreground'
                                                        )}>
                                                            {patient.status.replace('_', ' ')}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="px-6 py-4">
                                                        <div className="flex items-center gap-2 font-semibold text-sm">
                                                            <Clock className="h-3.5 w-3.5 text-primary/60" />
                                                            <WaitTimer checkInTime={patient.checkInTime} />
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="px-6 py-4">
                                                        <Button size="sm" className="transition-all hover:scale-105">
                                                            Consult <Stethoscope className="h-3 w-3 ml-2" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={5} className="h-64 text-center text-muted-foreground">
                                                    No patients found.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Mobile Card List View */}
                            <div className="md:hidden divide-y divide-border/40">
                                {filteredPatients.length > 0 ? (
                                    filteredPatients.map((patient) => (
                                        <div
                                            key={patient.id}
                                            className="p-4 flex flex-col gap-3 active:bg-accent transition-colors cursor-pointer"
                                            onClick={() => handlePatientSelect(patient)}
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className="space-y-0.5">
                                                    <p className="font-bold text-foreground">{formatName(patient.name)}</p>
                                                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Wait: <WaitTimer checkInTime={patient.checkInTime} /></p>
                                                </div>
                                                <PriorityChip
                                                    triageCategory={patient.triageCategory}
                                                    triageScore={patient.triageScore}
                                                    size="sm"
                                                />
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className={cn(
                                                    "inline-flex items-center px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm border",
                                                    patient.status === 'CHECKED_IN' ? 'bg-green-50 border-green-200 text-green-700' :
                                                        'bg-muted border-border text-muted-foreground'
                                                )}>
                                                    {patient.status.replace('_', ' ')}
                                                </span>
                                                <Button size="sm" className="h-8">
                                                    Consult <Stethoscope className="h-3 w-3 ml-2" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="h-64 flex flex-col items-center justify-center text-muted-foreground/40 p-8 text-center">
                                        <Users className="h-10 w-10 mb-2 opacity-30" />
                                        <p className="font-bold">No patients waiting</p>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
