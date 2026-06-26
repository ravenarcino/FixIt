"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Avatar from "react-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Field,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectLabel,
  SelectGroup,
} from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { MoreHorizontal, Trash2, MessageCircleMore, XIcon, Send, Calendar as CalendarIcon, CheckCircle2, AlertCircle, Clock, Loader2 } from "lucide-react";
import * as React from "react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type Ticket = {
  id: number;
  ticket_id: string;
  userId: string;
  status: "OPEN" | "ON_PROCESS" | "WAITING" | "CLOSED" | "UNRESOLVE";
  ticket_type: string;
  content: string;
  date_appointment: string;
  createdAt: string;
  resolveAt?: string;
  assignee?: string;
  first_response_time?: string;
  close_response_time?: string;
  user: {
    user_id: string;
    name: string;
    email: string;
    department: string;
    role: string;
  };
  it_staff?: {
    user_id: string;
    name: string;
    email: string;
    department?: string;
    role: string;
  };
};

type Messages = {
  id: number;
  messageId: string;
  userId: string;
  ticketId: string;
  message: string;
  createdAt: string;
  updatedAt: string;
  user: {
    user_id: string;
    name: string;
    email: string;
    department: string;
    role: string;
  };
};

type Limit = {
  id: number;
  limit_id: string;
  FRT_Peak_Allowance?: string;
  CRT_Peak_Allowance?: string;
};

const tabs = ["ON_PROCESS", "WAITING", "CLOSED", "UNRESOLVE"] as const;
type Tab = (typeof tabs)[number];

const tabLabels: Record<Tab, string> = {
  ON_PROCESS: "Ongoing",
  WAITING: "Waiting",
  CLOSED: "Closed",
  UNRESOLVE: "Unresolved",
};

const statusConfig: Record<Tab, {
  label: string;
  icon: React.ReactNode;
  badge: string;
  dot: string;
}> = {
  ON_PROCESS: { label: "Ongoing", icon: <Loader2 className="w-3 h-3" />, badge: "bg-blue-50 text-blue-700 ring-1 ring-blue-200", dot: "bg-blue-500" },
  WAITING: { label: "Waiting", icon: <Clock className="w-3 h-3" />, badge: "bg-amber-50 text-amber-700 ring-1 ring-amber-200", dot: "bg-amber-500" },
  CLOSED: { label: "Closed", icon: <CheckCircle2 className="w-3 h-3" />, badge: "bg-slate-100 text-slate-600 ring-1 ring-slate-200", dot: "bg-slate-400" },
  UNRESOLVE: { label: "Unresolved", icon: <AlertCircle className="w-3 h-3" />, badge: "bg-red-50 text-red-700 ring-1 ring-red-200", dot: "bg-red-500" },
};

const fieldLabel = "block text-xs font-medium text-slate-500 mb-1.5";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("ON_PROCESS");
  const [openMessageForm, setOpenMessageForm] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [openPopup, setOpenPopup] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [page, setPage] = useState(1);
  const limit = 10;
  const queryClient = useQueryClient();
  const [hasChosenTicket, setHasChosenTicket] = useState(false);
  const [message, setMessage] = useState({ message: "" });
  const [seenTickets, setSeenTickets] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    return JSON.parse(localStorage.getItem("seenTickets") || "{}");
  });

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleDeleteTicket = async () => {
    if (!selectedTicket) return;
    const loadingToast = toast.loading("Deleting ticket...");
    setDeleting(true);
    try {
      const res = await fetch(`/api/tickets/${selectedTicket.ticket_id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemRole: "IT_STAFF" }),
      });
      const data = await res.json();
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      if (!res.ok) {
        toast.error("Failed to delete ticket");
        console.log("Error:", data);
        return;
      }
      toast.success(`Ticket has been deleted`);
      setOpenDialog(false);
      setSelectedTicket(null);
      setDeleting(false);
      queryClient.invalidateQueries({ queryKey: ["ticket"] });
      queryClient.invalidateQueries({ queryKey: ["allTickets"] });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const handleUpdateTicket = async () => {
    if (!selectedTicket) return;
    const resolveDate = new Date().toISOString();
    const resolveNowAt = new Date();
    const now = new Date();
    resolveNowAt.setHours(
      now.getHours(),
      now.getMinutes(),
      now.getSeconds()
    );
    const closeResponseTime = Math.floor(
      (new Date(selectedTicket.date_appointment).getTime() - resolveNowAt.getTime()) / 1000
    );
    const loadingToast = toast.loading("Marking ticket...");
    try {
      const res = await fetch(`/api/tickets/${selectedTicket.ticket_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolveAt: resolveDate,
          first_response_time: selectedTicket.first_response_time,
          close_response_time: closeResponseTime,
          status: "CLOSED",
        }),
      });
      const data = await res.json();
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      if (!res.ok) {
        toast.error("Failed to mark ticket as resolved");
        console.log("Error:", data);
        return;
      }
      toast.success("Ticket has been marked as resolved");
      setOpenPopup(false);
      setSelectedTicket(null);
      queryClient.invalidateQueries({ queryKey: ["ticket"] });
      queryClient.invalidateQueries({ queryKey: ["allTickets"] });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ["ticket", page, activeTab],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), systemRole: "IT_STAFF", status: activeTab });
      const res = await fetch(`/api/tickets/activetab?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return json;
    },
  });

  const { data: allTicketsData } = useQuery({
    queryKey: ["allTickets"],
    queryFn: async () => {
      const params = new URLSearchParams({ systemRole: "IT_STAFF", page: "1", limit: "10000" });
      const res = await fetch(`/api/tickets/ticket?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return json;
    },
  });

  const { data: limitData } = useQuery({
    queryKey: ["limit"],
    queryFn: async () => {
      const res = await fetch("/api/response/limit");
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return json;
    },
  });

  const { data: messages, isLoading: isLoadingMessages } = useQuery({
    queryKey: ["message", page, selectedTicket?.ticket_id],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), ticket_id: selectedTicket!.ticket_id });
      const res = await fetch(`/api/messages/message?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return json;
    },
    enabled: hasChosenTicket,
  });

  const { data: ticketsWithMessages } = useQuery({
    queryKey: ["ticketsWithMessages"],
    queryFn: async () => {
      const res = await fetch("/api/messages/hasmessage");
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return Object.fromEntries(
        json.tickets.map((t: { ticketId: string; lastMessageAt: string; lastSenderId: string }) => [t.ticketId, t])
      ) as Record<string, { lastMessageAt: string; lastSenderId: string }>;
    },
  });

  const tickets: Ticket[] = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  const allTickets: Ticket[] = allTicketsData?.data ?? [];

  const toNumber = (value?: string) => Number(value || 0);
  const filteredTickets = allTickets.filter((ticket) => {
    const d = new Date(ticket.date_appointment);
    const matchYear = selectedFilter === "all" || d.getFullYear() === Number(selectedFilter);
    const matchMonth = selectedMonth === "all" || d.getMonth() === months.indexOf(months.find(m => m.toLowerCase() === selectedMonth) ?? "");
    return matchYear && matchMonth;
  });

  const totalAssignedTickets = filteredTickets.length;
  const waitingTickets = filteredTickets.filter(t => t.status === "WAITING").length;
  const inProgressTickets = filteredTickets.filter(t => t.status === "ON_PROCESS").length;
  const resolvedTickets = filteredTickets.filter(t => t.status === "CLOSED").length;
  const closedTickets = resolvedTickets;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const overdueTickets = filteredTickets.filter(t => {
    const appointmentDate = new Date(t.date_appointment);
    return t.status !== "CLOSED" && appointmentDate < today;
  }).length;

  const frtRecord = limitData?.data?.[0];
  const frtLimit = toNumber(frtRecord?.FRT_Peak_Allowance);
  const crtLimit = toNumber(frtRecord?.CRT_Peak_Allowance);

  const validFRTTickets = filteredTickets.filter(
    (ticket) => ticket.first_response_time !== null && ticket.first_response_time !== undefined && ticket.first_response_time !== ""
  );
  let frtAchieved = 0;
  let frtFailed = 0;
  validFRTTickets.forEach((ticket) => {
    const responseTime = toNumber(ticket.first_response_time);
    if (responseTime < frtLimit) {
      frtAchieved += 1;
    } else {
      frtFailed += 1;
    }
  });
  const totalValidFRT = frtAchieved + frtFailed;
  const frtSLA = totalValidFRT > 0 ? Math.round((frtAchieved / totalValidFRT) * 100) : 0;

  const validCRTTickets = filteredTickets.filter(
    (ticket) => ticket.close_response_time !== null && ticket.close_response_time !== undefined && ticket.close_response_time !== ""
  );
  let crtAchieved = 0;
  let crtFailed = 0;
  validCRTTickets.forEach((ticket) => {
    const closeTime = toNumber(ticket.close_response_time);
    if (closeTime < crtLimit) {
      crtAchieved += 1;
    } else {
      crtFailed += 1;
    }
  });
  const totalValidCRT = crtAchieved + crtFailed;
  const crtSLA = totalValidCRT > 0 ? Math.round((crtAchieved / totalValidCRT) * 100) : 0;

  const resolvedPercentage = totalAssignedTickets > 0 ? Math.round((resolvedTickets / totalAssignedTickets) * 100) : 0;

  const filteredDisplayTickets = tickets;
  const availableYears = [...new Set(allTickets.map((t) => new Date(t.date_appointment).getFullYear()))].sort((a, b) => b - a);

  const handleSendMessage = async () => {
    if (!selectedTicket?.ticket_id.trim()) {
      toast.error("No ticket found");
      return;
    }
    if (!message.message.trim()) {
      toast.error("Please enter a message");
      return;
    }
    try {
      const res = await fetch("/api/messages/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...message, ticket_id: selectedTicket.ticket_id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Failed to create message");
        console.log("Error: ", data?.error);
        return;
      }
      toast.success(`New message has been created`);
      setOpenMessageForm(false);
      setMessage({ message: "" });
      queryClient.invalidateQueries({ queryKey: ["message"], exact: false });
    } catch (err) {
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 p-5 space-y-4">
      {/* Hero Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 shadow-xl">
        <div className="absolute inset-0 opacity-[0.03]" style={{backgroundImage: "repeating-linear-gradient(0deg,#fff,#fff 1px,transparent 1px,transparent 40px),repeating-linear-gradient(90deg,#fff,#fff 1px,transparent 1px,transparent 40px)"}} />
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-red-600 opacity-10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row items-start justify-between gap-6">
          <div className="flex gap-8">
            <div>
              <p className="text-xs font-medium text-slate-400 mb-1 tracking-wide uppercase">Total Tickets</p>
              <p className="text-5xl font-bold text-white leading-none tabular-nums">{totalAssignedTickets}</p>
              <p className="text-xs text-slate-500 mt-2">
                {selectedFilter === "all" ? "All time" : selectedFilter}
                {selectedMonth !== "all" && ` · ${months.find(m => m.toLowerCase() === selectedMonth)}`}
              </p>
            </div>
            <div className="w-px bg-slate-700" />
            <div>
              <p className="text-xs font-medium text-slate-400 mb-1 tracking-wide uppercase">Resolution Rate</p>
              <p className="text-5xl font-bold text-white leading-none tabular-nums">
                {resolvedPercentage}<span className="text-2xl text-slate-400 font-medium">%</span>
              </p>
              <p className="text-xs text-slate-500 mt-2">{resolvedTickets} of {totalAssignedTickets} resolved</p>
            </div>
          </div>

          <div className="w-full flex flex-col lg:items-end gap-3">
            <div className="flex flex-col lg:flex-row gap-2">
              <Select value={String(selectedFilter)} onValueChange={(value) => setSelectedFilter(value as any)}>
                <SelectTrigger className="h-8 w-full lg:w-28 rounded-lg bg-slate-700/60 border-slate-600 text-slate-200 text-xs focus:ring-0 focus:ring-offset-0 hover:bg-slate-700">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Years</SelectLabel>
                    <SelectItem value="all">All years</SelectItem>
                    {availableYears.map((year) => (
                      <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select onValueChange={(value) => setSelectedMonth(value)}>
                <SelectTrigger className="h-8 w-full lg:w-32 rounded-lg bg-slate-700/60 border-slate-600 text-slate-200 text-xs focus:ring-0 focus:ring-offset-0 hover:bg-slate-700">
                  <SelectValue placeholder="All months" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Months</SelectLabel>
                    <SelectItem value="all">All months</SelectItem>
                    {months.map((month) => (
                      <SelectItem key={month} value={month.toLowerCase()}>{month}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Loader2 className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-xs text-slate-500">In Progress</p>
            </div>
            <p className="text-2xl font-bold">{inProgressTickets}</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Clock className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-xs text-slate-500">Waiting</p>
            </div>
            <p className="text-2xl font-bold">{waitingTickets}</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
              </div>
              <p className="text-xs text-slate-500">Resolved</p>
            </div>
            <p className="text-2xl font-bold">{resolvedTickets}</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle className="w-4 h-4 text-red-600" />
              </div>
              <p className="text-xs text-slate-500">Overdue</p>
            </div>
            <p className="text-2xl font-bold">{overdueTickets}</p>
          </CardContent>
        </Card>
      </div>

      {/* SLA Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">First Response SLA</p>
              <p className="text-xs text-slate-500">Percentage of tickets with first response within target</p>
            </div>
            <div className="text-4xl font-bold text-blue-600 mt-3">{frtSLA}%</div>
            <div className="flex gap-4 mt-2 text-xs text-slate-500">
              <span>Achieved: {frtAchieved}</span>
              <span>Failed: {frtFailed}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">Close Resolution SLA</p>
              <p className="text-xs text-slate-500">Percentage of tickets closed within target</p>
            </div>
            <div className="text-4xl font-bold text-green-600 mt-3">{crtSLA}%</div>
            <div className="flex gap-4 mt-2 text-xs text-slate-500">
              <span>Achieved: {crtAchieved}</span>
              <span>Failed: {crtFailed}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-1 flex gap-1 shadow-sm overflow-x-auto">
        {tabs.map((tab) => {
          const cfg = statusConfig[tab];
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => handleTabChange(tab)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-sm font-medium transition-all duration-150",
                active ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              )}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0 transition-colors", active ? "bg-white/50" : cfg.dot)} />
              {cfg.label}
            </button>
          );
        })}
      </div>

      {/* Ticket Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {isLoading ? (
          <div className="col-span-full flex items-center gap-3 py-16 justify-center text-slate-400">
            <Spinner className="w-4 h-4" />
            <span className="text-sm">Loading tickets…</span>
          </div>
        ) : filteredDisplayTickets.length === 0 ? (
          <div className="col-span-full py-20 text-center">
            <p className="text-sm text-slate-400">No tickets in this category.</p>
          </div>
        ) : (
          filteredDisplayTickets.map((ticket: Ticket) => {
            const cfg = statusConfig[ticket.status as Tab] ?? statusConfig.ON_PROCESS;
            const lastMessage = ticketsWithMessages?.[ticket.ticket_id];
            const lastSeen = seenTickets[ticket.ticket_id];
            const hasUnread = lastMessage && (!lastSeen || new Date(lastMessage.lastMessageAt) > new Date(lastSeen));

            return (
              <div
                key={ticket.ticket_id}
                className="group relative bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200 overflow-hidden"
              >
                {hasUnread && (
                  <span className="absolute top-3.5 right-11 w-2 h-2 bg-red-600 rounded-full ring-2 ring-white z-10" />
                )}

                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full", cfg.badge)}>
                          {cfg.icon}
                          {ticket.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800 truncate">{ticket.ticket_type}</p>
                    </div>

                    <button
                      className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                      onClick={() => { setSelectedTicket(ticket); setOpenDialog(true); }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p
                    className="text-sm text-slate-500 line-clamp-2 leading-relaxed cursor-pointer hover:text-slate-700 transition-colors"
                    onClick={() => { setSelectedTicket(ticket); setOpenPopup(true); }}
                  >
                    {ticket.content}
                  </p>

                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <CalendarIcon className="w-3 h-3 flex-shrink-0" />
                      <span>Appt: {format(new Date(ticket.date_appointment), "MMM d, yyyy · h:mm a")}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <CheckCircle2 className="w-3 h-3 flex-shrink-0" />
                      <span>                         
                        {ticket.status === "ON_PROCESS" || ticket.status === "WAITING" || ticket.status === "OPEN"
                          ? <span className="font-medium">Not yet resolved</span>
                          : ticket.status === "CLOSED"
                          ? <span className="font-medium">{format(new Date(ticket.resolveAt!), "MMM d, yyyy · h:mm a")}</span>
                          : <span className="text-red-500 font-medium">Unresolved</span>}
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-300 font-mono tracking-wide">{ticket.ticket_id}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Pagination className="mt-4 justify-center lg:justify-end">
        <PaginationContent className="gap-1">
          <PaginationItem>
            <PaginationPrevious
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className={cn("rounded-lg border-slate-200 h-8 text-sm", page === 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-50")}
            />
          </PaginationItem>
          {Array.from({ length: totalPages }).map((_, i) => (
            <PaginationItem key={i}>
              <PaginationLink
                isActive={page === i + 1}
                onClick={() => setPage(i + 1)}
                className={cn("rounded-lg h-8 w-8 text-sm", page === i + 1 ? "bg-slate-900 text-white border-slate-900" : "border-slate-200 hover:bg-slate-50")}
              >
                {i + 1}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              className={cn("rounded-lg border-slate-200 h-8 text-sm", page === totalPages ? "pointer-events-none opacity-40" : "hover:bg-slate-50")}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>

      {/* Ticket Detail Dialog */}
      <AlertDialog open={openPopup} onOpenChange={setOpenPopup}>
        <AlertDialogContent className="max-w-lg rounded-2xl border border-slate-200 shadow-xl p-0 overflow-hidden gap-0">
          <AlertDialogHeader className="px-6 py-5 border-b border-slate-100">
            <div className="w-full flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-mono text-slate-400 mb-1 tracking-wide">{selectedTicket?.ticket_id}</p>
                <AlertDialogTitle className="text-base font-semibold text-slate-900 leading-snug">
                  {selectedTicket?.ticket_type}
                </AlertDialogTitle>
              </div>
              <button
                onClick={() => setOpenPopup(false)}
                className="mt-0.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors flex-shrink-0"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>
            {selectedTicket?.status && (
              <div className="mt-2">
                <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full", statusConfig[selectedTicket.status as Tab]?.badge)}>
                  {statusConfig[selectedTicket.status as Tab]?.icon}
                  {selectedTicket.status.replace("_", " ")}
                </span>
              </div>
            )}
          </AlertDialogHeader>

          <div className="px-6 py-4 max-h-56 overflow-y-auto bg-slate-50/50">
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{selectedTicket?.content}</p>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 flex items-center gap-2">
            <Button
              className="flex-1 h-9 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg"
              onClick={handleUpdateTicket}
              disabled={selectedTicket?.status?.toLowerCase() === "closed" || selectedTicket?.status?.toLowerCase() === "unresolve"}
            >
              Mark Resolved
            </Button>
            <Button
              className="h-9 px-3 bg-red-600 hover:bg-red-700 text-white rounded-lg"
              onClick={() => { setHasChosenTicket(true); setOpenMessageForm(true); }}
            >
              <MessageCircleMore className="w-4 h-4" />
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={openDialog} onOpenChange={setOpenDialog}>
        <AlertDialogContent className="rounded-2xl border border-slate-200 shadow-xl max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold text-slate-900">
              Delete this ticket?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-slate-500 leading-relaxed">
              This action cannot be undone. The ticket and all associated data will be permanently removed from the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="h-9 rounded-lg border-slate-200 text-sm font-medium">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTicket}
              disabled={deleting}
              className="h-9 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg shadow-sm"
            >
              {deleting ? "Deleting…" : "Delete Ticket"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Message Sheet */}
      <Sheet open={openMessageForm} onOpenChange={(open) => {
        setOpenMessageForm(open);
        if (!open && selectedTicket) {
          const updated = { ...seenTickets, [selectedTicket.ticket_id]: new Date().toISOString() };
          setSeenTickets(updated);
          localStorage.setItem("seenTickets", JSON.stringify(updated));
        }
      }}>
        <SheetContent side="bottom" className="flex flex-col overflow-y-scroll h-[80vh]">
          <div className="flex flex-col h-[80vh] gap-4">
            <SheetHeader className="bg-red-600">
              <SheetTitle className="text-white font-bold">Ticket Detail</SheetTitle>
              <SheetDescription className="text-white">Manage ticket details below.</SheetDescription>
            </SheetHeader>

            <div className="flex flex-col lg:flex-row gap-4 lg:px-4 flex-1 overflow-x-auto">
              <div className="flex flex-col px-4 lg:px-0 flex-1">
                <div className="flex flex-col h-full gap-2">
                  <label className="h-10 bg-red-600 text-white flex items-center text-lg font-bold px-4">Content</label>
                  <div className="flex-1 min-h-0 bg-slate-50 overflow-y-auto p-4">
                    {isLoadingMessages ? (
                      <div className="flex items-center justify-center gap-3 py-10 text-slate-400">
                        <Spinner className="w-4 h-4" />
                        <span>Loading messages</span>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-2 bg-white rounded-lg p-3 shadow-sm">
                          <div className="flex flex-row items-center gap-2">
                            <Avatar
                              name={selectedTicket?.user?.name?.charAt(0).toUpperCase()}
                              round
                              size="28"
                            />
                            <div className="flex flex-col gap-0">
                              <p className="text-sm font-bold">{selectedTicket?.user?.name}</p>
                              <p className="text-xs font-medium text-slate-500">{selectedTicket?.user?.email}</p>
                            </div>
                            <span className="ml-auto text-xs text-slate-400">
                              {new Date(selectedTicket?.createdAt ?? "").toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 px-9 leading-relaxed whitespace-pre-wrap">
                            {selectedTicket?.content ?? ""}
                          </p>
                        </div>

                        {messages?.data?.length === 0 || !messages?.data ? (
                          <p className="text-center text-sm text-slate-400 py-4">No messages yet</p>
                        ) : (
                          messages.data.map((msg: Messages, index: number) => (
                            <div key={msg.id}>
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-px bg-slate-200" />
                                <span className="text-xs text-slate-400">Reply</span>
                                <div className="flex-1 h-px bg-slate-200" />
                              </div>
                              <div className="flex flex-col gap-2 bg-white rounded-lg p-3 shadow-sm mt-2">
                                <div className="flex flex-row items-center gap-2">
                                  <Avatar
                                    name={msg.user?.name?.charAt(0).toUpperCase()}
                                    round
                                    size="28"
                                  />
                                  <div className="flex flex-col">
                                    <p className="text-sm font-bold">{msg.user?.name ?? "Unknown"}</p>
                                    <p className="text-xs text-slate-500">{msg.user?.email}</p>
                                  </div>
                                  <span className="ml-auto text-xs text-slate-400">
                                    {new Date(msg.createdAt).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm text-slate-700 px-9 leading-relaxed whitespace-pre-wrap">
                                  {msg.message}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <Textarea
                      placeholder="Type your message..."
                      value={message.message}
                      onChange={(e) => setMessage({ message: e.target.value })}
                      className="rounded-lg border-slate-200 text-sm resize-none min-h-[100px] focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-0"
                    />
                    <div className="flex justify-end mt-2">
                      <Button
                        className="h-9 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg"
                        onClick={handleSendMessage}
                        disabled={selectedTicket?.status === "CLOSED" || selectedTicket?.status === "UNRESOLVE"}
                      >
                        Send <Send className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
