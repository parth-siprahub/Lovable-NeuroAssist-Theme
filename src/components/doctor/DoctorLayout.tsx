import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { DoctorSidebar } from "./DoctorSidebar";
import { Outlet } from "react-router-dom";

export function DoctorLayout() {
    return (
        <SidebarProvider>
            <div className="min-h-screen flex w-full bg-background">
                <DoctorSidebar />
                <main className="flex-1 flex flex-col min-w-0">
                    <header className="h-16 border-b border-border/50 flex items-center px-4 bg-card/50 sticky top-0 z-20 backdrop-blur-sm">
                        <SidebarTrigger className="mr-4" />
                        <h1 className="text-sm md:text-lg font-bold text-foreground truncate">
                            NeuroAssist <span className="text-primary font-normal hidden sm:inline">| Doctor Console</span>
                        </h1>
                    </header>
                    <div className="flex-1 overflow-y-auto">
                        <div className="h-full p-4 md:p-8">
                            <Outlet />
                        </div>
                    </div>
                </main>
            </div>
        </SidebarProvider>
    );
}
