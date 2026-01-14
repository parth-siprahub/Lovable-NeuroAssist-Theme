
import { useState, useEffect } from "react";
import { format } from "date-fns";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Eye, FileCheck, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";

export default function CompletedConsultations() {
    const [consultations, setConsultations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        fetchCompleted();
    }, []);

    const fetchCompleted = async () => {
        try {
            const res = await api.get("/consultations/completed");
            setConsultations(res.data);
        } catch (error) {
            console.error("Failed to fetch completed consultations", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredConsultations = consultations.filter(c => {
        const patientName = c.patient_profile
            ? `${c.patient_profile.first_name} ${c.patient_profile.last_name}`
            : c.appointment?.patient?.patient_profile
                ? `${c.appointment.patient.patient_profile.first_name} ${c.appointment.patient.patient_profile.last_name}`
                : "Unknown";

        return patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.diagnosis?.toLowerCase().includes(searchQuery.toLowerCase());
    });

    return (
        <div className="h-full flex flex-col space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-slate-900">Consultation History</h2>
                    <p className="text-muted-foreground mt-1">Review finalized SOAP notes and documentation.</p>
                </div>
            </div>

            <Card className="flex-1 shadow-sm border-slate-200">
                <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search patient or diagnosis..."
                            className="pl-9 bg-white"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2">
                        <Badge variant="outline" className="h-9 px-3 bg-white text-green-700 border-green-200">
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Completed Only
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-100">
                            <TableRow>
                                <TableHead className="w-[200px]">Patient</TableHead>
                                <TableHead>Date & Time</TableHead>
                                <TableHead>Diagnosis (Primary)</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                                        <TableCell><Skeleton className="h-8 w-[80px] ml-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : filteredConsultations.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                        No completed consultations found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredConsultations.map((c) => {
                                    const patientNames = c.patient?.patient_profile
                                        ? `${c.patient.patient_profile.first_name} ${c.patient.patient_profile.last_name}`
                                        : c.patient_profile
                                            ? `${c.patient_profile.first_name} ${c.patient_profile.last_name}`
                                            : c.appointment?.patient?.patient_profile
                                                ? `${c.appointment.patient.patient_profile.first_name} ${c.appointment.patient.patient_profile.last_name}`
                                                : "Unknown";

                                    const dateStr = c.end_time || c.created_at;

                                    return (
                                        <TableRow key={c.id} className="hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="font-medium">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                                                        {patientNames.charAt(0)}
                                                    </div>
                                                    {patientNames}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {dateStr ? format(new Date(dateStr), "PP p") : "N/A"}
                                            </TableCell>
                                            <TableCell className="max-w-[250px] truncate" title={c.diagnosis}>
                                                {c.diagnosis || <span className="text-muted-foreground italic">None recorded</span>}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                    onClick={() => navigate(`/doctor/consultations/${c.id}`)}
                                                >
                                                    <Eye className="h-4 w-4 mr-1" /> View
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
