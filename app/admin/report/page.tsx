"use client";

import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Shield, Search } from "lucide-react";
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { TrendingUp } from "lucide-react"
import { Bar, BarChart, XAxis, YAxis, LabelList } from "recharts"
export const descriptionbar = "A horizontal bar chart"
import { Pie, PieChart } from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import * as React from "react"
import { Area, AreaChart, CartesianGrid } from "recharts"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"


type Staff = {
  id: number;
  user_id: string;
  name: string;
  department: string;
  role: string;
  email: string;
  systemRole: string;
  status: string;
};

type Limit = {
    id: number;
    limit_id: string;
    FRT_Peak_Allowance?: string;
    CRT_Peak_Allowance?: string;
};

// Ticket type for report data
type Ticket = {
  id: number;
  ticket_id: string;
  userId: string;
  assignee?: string; // new!
  status: string;
  ticket_type: string;
  content?: string;
  date_appointment: string;
  createdAt: string;
  resolveAt?: string;
  user: {
    user_id: string;
    name: string;
    email: string;
    department: string;
    role: string;
  };
  it_staff?: {
    user_id: string; // added user_id to it_staff!
    name: string;
    email: string;
    department?: string;
    role: string;
  };
  first_response_time?: string;
  close_response_time?: string;
};

// Chart config for tickets per month
const chartBarConfig = {
  count: {
    label: "Tickets",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

export const descriptionpie = "A pie chart with a label"

export const description = "An interactive area chart"

// Chart config for Close Time Result (within target vs exceeded)
const crtChartConfig = {
  desktop: {
    label: "Achieved",
    color: "var(--chart-1)",
  },
  mobile: {
    label: "Failed",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig


export default function ReportPage() {
const [timeRange, setTimeRange] = React.useState("90d")
const [page, setPage] = useState(1);
const limit = 10;
const queryClient = useQueryClient();
const [selectedUser, setSelectedUser] = useState("all");
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [frtResultFilter, setFrtResultFilter] = useState("all");
  const [crtResultFilter, setCrtResultFilter] = useState("all");
  const [responseLimitData, setResponseLimitData] = useState<Limit[]>([]);
  
  const monthMap: Record<string, number> = {
    January: 0,
    February: 1,
    March: 2,
    April: 3,
    May: 4,
    June: 5,
    July: 6,
    August: 7,
    September: 8,
    October: 9,
    November: 10,
    December: 11,
  };
  
  const monthNames = [
    "January", "February", "March", "April", 
    "May", "June", "July", "August", 
    "September", "October", "November", "December"
  ];

  // Fetch all non-deleted admin tickets for reports
  const { data: allTicketsData, isLoading: isLoadingTickets, error: ticketsError } = useQuery({
    queryKey: ["adminAllTickets"],
    queryFn: async () => {
      const params = new URLSearchParams({
        systemRole: "IT_ADMIN",
        page: "1",
        limit: "10000",
      });

      const res = await fetch(`/api/tickets/ticket?${params}`);
      const json = await res.json();

      if (!res.ok) throw new Error(json?.error);
      return json;
    },
  });

  // Extract the tickets array from the data
  const tickets: Ticket[] = allTicketsData?.data || [];

  const [form, setForm] = useState({
    frt_hour: "",
    frt_minute: "",
    frt_second: "",
    crt_hour: "",
    crt_minute: "",
    crt_second: "",
  });

    const dummyLimit ={
        dummy_frt_hour: form.frt_hour,
        dummy_frt_minute: form.frt_minute,
        dummy_frt_second: form.frt_second,
        dummy_crt_hour: form.crt_hour,
        dummy_crt_minute: form.crt_minute,
        dummy_crt_second: form.crt_second,
    }

   const handleCreateLimit = async () => {

    //Validation
    if(!form.frt_hour || !form.frt_minute || !form.frt_second){
        toast.error("Please provide a First Response Time");
        return;
    }
    if(!form.crt_hour || !form.crt_minute || !form.crt_second){
        toast.error("Please provide a Close Response Time");
        return;
    }

    const toSeconds = (
    hours: string,
    minutes: string,
    seconds: string
    ) => {
    return (
        Number(hours) * 3600 +
        Number(minutes) * 60 +
        Number(seconds)
    );
    };

    const frtSeconds = toSeconds(
    form.frt_hour,
    form.frt_minute,
    form.frt_second
    );

    const crtSeconds = toSeconds(
    form.crt_hour,
    form.crt_minute,
    form.crt_second
    );

    const loadingToast = toast.loading("Creating limit ...");

    try {
      const res = await fetch("/api/response/limit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          frtSeconds,
          crtSeconds,
        }),
      });

      const data = await res.json();

      // delay AFTER response (for UX)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to create limit");
        console.log("Error: ", data?.error);
        return;
      }

      toast.success(`New limit has been created`);

    //   setOpenForm(false);
      setForm({
        frt_hour: "",
        frt_minute: "",
        frt_second: "",
        crt_hour: "",
        crt_minute: "",
        crt_second: "",
      });

      queryClient.invalidateQueries({
        queryKey: ["response"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const { data: limitData, isLoading: limitLoading } = useQuery({
    queryKey: ["limit"],
    queryFn: async () => {
      const res = await fetch(`/api/response/limit`);
      const json = await res.json();

      if (!res.ok) throw new Error(json?.error);

      return json;
    },
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: true,
  });

  // Convert values to number helper
  const toNumber = (value?: string) => Number(value || 0);
  
  // Get limits from limitData
  const frtRecord = limitData?.data?.[0];
  const frtLimit = toNumber(frtRecord?.FRT_Peak_Allowance);
  const crtLimit = toNumber(frtRecord?.CRT_Peak_Allowance);
  
  // --- MASTER FILTERED DATASET --- ONLY STAFF AND MONTH FILTERS!
  const filteredTickets = tickets.filter((t) => {
    const date = new Date(t.createdAt);
    const monthIndex = date.getMonth();
    const monthName = monthNames[monthIndex];
    
    // 1. Staff filter: check both assignee, it_staff.user_id, and userId
    const matchStaff = selectedUser === "all" || 
      t.assignee === selectedUser || 
      t.it_staff?.user_id === selectedUser || 
      t.user?.user_id === selectedUser;
    
    // 2. Month filter
    const matchMonth = selectedMonths.length === 0 || selectedMonths.includes(monthName);
    
    return matchStaff && matchMonth;
  });

  // --- REPORT DATA PROCESSING ---
  // 1. Total Ticket Count
  const totalTicketCount = filteredTickets.length;

  // 2. Top Ticket Occurred Per Month (group by month, count, displayed Jan-Dec)
  const ticketsPerMonthAll = monthNames.map(month => ({ month, count: 0 }));

  filteredTickets.forEach(ticket => {
    const ticketDate = new Date(ticket.createdAt);
    const monthIndex = ticketDate.getMonth();
    ticketsPerMonthAll[monthIndex].count += 1;
  });

  // Chart data stays in chronological order (Jan -> Dec)
  const ticketsPerMonth = ticketsPerMonthAll;

  // Still find the top month (by count) for the footer summary
  const topMonth = [...ticketsPerMonthAll].sort((a, b) => b.count - a.count)[0];

  // 3. Ticket Type Counts (group by ticket_type)
  const ticketTypeCounts: Record<string, number> = {};
  filteredTickets.forEach(ticket => {
    ticketTypeCounts[ticket.ticket_type] = (ticketTypeCounts[ticket.ticket_type] || 0) + 1;
  });

  const ticketTypeCountsArray = Object.entries(ticketTypeCounts).map(([type, count]) => ({ type, count }));

  // 4. Ticket Request Counts - Stacked Area Chart Data (group by month and ticket type)
  // Initialize month data structure
  let stackedAreaData: Array<Record<string, any>> = monthNames.map(month => ({ month }));

  // Get all unique ticket types
  let uniqueTicketTypes = Object.keys(ticketTypeCounts);

  // Group tickets by month and ticket type
  filteredTickets.forEach(ticket => {
    const ticketDate = new Date(ticket.createdAt);
    const monthIndex = ticketDate.getMonth();
    const ticketType = ticket.ticket_type;
    
    // Increment count for this ticket type in this month
    stackedAreaData[monthIndex][ticketType] = (stackedAreaData[monthIndex][ticketType] || 0) + 1;
  });

  // Colors for different ticket types
  const chartColors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
    "var(--chart-6)",
    "var(--chart-7)",
    "var(--chart-8)",
  ];

  // Generate chart config dynamically
  const ticketRequestChartConfig: any = {};
  uniqueTicketTypes.forEach((type, index) => {
    ticketRequestChartConfig[type] = {
      label: type,
      color: chartColors[index % chartColors.length],
    };
  });

  // 5. Most Department Requesting Tickets (group by user.department, sort descending)
  const departmentCounts: Record<string, number> = {};
  filteredTickets.forEach(ticket => {
    const dept = ticket.user.department;
    departmentCounts[dept] = (departmentCounts[dept] || 0) + 1;
  });

  const departmentCountsArray = Object.entries(departmentCounts)
    .map(([department, count]) => ({ department, count }))
    .sort((a, b) => b.count - a.count);

  // Get top ticket type
  const topTicketType = ticketTypeCountsArray.length > 0 ? ticketTypeCountsArray.reduce((prev, current) => (prev.count > current.count ? prev : current)) : null;

  // Get top department
  const topDepartment = departmentCountsArray.length > 0 ? departmentCountsArray[0] : null;

  // Step 3: FIRST: Calculate ALL valid FRT tickets (for SLA percentage, NO filter!)
  const validTicketsAll = filteredTickets.filter(
    (ticket) =>
      ticket.first_response_time !== null &&
      ticket.first_response_time !== undefined &&
      ticket.first_response_time !== ""
  );

  // Step 4: Calculate total achieved/failed for FRT SLA directly
  let totalAchieved = 0;
  let totalFailed = 0;
  validTicketsAll.forEach((ticket) => {
    const responseTime = toNumber(ticket.first_response_time);
    if (responseTime < frtLimit) {
      totalAchieved += 1;
    } else {
      totalFailed += 1;
    }
  });
  const totalValidFRT = totalAchieved + totalFailed;
  const frtSLA = totalValidFRT > 0 ? Math.round((totalAchieved / totalValidFRT) * 100) : 0;

  // Now: Build day-by-day grouped data for First Response Result chart
  const frtResultByDayAll: Record<string, { date: string; Achieved: number; Failed: number }> = {};
  validTicketsAll.forEach((ticket) => {
    const date = new Date(ticket.date_appointment).toISOString().split("T")[0]; 
    const responseTime = toNumber(ticket.first_response_time);
    const status = responseTime < frtLimit ? "Achieved" : "Failed";

    if (!frtResultByDayAll[date]) {
      frtResultByDayAll[date] = {
        date,
        Achieved: 0,
        Failed: 0,
      };
    }

    frtResultByDayAll[date][status] += 1;
  });

  // Apply filter to chart data only
  let frtChartData = Object.values(frtResultByDayAll).sort(
    (a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  if (frtResultFilter !== "all") {
    frtChartData = frtChartData.map((day) => {
      if (frtResultFilter === "achieved") {
        return { ...day, Failed: 0 };
      } else {
        return { ...day, Achieved: 0 };
      }
    });
  }

  // Updated chart config for FRT
  const frtChartConfig = {
    Achieved: {
      label: "Achieved",
      color: "var(--chart-1)",
    },
    Failed: {
      label: "Failed",
      color: "var(--chart-2)",
    },
  } satisfies ChartConfig;

  // Step 2: FIRST: Calculate ALL valid CRT tickets (for SLA percentage, NO filter!)
  const crtValidTicketsAll = filteredTickets.filter(
    (ticket) =>
      ticket.close_response_time !== null &&
      ticket.close_response_time !== undefined &&
      ticket.close_response_time !== ""
  );

  // Step 3: Calculate total achieved/failed for CRT SLA directly
  let crtTotalAchieved = 0;
  let crtTotalFailed = 0;
  crtValidTicketsAll.forEach((ticket) => {
    const closeTime = toNumber(ticket.close_response_time);
    if (closeTime < crtLimit) {
      crtTotalAchieved += 1;
    } else {
      crtTotalFailed += 1;
    }
  });
  const totalValidCRT = crtTotalAchieved + crtTotalFailed;
  const crtSLA = totalValidCRT > 0 ? Math.round((crtTotalAchieved / totalValidCRT) * 100) : 0;
  
  // Compute percentages for display
  const achievedPercentage = totalValidCRT > 0 ? Math.round((crtTotalAchieved / totalValidCRT) * 100) : 0;
  const failedPercentage = totalValidCRT > 0 ? Math.round((crtTotalFailed / totalValidCRT) * 100) : 0;
  
  // Compute FRT percentages and header description
  const frtAchievedPercentage = totalValidFRT > 0 ? Math.round((totalAchieved / totalValidFRT) * 100) : 0;
  const frtFailedPercentage = totalValidFRT > 0 ? Math.round((totalFailed / totalValidFRT) * 100) : 0;
  
  let frtHeaderDescription = '';
  if (frtAchievedPercentage > frtFailedPercentage) {
    frtHeaderDescription = "Achieved meets SLA in most cases";
  } else if (frtFailedPercentage > frtAchievedPercentage) {
    frtHeaderDescription = "Failed exceeds Achieved outcomes";
  } else if (totalValidFRT === 0) {
    frtHeaderDescription = "No first response time performance";
  } else {
    frtHeaderDescription = "Achieved and Failed outcomes are equal";
  }
  
  // Determine CRT header description
  let crtHeaderDescription = '';
  if (achievedPercentage > failedPercentage) {
    crtHeaderDescription = "Achieved meets SLA in most cases";
  } else if (failedPercentage > achievedPercentage) {
    crtHeaderDescription = "Failed exceeds Achieved outcomes";
  } else if (totalValidCRT === 0) {
    crtHeaderDescription = "No ticket close time performance";
  } else {
    crtHeaderDescription = "Achieved and Failed outcomes are equal";
  }

  // Now: Build day-by-day grouped data for Close Time Result chart
  const crtResultByDayAll: Record<string, { date: string; Achieved: number; Failed: number }> = {};
  crtValidTicketsAll.forEach((ticket) => {
    const date = new Date(ticket.date_appointment).toISOString().split("T")[0]; 
    const closeTime = toNumber(ticket.close_response_time);
    const status = closeTime < crtLimit ? "Achieved" : "Failed";

    if (!crtResultByDayAll[date]) {
      crtResultByDayAll[date] = {
        date,
        Achieved: 0,
        Failed: 0,
      };
    }

    crtResultByDayAll[date][status] += 1;
  });

  // Keep raw counts for the chart, keep percentages in footer
  let crtChartData = Object.values(crtResultByDayAll).sort(
    (a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Apply filter to chart data only
  if (crtResultFilter !== "all") {
    crtChartData = crtChartData.map((day) => {
      if (crtResultFilter === "achieved") {
        return { ...day, Failed: 0 };
      } else {
        return { ...day, Achieved: 0 };
      }
    });
  }
  
  // Compute Total SLA
  const totalAchievedCombined = totalAchieved + crtTotalAchieved;
  const totalValidCombined = totalValidFRT + totalValidCRT;
  const totalSLA = totalValidCombined > 0 ? Math.round((totalAchievedCombined / totalValidCombined) * 100) : 0;

  // Updated chart config for CRT
  const crtChartConfig = {
    Achieved: {
      label: "Achieved",
      color: "var(--chart-1)",
    },
    Failed: {
      label: "Failed",
      color: "var(--chart-2)",
    },
  } satisfies ChartConfig;

  // Helper to convert seconds to HMS for form fields
  function secondsToHMS(total: number) {
    return {
      h: String(Math.floor(total / 3600)),
      m: String(Math.floor((total % 3600) / 60)),
      s: String(total % 60),
    };
  }

  // Load existing limit into form
  useEffect(() => {
    const record = limitData?.data?.[0];
    if (!record) return;

    const frt = secondsToHMS(Number(record.FRT_Peak_Allowance));
    const crt = secondsToHMS(Number(record.CRT_Peak_Allowance));

    setForm({
      frt_hour: frt.h,
      frt_minute: frt.m,
      frt_second: frt.s,
      crt_hour: crt.h,
      crt_minute: crt.m,
      crt_second: crt.s,
    });
  }, [limitData]);

  const handleUpdateLimit = async () => {
    const record = limitData?.data?.[0];
    if (!record) {
      toast.error("No limit record found");
      return;
    }

    //Validation
    if(!form.frt_hour || !form.frt_minute || !form.frt_second){
      toast.error("Please provide a First Response Time");
      return;
    }
    if(!form.crt_hour || !form.crt_minute || !form.crt_second){
      toast.error("Please provide a Close Response Time");
      return;
    }

    const toSeconds = (
      hours: string,
      minutes: string,
      seconds: string
    ) => {
      return (
        Number(hours) * 3600 +
        Number(minutes) * 60 +
        Number(seconds)
      );
    };

    const frtSeconds = toSeconds(
      form.frt_hour,
      form.frt_minute,
      form.frt_second
    );

    const crtSeconds = toSeconds(
      form.crt_hour,
      form.crt_minute,
      form.crt_second
    );

    const loadingToast = toast.loading("Updating limit ...");

    try {
      const res = await fetch(`/api/response/${record.limit_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          frtSeconds,
          crtSeconds,
        }),
      });

      const data = await res.json();

      // delay AFTER response (for UX)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to update limit");
        console.log("Error: ", data?.error);
        return;
      }

      toast.success(`Limit has been updated`);

    //   setOpenForm(false);
    //   setForm({
    //     frt_hour: "",
    //     frt_minute: "",
    //     frt_second: "",
    //     crt_hour: "",
    //     crt_minute: "",
    //     crt_second: "",
    //   });

      queryClient.invalidateQueries({
        queryKey: ["response"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const Month = {
    January: "January",
    February: "February",
    March: "March",
    April: "April",
    May: "May",
    June: "June",
    July: "July",
    August: "August",
    September: "September",
    October: "October",
    November: "November",
    December: "December",
  }

  const { data, isLoading } = useQuery({
    queryKey: ["staff", page],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        systemRole: "IT_STAFF",
      });

      const res = await fetch(`/api/users/user?${params}`);
      const json = await res.json();

      if (!res.ok) throw new Error(json?.error);

      return json;
    },
  });

  // Helper to add colors for pie charts
  const getColorForIndex = (index: number) => {
    const colors = [
      "var(--chart-1)",
      "var(--chart-2)",
      "var(--chart-3)",
      "var(--chart-4)",
      "var(--chart-5)",
    ];
    return colors[index % colors.length];
  };

  // Prepare ticket type data with colors
  const ticketTypeDataWithColors = ticketTypeCountsArray.map((item, index) => ({
    ...item,
    fill: getColorForIndex(index),
  }));

  // Prepare department data with colors
  const departmentDataWithColors = departmentCountsArray.map((item, index) => ({
    ...item,
    fill: getColorForIndex(index),
  }));

  // Generate chart configs dynamically for pie charts
  const ticketTypeChartConfig: any = {};
  ticketTypeCountsArray.forEach((item, index) => {
    ticketTypeChartConfig[item.type] = {
      label: item.type,
      color: getColorForIndex(index),
    };
  });

  const departmentChartConfig: any = {};
  departmentCountsArray.forEach((item, index) => {
    departmentChartConfig[item.department] = {
      label: item.department,
      color: getColorForIndex(index),
    };
  });


function ReportPageSkeleton() {
  return (
    <div className="h-full w-full flex flex-col gap-1">
      <div className="flex flex-col lg:flex-row w-full gap-1">
        <div className="w-full flex flex-col gap-1">
          {/* System Summary Skeleton */}
          <div className="h-fit w-full bg-white rounded-2xl border border-slate-200 shadow-sm">
            <Card className="rounded-2xl border-0 shadow-none">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-64 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="flex flex-col gap-1">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="pt-3 border-t flex-col items-start gap-1">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-64" />
              </CardFooter>
            </Card>
          </div>

          {/* Staff Skeleton */}
          <div className="h-fit w-full bg-white rounded-2xl border border-slate-200 shadow-sm">
            <Card className="rounded-2xl border-0 shadow-none">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-56 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-4 w-4 rounded-full" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Month Skeleton */}
          <div className="h-fit w-full bg-white rounded-2xl border border-slate-200 shadow-sm">
            <Card className="rounded-2xl border-0 shadow-none">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-48 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {[...Array(13)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-4 w-4" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* FR Result Skeleton */}
          <div className="h-fit w-full bg-white rounded-2xl border border-slate-200 shadow-sm">
            <Card className="rounded-2xl border-0 shadow-none">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-64 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-4 w-4 rounded-full" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* CR Result Skeleton */}
          <div className="h-fit w-full bg-white rounded-2xl border border-slate-200 shadow-sm">
            <Card className="rounded-2xl border-0 shadow-none">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-64 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-4 w-4 rounded-full" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* SLA Limits Skeleton */}
          <div className="h-fit w-full bg-white rounded-2xl border border-slate-200 shadow-sm">
            <Card className="rounded-2xl border-0 shadow-none">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-56 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  <Skeleton className="h-9 w-48" />
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex flex-col gap-2">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="pt-3 border-t">
                <Skeleton className="h-10 w-32" />
              </CardFooter>
            </Card>
          </div>
        </div>

        <div className="w-full flex flex-col gap-1">
          {/* First Row Skeleton */}
          <div className="flex flex-col lg:flex-row gap-1 h-auto lg:h-[30%] w-full">
            {/* Total Tickets Skeleton */}
            <div className="h-[300px] lg:h-full w-full lg:w-[30%] flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
              <Card className="h-full w-full rounded-2xl border-0 shadow-none flex flex-col">
                <CardHeader className="pb-2 shrink-0">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48 mt-2" />
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2">
                    <Skeleton className="h-16 w-24" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                </CardContent>
                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-48" />
                </CardFooter>
              </Card>
            </div>

            {/* Top Month Skeleton */}
            <div className="h-[300px] lg:h-full w-full lg:w-[40%] flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
              <Card className="h-full w-full rounded-2xl border-0 shadow-none flex flex-col">
                <CardHeader className="pb-2 shrink-0">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-56 mt-2" />
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                  <div className="w-full h-full p-4">
                    <div className="flex flex-col gap-2 h-full">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center gap-4">
                          <Skeleton className="h-3 w-8" />
                          <Skeleton className="h-4 flex-1" />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-56" />
                </CardFooter>
              </Card>
            </div>

            {/* Total SLA Skeleton */}
            <div className="w-full lg:w-[30%] h-[300px] lg:h-full flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
              <Card className="h-full w-full rounded-2xl border-0 shadow-none flex flex-col">
                <CardHeader className="pb-2 shrink-0">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-4 w-44 mt-2" />
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                  <div className="relative">
                    <Skeleton className="h-32 w-32 rounded-full" />
                    <Skeleton className="absolute inset-0 h-10 w-16 m-auto rounded" />
                  </div>
                </CardContent>
                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-48" />
                </CardFooter>
              </Card>
            </div>
          </div>

          {/* Second Row Skeleton */}
          <div className="flex flex-col lg:flex-row gap-1 h-auto lg:h-[40%] w-full">
            {/* Ticket Request Count Skeleton */}
            <div className="w-full h-[420px] lg:h-full lg:w-[40%] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm">
              <Card className="h-full w-full flex flex-col rounded-2xl border-0 shadow-none">
                <CardHeader className="pb-2 shrink-0">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-4 w-64 mt-2" />
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                  <Skeleton className="w-full h-full" />
                </CardContent>
                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-48" />
                </CardFooter>
              </Card>
            </div>

            {/* Ticket Type Counts Skeleton */}
            <div className="h-[300px] lg:h-full w-full lg:w-[30%] flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
              <Card className="h-full w-full rounded-2xl flex flex-col">
                <CardHeader className="pb-2 shrink-0">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-56 mt-2" />
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                  <Skeleton className="h-40 w-40 rounded-full" />
                </CardContent>
                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-48" />
                </CardFooter>
              </Card>
            </div>

            {/* Most Department Skeleton */}
            <div className="w-full h-[300px] lg:h-full lg:w-[30%] flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
              <Card className="h-full w-full rounded-2xl flex flex-col">
                <CardHeader className="pb-2 shrink-0">
                  <Skeleton className="h-5 w-56" />
                  <Skeleton className="h-4 w-56 mt-2" />
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                  <Skeleton className="h-40 w-40 rounded-full" />
                </CardContent>
                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                  <Skeleton className="h-4 w-56" />
                  <Skeleton className="h-3 w-56" />
                </CardFooter>
              </Card>
            </div>
          </div>

          {/* Third Row Skeleton */}
          <div className="flex flex-col lg:flex-row gap-2 h-auto lg:h-[30%] w-full">
            <div className="w-full flex flex-col lg:flex-row gap-1 h-auto lg:h-full">
              {/* First Response Result Skeleton */}
              <div className="w-full h-[300px] lg:h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm">
                <Card className="h-full w-full flex flex-col rounded-2xl border-0 shadow-none">
                  <CardHeader className="pb-2 shrink-0">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-56 mt-2" />
                  </CardHeader>
                  <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                    <Skeleton className="w-full h-full" />
                  </CardContent>
                  <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                    <Skeleton className="h-4 w-72" />
                    <Skeleton className="h-3 w-56" />
                  </CardFooter>
                </Card>
              </div>

              {/* FR SLA Skeleton */}
              <div className="h-full w-full lg:w-70 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
                <Card className="h-full w-full rounded-2xl border-0 shadow-none flex flex-col">
                  <CardHeader className="pb-2 shrink-0">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-4 w-64 mt-2" />
                  </CardHeader>
                  <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-2">
                      <Skeleton className="h-16 w-24" />
                      <Skeleton className="h-4 w-36" />
                    </div>
                  </CardContent>
                  <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                    <Skeleton className="h-4 w-60" />
                    <Skeleton className="h-3 w-56" />
                  </CardFooter>
                </Card>
              </div>
            </div>

            <div className="w-full flex flex-col lg:flex-row gap-1 h-auto lg:h-full">
              {/* Close Time Result Skeleton */}
              <div className="w-full h-[300px] lg:h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm">
                <Card className="h-full w-full flex flex-col rounded-2xl border-0 shadow-none">
                  <CardHeader className="pb-2 shrink-0">
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="h-4 w-56 mt-2" />
                  </CardHeader>
                  <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                    <Skeleton className="w-full h-full" />
                  </CardContent>
                  <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                    <Skeleton className="h-4 w-72" />
                    <Skeleton className="h-3 w-56" />
                  </CardFooter>
                </Card>
              </div>

              {/* CT SLA Skeleton */}
              <div className="h-full w-full lg:w-70 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
                <Card className="h-full w-full rounded-2xl border-0 shadow-none flex flex-col">
                  <CardHeader className="pb-2 shrink-0">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-4 w-64 mt-2" />
                  </CardHeader>
                  <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-2">
                      <Skeleton className="h-16 w-24" />
                      <Skeleton className="h-4 w-36" />
                    </div>
                  </CardContent>
                  <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3">
                    <Skeleton className="h-4 w-60" />
                    <Skeleton className="h-3 w-56" />
                  </CardFooter>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


  return (
    <div className="h-full w-full flex flex-col gap-1">
        <div className="flex flex-col lg:flex-row w-full gap-1">
            <div className="w-full flex flex-col gap-1">
                <div className="h-fit w-full bg-white rounded-sm border">
                    <Card className="rounded-sm border-0 shadow-none">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">System Summary</CardTitle>
                            <CardDescription>
                                Overview of current ticket statistics and performance
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="flex flex-col gap-1">
                                    <p className="text-sm text-muted-foreground">Total Tickets</p>
                                    <p className="text-md font-bold">{totalTicketCount}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <p className="text-sm text-muted-foreground">Top Month</p>
                                    <p className="text-md font-bold">
                                        {topMonth?.month}
                                    </p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <p className="text-sm text-muted-foreground">Top Ticket Type</p>
                                    <p className="text-md font-bold">
                                        {topTicketType ? `${topTicketType.type}` : "—"}
                                    </p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <p className="text-sm text-muted-foreground">Top Department</p>
                                    <p className="text-md font-bold">
                                        {departmentCountsArray?.[0]?.department || "—"}
                                    </p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <p className="text-sm text-muted-foreground">FR SLA</p>
                                    <p className="text-md font-bold text-green-600">{frtSLA}%</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <p className="text-sm text-muted-foreground">CT SLA</p>
                                    <p className="text-md font-bold text-blue-600">{crtSLA}%</p>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="pt-3 border-t flex-col items-start gap-1 text-sm">
                            <div className="flex items-center gap-2 font-medium leading-none">
                                <span className="text-md font-bold">{totalSLA}%</span> Total SLA
                            </div>
                            <div className="text-muted-foreground">
                                Combined First Response and Close Time compliance
                            </div>
                        </CardFooter>
                    </Card>
                </div>
                <div className="h-fit w-full bg-white rounded-sm border">
                    <Card className="rounded-sm border-0 shadow-none">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">Staff</CardTitle>
                            <CardDescription>
                                Filter tickets by assigned staff member
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <FieldSet className="w-full">
                                <FieldLegend className="sr-only">Staff:</FieldLegend>
                                <RadioGroup value={selectedUser} onValueChange={setSelectedUser} className="flex flex-col gap-2">
                                    <div key="all" className="flex items-center gap-3">
                                        <RadioGroupItem value="all" id="all" />
                                        <Label htmlFor="all">All</Label>
                                    </div>
                                    {data?.data?.map((staff: Staff) => (
                                        <div key={staff.user_id} className="flex items-center gap-3">
                                            <RadioGroupItem value={staff.user_id} id={staff.user_id} />
                                            <Label htmlFor={staff.user_id}>{staff.name} - {staff.role}</Label>
                                        </div>
                                    ))}
                                </RadioGroup>
                            </FieldSet>
                        </CardContent>
                    </Card>
                </div>
                <div className="h-fit w-full bg-white rounded-sm border">
                    <Card className="rounded-sm border-0 shadow-none">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">Month</CardTitle>
                            <CardDescription>
                                Filter tickets by month
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <FieldSet className="w-full">
                                <FieldLegend className="sr-only">Month:</FieldLegend>
                                <FieldGroup className="grid grid-cols-2 gap-2">
                                    <div key="all" className="flex items-center gap-3">
                                        <Checkbox 
                                            id="month-all-checkbox" 
                                            name="month-all-checkbox" 
                                            checked={selectedMonths.length === 0}
                                            onCheckedChange={(checked) => {
                                                if (checked) {
                                                    setSelectedMonths([]);
                                                }
                                            }}
                                        />
                                        <FieldLabel htmlFor="month-all-checkbox" className="font-normal">All</FieldLabel>
                                    </div>
                                    {monthNames.map((month) => (
                                        <Field key={month} orientation="horizontal">
                                        <Checkbox
                                            id={`month-${month}-checkbox`}
                                            name={`month-${month}-checkbox`}
                                            checked={selectedMonths.includes(month)}
                                            onCheckedChange={(checked) => {
                                                if (checked) {
                                                    setSelectedMonths((prev) => [...prev, month]);
                                                } else {
                                                    setSelectedMonths((prev) => prev.filter(m => m !== month));
                                                }
                                            }}
                                        />
                                        <FieldLabel
                                            htmlFor={`month-${month}-checkbox`}
                                            className="font-normal"
                                        >
                                            {month}
                                        </FieldLabel>
                                        </Field>
                                    ))}
                                </FieldGroup>
                            </FieldSet>
                        </CardContent>
                    </Card>
                </div>
                <div className="h-fit w-full bg-white rounded-sm border">
                    <Card className="rounded-sm border-0 shadow-none">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">First Response Result</CardTitle>
                            <CardDescription>
                                Filter tickets by First Response SLA status
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <FieldSet className="w-full">
                                <FieldLegend className="sr-only">First Response Result:</FieldLegend>
                                <RadioGroup value={frtResultFilter} onValueChange={setFrtResultFilter} className="flex flex-col gap-2">
                                    <div className="flex items-center gap-3">
                                        <RadioGroupItem value="all" id="frt-all" />
                                        <Label htmlFor="frt-all">All</Label>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <RadioGroupItem value="achieved" id="frt-achieved" />
                                        <Label htmlFor="frt-achieved">Achieved</Label>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <RadioGroupItem value="failed" id="frt-failed" />
                                        <Label htmlFor="frt-failed">Failed</Label>
                                    </div>
                                </RadioGroup>
                            </FieldSet>
                        </CardContent>
                    </Card>
                </div>
                <div className="h-fit w-full bg-white rounded-sm border">
                    <Card className="rounded-sm border-0 shadow-none">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">Close Response Result</CardTitle>
                            <CardDescription>
                                Filter tickets by Close Time SLA status
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <FieldSet className="w-full">
                                <FieldLegend className="sr-only">Close Response Result:</FieldLegend>
                                <RadioGroup value={crtResultFilter} onValueChange={setCrtResultFilter} className="flex flex-col gap-2">
                                    <div className="flex items-center gap-3">
                                        <RadioGroupItem value="all" id="crt-all" />
                                        <Label htmlFor="crt-all">All</Label>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <RadioGroupItem value="achieved" id="crt-achieved" />
                                        <Label htmlFor="crt-achieved">Achieved</Label>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <RadioGroupItem value="failed" id="crt-failed" />
                                        <Label htmlFor="crt-failed">Failed</Label>
                                    </div>
                                </RadioGroup>
                            </FieldSet>
                        </CardContent>
                    </Card>
                </div>
                <div className="h-fit w-full bg-white rounded-sm border">
                    <Card className="rounded-sm border-0 shadow-none">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">SLA Limits</CardTitle>
                            <CardDescription>
                                Set First Response and Close Time SLA limits
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Tabs defaultValue="FRT" className="w-full">
                                <TabsList>
                                    <TabsTrigger value="FRT">First Response Time</TabsTrigger>
                                    <TabsTrigger value="CRT">Close Response Time</TabsTrigger>
                                </TabsList>
                                <TabsContent value="FRT">
                                    <div className="flex flex-col items-start justify-start gap-4">
                                        <div className="w-full">
                                            <label className="mb-2 block text-sm font-medium">
                                                FRT Peak Allowance
                                            </label>

                                            <div className="flex flex-col gap-2">
                                                <div>
                                                    <label className="mb-1 block text-xs text-muted-foreground">
                                                        Hours
                                                    </label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        placeholder="Enter hours"
                                                        value={form.frt_hour || dummyLimit.dummy_frt_hour}
                                                        disabled={limitLoading}
                                                        onChange={(e) => setForm((prev) => ({ ...prev, frt_hour: e.target.value }))}
                                                        className="focus-visible:ring-0 focus-visible:ring-offset-0"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-xs text-muted-foreground">
                                                        Minutes
                                                    </label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        max="59"
                                                        placeholder="Enter minutes"
                                                        value={form.frt_minute  || dummyLimit.dummy_frt_minute}
                                                        disabled={limitLoading}
                                                        onChange={(e) => setForm((prev) => ({ ...prev, frt_minute: e.target.value }))}
                                                        className="focus-visible:ring-0 focus-visible:ring-offset-0"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-xs text-muted-foreground">
                                                        Seconds
                                                    </label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        max="59"
                                                        placeholder="Enter seconds"
                                                        value={form.frt_second || dummyLimit.dummy_frt_second}
                                                        disabled={limitLoading}
                                                        onChange={(e) => setForm((prev) => ({ ...prev, frt_second: e.target.value }))}
                                                        className="focus-visible:ring-0 focus-visible:ring-offset-0"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="CRT"> 
                       <div className="flex flex-col items-start justify-start gap-4">
                            <div className="w-full">
                                <label className="mb-2 block text-sm font-medium">
                                    CRT Peak Allowance
                                </label>

                                <div className="flex flex-col gap-2">
                                    <div>
                                        <label className="mb-1 block text-xs text-muted-foreground">
                                            Hours
                                        </label>
                                            <Input
                                            type="number"
                                            min="0"
                                            placeholder="Enter hours"
                                            value={form.crt_hour || dummyLimit.dummy_crt_hour}
                                            disabled={limitLoading}
                                            onChange={(e) => setForm((prev) => ({ ...prev, crt_hour: e.target.value }))}
                                            className="focus-visible:ring-0 focus-visible:ring-offset-0"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs text-muted-foreground">
                                            Minutes
                                        </label>
                                        <Input
                                            type="number"
                                            min="0"
                                            max="59"
                                            placeholder="Enter minutes"
                                            value={form.crt_minute || dummyLimit.dummy_crt_minute}
                                            disabled={limitLoading}
                                            onChange={(e) => setForm((prev) => ({ ...prev, crt_minute: e.target.value }))}
                                            className="focus-visible:ring-0 focus-visible:ring-offset-0"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs text-muted-foreground">
                                            Seconds
                                        </label>
                                        <Input
                                            type="number"
                                            min="0"
                                            max="59"
                                            placeholder="Enter seconds"
                                            value={form.crt_second || dummyLimit.dummy_crt_second}
                                            disabled={limitLoading}
                                            onChange={(e) => setForm((prev) => ({ ...prev, crt_second: e.target.value }))}
                                            className="focus-visible:ring-0 focus-visible:ring-offset-0"
                                        />
                                    </div>
                                </div>
                            </div>
                            </div>
                        </TabsContent>
                    </Tabs>
                    </CardContent>
                    <CardFooter className="pt-3 border-t">
                        <Button onClick={limitData?.data?.[0] ? handleUpdateLimit : handleCreateLimit}>
                        {limitData?.data?.[0] ? "Update Limit" : "Create Limit"}
                        </Button>
                    </CardFooter>
                    </Card>
                </div>
            </div>
            <div className="w-full flex flex-col gap-1">
                {isLoadingTickets ? (
          <ReportPageSkeleton />
        ) : ticketsError ? (
          <div className="h-full flex items-center justify-center text-red-500">
            Error loading data
          </div>
        ) : (
                    <>
                <div className="flex flex-col lg:flex-row gap-1 h-auto lg:h-[30%] w-full lg:w-[100vw]">
                    {/* Total Ticket Summary Card */}
                    <div className="h-[300px] lg:h-full w-full lg:w-[30%] flex flex-col items-center justify-center bg-white rounded-sm border">
                        <Card className="h-full w-full rounded-sm border-0 shadow-none flex flex-col">
                            <CardHeader className="pb-2 shrink-0">
                                <CardTitle className="text-base">Total Tickets</CardTitle>
                                <CardDescription>
                                    {totalTicketCount > 0
                                        ? "All tickets received"
                                        : "No tickets yet"}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                                <div className="flex flex-col items-center justify-center">
                                    <p className="text-5xl font-bold">{totalTicketCount}</p>
                                    <p className="text-muted-foreground">Tickets</p>
                                </div>
                            </CardContent>
                            <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                <div className="flex items-center gap-2 font-medium leading-none">
                                    <TrendingUp className="h-4 w-4 text-chart-1" />
                                    {totalTicketCount} total tickets
                                </div>
                                <div className="leading-none text-muted-foreground">
                                    Summary of all tickets
                                </div>
                            </CardFooter>
                        </Card>
                    </div>
                    <div className="h-[300px] lg:h-full w-full lg:w-[40%] flex flex-col items-center justify-center bg-white rounded-sm border">
                        <Card className="h-full w-full rounded-sm border-0 shadow-none flex flex-col">
                            <CardHeader className="pb-2 shrink-0">
                                <CardTitle className="text-base">Top Ticket Occured Per Month</CardTitle>
                                <CardDescription>
                                    {topMonth && topMonth.count > 0
                                        ? `${topMonth.month} had the most activity`
                                        : "No ticket data yet"}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                                {ticketsPerMonth.some((m) => m.count > 0) ? (
                                    <ChartContainer config={chartBarConfig} className="h-full w-full">
                                        <BarChart
                                            accessibilityLayer
                                            data={ticketsPerMonth}
                                            layout="vertical"
                                            margin={{ left: 0, right: 16, top: 0, bottom: 0 }}
                                            barCategoryGap="20%"
                                        >
                                            <XAxis type="number" dataKey="count" hide />
                                            <YAxis
                                                dataKey="month"
                                                type="category"
                                                tickLine={false}
                                                tickMargin={8}
                                                axisLine={false}
                                                width={36}
                                                tickFormatter={(value) => value.slice(0, 3)}
                                                tick={{ fontSize: 12 }}
                                            />
                                            <ChartTooltip
                                                cursor={false}
                                                content={<ChartTooltipContent hideLabel />}
                                            />
                                            <Bar
                                                dataKey="count"
                                                fill="var(--chart-1)"
                                                radius={[0, 6, 6, 0]}
                                                barSize={14}
                                            >
                                                <LabelList
                                                    dataKey="count"
                                                    position="right"
                                                    offset={6}
                                                    className="fill-foreground text-xs font-medium"
                                                />
                                            </Bar>
                                        </BarChart>
                                    </ChartContainer>
                                ) : (
                                    <div className="text-center text-muted-foreground">
                                        <p className="text-lg font-medium">No data available</p>
                                        <p className="text-sm">Try adjusting your filters</p>
                                    </div>
                                )}
                            </CardContent>
                            <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                <div className="flex items-center gap-2 font-medium leading-none">
                                    <TrendingUp className="h-4 w-4 text-chart-1" />
                                    {topMonth?.count ?? 0} tickets in {topMonth?.month ?? "—"}
                                </div>
                                <div className="leading-none text-muted-foreground">
                                    Ticket volume by month (Jan - Dec)
                                </div>
                            </CardFooter>
                        </Card>
                    </div>
                    {/* Total SLA Card */}
                    <div className="w-full lg:w-[30%] h-[300px] lg:h-full flex flex-col items-center justify-center bg-white rounded-sm border">
                        <Card className="h-full w-full rounded-sm border-0 shadow-none flex flex-col">
                            <CardHeader className="pb-2 shrink-0">
                                <CardTitle className="text-base">Total SLA</CardTitle>
                                <CardDescription>
                                    Current SLA performance
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                                <div className="relative">
                                    <Shield className="w-[150px] h-[150px] lg:w-[200px] lg:h-55 text-stone-600" />
                                    <span className="absolute inset-0 flex items-center justify-center text-3xl lg:text-4xl font-bold">
                                        {totalSLA}%
                                    </span>
                                </div>
                            </CardContent>
                            <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                <div className="flex items-center gap-2 font-medium leading-none">
                                    <TrendingUp className="h-4 w-4 text-chart-1" />
                                    {totalSLA}% total SLA
                                </div>
                                <div className="leading-none text-muted-foreground">
                                    Overall SLA compliance
                                </div>
                            </CardFooter>
                        </Card>
                    </div>
                </div>
                <div className="flex flex-col lg:flex-row gap-1 h-auto lg:h-[40%] w-full lg:w-[100vw]">
                    {/* Ticket Request Count */}
                    <div className="w-full h-[420px] lg:h-full lg:w-[40%] flex flex-col bg-white rounded-sm border">
                        <Card className="h-full w-full flex flex-col rounded-sm border-0 shadow-none">
                            <CardHeader className="pb-2 shrink-0">
                                <CardTitle className="text-base">Ticket Request Count</CardTitle>
                                <CardDescription>
                                    {uniqueTicketTypes.length > 0
                                        ? `${uniqueTicketTypes[0]} is the most common type`
                                        : "No ticket data yet"}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                            {uniqueTicketTypes.length === 0 ? (
                                <div className="text-center text-muted-foreground">
                                    <p className="text-lg font-medium">No data available</p>
                                    <p className="text-sm">Try adjusting your filters</p>
                                </div>
                            ) : (
                                <ChartContainer
                                    config={ticketRequestChartConfig}
                                    className="h-full w-full"
                                >
                                    <AreaChart data={stackedAreaData}>
                                    <defs>
                                        {uniqueTicketTypes.map((type, index) => (
                                            <linearGradient
                                                key={type}
                                                id={`fill-${type}`}
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor={chartColors[index % chartColors.length]}
                                                    stopOpacity={0.8}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor={chartColors[index % chartColors.length]}
                                                    stopOpacity={0.1}
                                                />
                                            </linearGradient>
                                        ))}
                                    </defs>

                                    <CartesianGrid vertical={false} />

                                    <XAxis
                                        dataKey="month"
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={8}
                                    />

                                    <YAxis />

                                    <ChartTooltip
                                        cursor={false}
                                        content={<ChartTooltipContent />}
                                    />

                                    <ChartLegend content={<ChartLegendContent />} />

                                    {uniqueTicketTypes.map((type, index) => (
                                        <Area
                                            key={type}
                                            type="natural"
                                            dataKey={type}
                                            stackId="tickets"
                                            stroke={chartColors[index % chartColors.length]}
                                            strokeWidth={2}
                                            fill={`url(#fill-${type})`}
                                            dot={{ r: 3 }}
                                            activeDot={{ r: 5 }}
                                        />
                                    ))}
                                    </AreaChart>
                                </ChartContainer>
                            )}
                            </CardContent>
                            <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                <div className="flex items-center gap-2 font-medium leading-none">
                                    <TrendingUp className="h-4 w-4 text-chart-1" />
                                    {topTicketType ? `${topTicketType.count} ${topTicketType.type} tickets` : "No data"}
                                </div>
                                <div className="leading-none text-muted-foreground">
                                    Ticket types over time
                                </div>
                            </CardFooter>
                        </Card>
                    </div>
                    {/* Ticket Type Counts */}
                    <div className="h-[300px] lg:h-full w-full lg:w-[30%] flex flex-col items-center justify-center bg-white rounded-sm border">
                        <Card className="h-full w-full rounded-sm flex flex-col">
                        <CardHeader className="pb-2 shrink-0">
                            <CardTitle className="text-base">Ticket Type Counts</CardTitle>
                            <CardDescription>
                                {topTicketType
                                    ? `${topTicketType.type} is the most common`
                                    : "No ticket data yet"}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                            {ticketTypeDataWithColors.length > 0 ? (
                                <ChartContainer
                                    config={ticketTypeChartConfig}
                                    className="h-full w-full [&_.recharts-pie-label-text]:fill-foreground"
                                >
                                    <PieChart>
                                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                    <Pie
                                        data={ticketTypeDataWithColors}
                                        dataKey="count"
                                        nameKey="type"
                                        label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
                                        outerRadius="60%"
                                    />
                                    <ChartLegend 
                                        verticalAlign="bottom"
                                        align="center"
                                        layout="horizontal"
                                        content={<ChartLegendContent />} 
                                    />
                                    </PieChart>
                                </ChartContainer>
                            ) : (
                                <div className="text-center text-muted-foreground">
                                    <p className="text-lg font-medium">No data available</p>
                                    <p className="text-sm">Try adjusting your filters</p>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                            <div className="flex items-center gap-2 font-medium leading-none">
                                <TrendingUp className="h-4 w-4 text-chart-1" />
                                {topTicketType ? `${topTicketType.count} ${topTicketType.type} tickets` : "No data"}
                            </div>
                            <div className="leading-none text-muted-foreground">
                                Distribution of ticket types
                            </div>
                        </CardFooter>
                        </Card>
                    </div>
                    {/* Most Department Request Ticket */}
                    <div className="w-full h-[300px] lg:h-full lg:w-[30%] flex flex-col items-center justify-center bg-white rounded-sm border">
                        <Card className="h-full w-full rounded-sm flex flex-col">
                        <CardHeader className="pb-2 shrink-0">
                            <CardTitle className="text-base">Most Department Request Ticket</CardTitle>
                            <CardDescription>
                                {topDepartment
                                    ? `${topDepartment.department} has the most requests`
                                    : "No ticket data yet"}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                            {departmentDataWithColors.length > 0 ? (
                                <ChartContainer
                                    config={departmentChartConfig}
                                    className="h-full w-full [&_.recharts-pie-label-text]:fill-foreground"
                                >
                                    <PieChart>
                                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                    <Pie
                                        data={departmentDataWithColors}
                                        dataKey="count"
                                        nameKey="department"
                                        label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
                                        outerRadius="60%"
                                    />
                                    <ChartLegend content={<ChartLegendContent />} />
                                    </PieChart>
                                </ChartContainer>
                            ) : (
                                <div className="text-center text-muted-foreground">
                                    <p className="text-lg font-medium">No data available</p>
                                    <p className="text-sm">Try adjusting your filters</p>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                            <div className="flex items-center gap-2 font-medium leading-none">
                                <TrendingUp className="h-4 w-4 text-chart-1" />
                                {topDepartment ? `${topDepartment.count} tickets from ${topDepartment.department}` : "No data"}
                            </div>
                            <div className="leading-none text-muted-foreground">
                                Ticket requests by department
                            </div>
                        </CardFooter>
                        </Card>
                    </div>
                </div>
                    </>
                )}
                <div className="flex flex-col lg:flex-row gap-2 h-auto h-full lg:h-[30%] w-full lg:w-[100vw]">
                    <div className="w-full flex flex-col lg:flex-row gap-1 h-auto lg:h-full">
                        {/* First Response Result */}
                        <div className="w-full h-[300px] lg:h-full flex flex-col bg-white rounded-sm border">
                            <Card className="h-full w-full flex flex-col rounded-sm border-0 shadow-none">
                                <CardHeader className="pb-2 shrink-0">
                                    <CardTitle className="text-base">First Response Result</CardTitle>
                                    <CardDescription>
                                        {frtHeaderDescription}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                                    {frtChartData.length > 0 ? (
                                        <ChartContainer
                                            config={frtChartConfig}
                                            className="h-full w-full"
                                        >
                                            <AreaChart data={frtChartData}>
                                            <defs>
                                                <linearGradient id="fillAchieved" x1="0" y1="0" x2="0" y2="1">
                                                <stop
                                                    offset="5%"
                                                    stopColor="var(--chart-1)"
                                                    stopOpacity={0.8}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="var(--chart-1)"
                                                    stopOpacity={0.1}
                                                />
                                                </linearGradient>

                                                <linearGradient id="fillFailed" x1="0" y1="0" x2="0" y2="1">
                                                <stop
                                                    offset="5%"
                                                    stopColor="var(--chart-2)"
                                                    stopOpacity={0.8}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="var(--chart-2)"
                                                    stopOpacity={0.1}
                                                />
                                                </linearGradient>
                                            </defs>

                                            <CartesianGrid vertical={false} />

                                            <XAxis
                                                dataKey="date"
                                                tickLine={false}
                                                axisLine={false}
                                                tickMargin={8}
                                                minTickGap={32}
                                                tickFormatter={(value) => {
                                                const date = new Date(value);
                                                return date.toLocaleDateString("en-US", {
                                                    month: "short",
                                                    day: "numeric",
                                                });
                                                }}
                                            />

                                            <YAxis />

                                            <ChartTooltip
                                                cursor={false}
                                                content={
                                                <ChartTooltipContent
                                                    labelFormatter={(value) =>
                                                    new Date(value).toLocaleDateString("en-US", {
                                                        month: "short",
                                                        day: "numeric",
                                                    })
                                                    }
                                                    indicator="dot"
                                                />
                                                }
                                            />

                                            <Area
                                                dataKey="Failed"
                                                type="natural"
                                                fill="url(#fillFailed)"
                                                stroke="var(--chart-2)"
                                                stackId="a"
                                            />

                                            <Area
                                                dataKey="Achieved"
                                                type="natural"
                                                fill="url(#fillAchieved)"
                                                stroke="var(--chart-1)"
                                                stackId="a"
                                            />

                                            <ChartLegend content={<ChartLegendContent />} />
                                            </AreaChart>
                                        </ChartContainer>
                                    ) : (
                                        <div className="text-center text-muted-foreground">
                                            <p className="text-lg font-medium">No data available</p>
                                            <p className="text-sm">Try adjusting your filters</p>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                    <div className="flex items-center gap-2 font-medium leading-none">
                                        <TrendingUp className="h-4 w-4 text-chart-1" />
                                        {totalAchieved} Achieved ({frtAchievedPercentage}%), {totalFailed} Failed ({frtFailedPercentage}%)
                                    </div>
                                    <div className="leading-none text-muted-foreground">
                                        First response time performance
                                    </div>
                                </CardFooter>
                            </Card>
                        </div>
                        <div className="h-full w-full lg:w-70 flex flex-col items-center justify-center bg-white rounded-sm border">
                            <Card className="h-full w-full rounded-sm border-0 shadow-none flex flex-col">
                                <CardHeader className="pb-2 shrink-0">
                                    <CardTitle className="text-base">FR SLA</CardTitle>
                                    <CardDescription>
                                        Achieved First Response Time Compliance
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                                    <div className="flex flex-col items-center justify-center">
                                        <p className="text-5xl font-bold">{frtSLA}%</p>
                                        <p className="text-muted-foreground">Achieved Compliance</p>
                                    </div>
                                </CardContent>
                                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                    <div className="flex items-center gap-2 font-medium leading-none">
                                        <TrendingUp className="h-4 w-4 text-chart-1" />
                                        {totalAchieved} of {totalValidFRT} responded within limit
                                    </div>
                                    <div className="leading-none text-muted-foreground">
                                        First response SLA performance
                                    </div>
                                </CardFooter>
                            </Card>
                        </div>
                    </div>
                    <div className="w-full flex flex-col lg:flex-row gap-1 h-auto lg:h-full">
                        {/* Close Time Result */}
                        <div className="w-full h-[300px] lg:h-full flex flex-col bg-white rounded-sm border">
                            <Card className="h-full w-full flex flex-col rounded-sm border-0 shadow-none">
                                <CardHeader className="pb-2 shrink-0">
                                    <CardTitle className="text-base">Close Time Result</CardTitle>
                                    <CardDescription>
                                        {crtHeaderDescription}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                                    {crtChartData.length > 0 ? (
                                        <ChartContainer
                                            config={crtChartConfig}
                                            className="h-full w-full"
                                        >
                                            <AreaChart data={crtChartData}>
                                            <defs>
                                                <linearGradient id="fillAchievedCrt" x1="0" y1="0" x2="0" y2="1">
                                                <stop
                                                    offset="5%"
                                                    stopColor="var(--chart-1)"
                                                    stopOpacity={0.8}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="var(--chart-1)"
                                                    stopOpacity={0.1}
                                                />
                                                </linearGradient>

                                                <linearGradient id="fillFailedCrt" x1="0" y1="0" x2="0" y2="1">
                                                <stop
                                                    offset="5%"
                                                    stopColor="var(--chart-2)"
                                                    stopOpacity={0.8}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="var(--chart-2)"
                                                    stopOpacity={0.1}
                                                />
                                                </linearGradient>
                                            </defs>

                                            <CartesianGrid vertical={false} />

                                            <XAxis
                                                dataKey="date"
                                                tickLine={false}
                                                axisLine={false}
                                                tickMargin={8}
                                                minTickGap={32}
                                                tickFormatter={(value) => {
                                                const date = new Date(value);
                                                return date.toLocaleDateString("en-US", {
                                                    month: "short",
                                                    day: "numeric",
                                                });
                                                }}
                                            />

                                            <YAxis />

                                            <ChartTooltip
                                                cursor={false}
                                                content={
                                                <ChartTooltipContent
                                                    labelFormatter={(value) =>
                                                    new Date(value).toLocaleDateString("en-US", {
                                                        month: "short",
                                                        day: "numeric",
                                                    })
                                                    }
                                                    indicator="dot"
                                                />
                                                }
                                            />

                                            <Area
                                                dataKey="Failed"
                                                type="natural"
                                                fill="url(#fillFailedCrt)"
                                                stroke="var(--chart-2)"
                                                stackId="a"
                                            />

                                            <Area
                                                dataKey="Achieved"
                                                type="natural"
                                                fill="url(#fillAchievedCrt)"
                                                stroke="var(--chart-1)"
                                                stackId="a"
                                            />

                                            <ChartLegend content={<ChartLegendContent />} />
                                            </AreaChart>
                                        </ChartContainer>
                                    ) : (
                                        <div className="text-center text-muted-foreground">
                                            <p className="text-lg font-medium">No data available</p>
                                            <p className="text-sm">Try adjusting your filters</p>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                    <div className="flex items-center gap-2 font-medium leading-none">
                                        <TrendingUp className="h-4 w-4 text-chart-1" />
                                        {crtTotalAchieved} Achieved ({achievedPercentage}%), {crtTotalFailed} Failed ({failedPercentage}%)
                                    </div>
                                    <div className="leading-none text-muted-foreground">
                                        Ticket close time performance
                                    </div>
                                </CardFooter>
                            </Card>
                        </div>
                        <div className="h-full w-full lg:w-70 flex flex-col items-center justify-center bg-white rounded-sm border">
                            <Card className="h-full w-full rounded-sm border-0 shadow-none flex flex-col">
                                <CardHeader className="pb-2 shrink-0">
                                    <CardTitle className="text-base">CT SLA</CardTitle>
                                    <CardDescription>
                                        Achieved Close Response Time Compliance
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 min-h-0 pb-2 flex items-center justify-center">
                                    <div className="flex flex-col items-center justify-center">
                                        <p className="text-5xl font-bold">{crtSLA}%</p>
                                        <p className="text-muted-foreground">Achieved Compliance</p>
                                    </div>
                                </CardContent>
                                <CardFooter className="shrink-0 flex-col items-start gap-1 border-t pt-3 text-sm">
                                    <div className="flex items-center gap-2 font-medium leading-none">
                                        <TrendingUp className="h-4 w-4 text-chart-1" />
                                        {crtTotalAchieved} of {totalValidCRT} closed within limit
                                    </div>
                                    <div className="leading-none text-muted-foreground">
                                        Close time SLA performance
                                    </div>
                                </CardFooter>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
}