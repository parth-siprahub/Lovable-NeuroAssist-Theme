import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { Calendar, CheckCircle2, Clock, User, FolderOpen, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/api";
import { formatName } from "@/lib/formatName";

interface Consultation {
  id: string;
  patient_id: string;
  doctor_id: string;
  doctor_profile?: {
    first_name: string;
    last_name: string;
  };
  status: string;
  created_at: string;
  end_time?: string;
  appointment?: {
    id: string;
    doctor_name?: string;
    scheduled_at: string;
  };
  diagnosis?: string;
}

export default function PastConsultations() {
  const navigate = useNavigate();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConsultations = async () => {
      try {
        const data = await apiRequest("/consultations/patient/history");
        if (!Array.isArray(data)) {
          setConsultations([]);
          return;
        }
        setConsultations(data);
      } catch (error) {
        console.error("Failed to fetch consultations:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchConsultations();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <Badge variant="secondary"><CheckCircle2 className="h-3 w-3 mr-1" /> Completed</Badge>;
      case "IN_PROGRESS":
        return <Badge className="bg-yellow-500"><Clock className="h-3 w-3 mr-1" /> In Progress</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getDoctorName = (consultation: Consultation): string => {
    if (consultation.doctor_profile) {
      return `Dr. ${consultation.doctor_profile.first_name} ${consultation.doctor_profile.last_name}`;
    }
    if (consultation.appointment?.doctor_name) {
      return formatName(consultation.appointment.doctor_name);
    }
    return "Doctor";
  };

  const getConsultationDate = (consultation: Consultation): Date => {
    if (consultation.end_time) return new Date(consultation.end_time);
    if (consultation.appointment?.scheduled_at) {
      return new Date(consultation.appointment.scheduled_at);
    }
    return new Date(consultation.created_at);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold text-foreground">Past Consultations</h1>
          <p className="text-muted-foreground">View your consultation history</p>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">Past Consultations</h1>
        <p className="text-muted-foreground">
          View your neurology consultation history
        </p>
      </div>

      {/* Consultations List */}
      {consultations.length > 0 ? (
        <div className="space-y-4">
          {consultations.map((consultation) => (
            <Card
              key={consultation.id}
              className="border-border/50 hover:shadow-md transition-all cursor-pointer"
              onClick={() => navigate(`/dashboard/consultations/${consultation.id}`)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  {/* Doctor Icon */}
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-7 w-7 text-primary" />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground truncate">
                        {getDoctorName(consultation)}
                      </h3>
                      {getStatusBadge(consultation.status)}
                    </div>
                    <p className="text-sm text-muted-foreground">Neurologist</p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {format(getConsultationDate(consultation), "d MMM yyyy")}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {format(getConsultationDate(consultation), "h:mm a")}
                      </span>
                    </div>
                  </div>

                  {/* Arrow */}
                  <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <FolderOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No past consultations yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Your consultation history will appear here after you complete your first appointment.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
