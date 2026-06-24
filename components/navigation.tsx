
import {
  LayoutDashboard,
  Ticket,
  Users,
  ClipboardList,
  MessageSquare,
  BarChart3,
  Settings,
  LogOut,
  User,
  FileText,
  Briefcase,
} from "lucide-react";

export const adminNav = [
  {
    title: "Dashboard",
    url: "/admin/dashboard",
    icon: <LayoutDashboard />,
  },
  {
    title: "Tickets",
    url: "/admin/tickets",
    icon: <Ticket />,
  },
  {
    title: "Support Staff",
    url: "/admin/support-staff",
    icon: <Briefcase />,
  },
  {
    title: "Employee",
    url: "/admin/employee",
    icon: <Users />,
  },
  {
    title: "Reports",
    url: "/admin/report",
    icon: <BarChart3 />,
  },
  {
    title: "General",
    url: "/admin/general",
    icon: <Settings />,
  },
  {
    title: "Logout",
    url: "/auth/login",
    icon: <LogOut />,
    isLogout: true,
  },
];

export const staffNav = [
  {
    title: "Dashboard",
    url: "/it_staff/dashboard",
    icon: <LayoutDashboard />,
  },
  {
    title: "Profile",
    url: "/it_staff/profile",
    icon: <User />,
  },
  {
    title: "General",
    url: "/it_staff/general",
    icon: <Settings />,
  },
  {
    title: "Logout",
    url: "/auth/login",
    icon: <LogOut />,
    isLogout: true,
  },
];

export const employeeNav = [
  {
    title: "Dashboard",
    url: "/employee/dashboard",
    icon: <LayoutDashboard />,
  },
  {
    title: "Profile",
    url: "/employee/profile",
    icon: <User />,
  },
  {
    title: "General",
    url: "/employee/general",
    icon: <Settings />,
  },
  {
    title: "Logout",
    url: "/auth/login",
    icon: <LogOut />,
    isLogout: true,
  },
];
