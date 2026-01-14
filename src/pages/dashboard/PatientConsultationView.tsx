import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MedicalRecordView } from "@/components/MedicalRecordView";
import { Skeleton } from "@/components/ui/skeleton";

export default function PatientConsultationView() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [consultation, setConsultation] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (id) fetchDetails();
    }, [id]);

    const fetchDetails = async () => {
        try {
            const res = await api.get(`/consultations/${id}`);
            setConsultation(res.data);
        } catch (error) {
            console.error("Failed to load consultation", error);
            setError("Failed to load consultation details.");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="p-8 space-y-8 max-w-6xl mx-auto">
                <div className="flex gap-4 items-center">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <Skeleton className="h-8 w-64" />
                </div>
                <div className="grid grid-cols-3 gap-8">
                    <Skeleton className="col-span-2 h-[400px] rounded-xl" />
                    <Skeleton className="h-[400px] rounded-xl" />
                </div>
            </div>
        );
    }

    if (error || !consultation) {
        return (
            <div className="p-8 text-center text-red-500">
                {error || "Consultation not found"}
            </div>
        );
    }

    return (
        <MedicalRecordView
            consultation={consultation}
            role="PATIENT"
            onBack={() => navigate("/dashboard/consultations")}
        />
    );
}
