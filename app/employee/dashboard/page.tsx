"use client";

import { useState, useEffect } from "react";
import Avatar from "react-avatar";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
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
  SheetTrigger,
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { MoreHorizontal, Plus, ChevronDown, MessageCircleMore, XIcon, Send, Trash2, CircleDot, Clock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type Ticket = {
  id: number;
  ticket_id: string;
  userId: string;
  status: "OPEN" | "ON_PROCESS" | "WAITING" | "CLOSED" | "UNRESOLVE";
  ticket_type: string;
  content: string;
  date_appointment: string;
  createdAt: string;
  resolveAt: string;
  first_responseTime: string;
  close_responseTime: string;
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
}

const tabs = ["OPEN", "ON_PROCESS", "WAITING", "CLOSED", "UNRESOLVE"] as const;
type Tab = (typeof tabs)[number];

const statusConfig: Record<Tab, {
  label: string;
  icon: React.ReactNode;
  badge: string;
  dot: string;
}> = {
  OPEN:       { label: "Open",       icon: <CircleDot className="w-3 h-3" />,    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",  dot: "bg-emerald-500" },
  ON_PROCESS: { label: "Ongoing",    icon: <Loader2 className="w-3 h-3" />,      badge: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",           dot: "bg-blue-500"    },
  WAITING:    { label: "Waiting",    icon: <Clock className="w-3 h-3" />,        badge: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",        dot: "bg-amber-500"   },
  CLOSED:     { label: "Closed",     icon: <CheckCircle2 className="w-3 h-3" />, badge: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",       dot: "bg-slate-400"   },
  UNRESOLVE:  { label: "Unresolved", icon: <AlertCircle className="w-3 h-3" />,  badge: "bg-red-50 text-red-700 ring-1 ring-red-200",              dot: "bg-red-500"     },
};

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("OPEN");
  const tabLabels: Record<Tab, string> = {
    OPEN: "Open",
    ON_PROCESS: "Ongoing",
    WAITING: "Waiting",
    CLOSED: "Closed",
    UNRESOLVE: "Unresolved",
  }
  const [openForm, setOpenForm] = useState(false);
  const [openEditForm, setOpenEditForm] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [date, setDate] = React.useState<Date>()
  const [editDate, setEditDate] = React.useState<Date>();
  const [selectedFilter, setSelectedFilter] = useState<string>(String(new Date().getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [page, setPage] = useState(1);
  const limit = 10;
  const queryClient = useQueryClient();
  const [hasChosenTicket, setHasChosenTicket] = useState(false);
  const [openMessageForm, setOpenMessageForm] = useState(false);
  const [openPopup, setOpenPopup] = useState(false);
  const [message, setMessage] = useState({message: "",});
  const [seenTickets, setSeenTickets] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    return JSON.parse(localStorage.getItem("seenTickets") || "{}");
  });

  const months = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  const [form, setForm] = useState({
    status: "", ticket_type: "", content: "", date_appointment: "",
  });
  const [editForm, setEditForm] = useState({
    status: "", ticket_type: "", content: "", date_appointment: "",
  });

  const handleCreateTicket = async () => {
    if (!form.date_appointment.trim()) { toast.error("Please select date of appointment"); return; }
    const currentDate = format(new Date(), "yyyy-MM-dd");
    const date = new Date(form.date_appointment);
    const now = new Date();
    date.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
    const date_appointment = date.toISOString();
    const status = form.date_appointment === currentDate ? "OPEN" : "WAITING";
    setForm({ ...form, status });
    if (!form.ticket_type.trim()) { toast.error("Please select ticket type"); return; }
    if (!form.content.trim()) { toast.error("Please enter a content"); return; }
    const loadingToast = toast.loading("Creating ticket ...");
    try {
      const res = await fetch("/api/tickets/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_type: form.ticket_type, content: form.content, date_appointment, status }),
      });
      const data = await res.json();
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      if (!res.ok) { toast.error("Failed to create ticket"); console.log("Error: ", data?.error); return; }
      toast.success(`New ticket has been created`);
      setOpenForm(false);
      setForm({ status: "", ticket_type: "", content: "", date_appointment: "" });
      setDate(undefined);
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
      const params = new URLSearchParams({ page: String(page), limit: String(limit), systemRole: "USER", status: activeTab });
      const res = await fetch(`/api/tickets/activetab?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return json;
    },
  });

  const { data: allTicketsData } = useQuery({
    queryKey: ["allTickets"],
    queryFn: async () => {
      const params = new URLSearchParams({ systemRole: "USER", page: "1", limit: "10000" });
      const res = await fetch(`/api/tickets/ticket?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return json;
    },
  });

  const handleTabChange = (tab: Tab) => { setActiveTab(tab); setPage(1); };

  const handleDeleteTicket = async () => {
    if (!selectedTicket) return;
    const loadingToast = toast.loading("Deleting ticket...");
    setDeleting(true);
    try {
      const res = await fetch(`/api/tickets/${selectedTicket.ticket_id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemRole: "USER" }),
      });
      const data = await res.json();
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      if (!res.ok) { toast.error("Failed to delete ticket"); console.log("Error:", data); return; }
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
    if (!editForm.ticket_type.trim()) { toast.error("Please select ticket type"); return; }
    if (!editForm.content.trim()) { toast.error("Please enter a description"); return; }
    if (!editForm.date_appointment.trim()) { toast.error("Please select date of appointment"); return; }
    const currentDate = format(new Date(), "yyyy-MM-dd");
    const date_appointment = new Date(editForm.date_appointment).toISOString();
    const status = editForm.date_appointment === currentDate ? "OPEN" : "WAITING";
    const loadingToast = toast.loading("Updating ticket...");
    try {
      const res = await fetch(`/api/tickets/${selectedTicket.ticket_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_type: editForm.ticket_type, content: editForm.content, date_appointment, status }),
      });
      const data = await res.json();
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      if (!res.ok) { toast.error("Failed to update ticket"); console.log("Error:", data); return; }
      toast.success("Ticket has been updated");
      setOpenEditForm(false);
      setSelectedTicket(null);
      setEditForm({ status: "", ticket_type: "", content: "", date_appointment: "" });
      queryClient.invalidateQueries({ queryKey: ["ticket"] });
      queryClient.invalidateQueries({ queryKey: ["allTickets"] });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const tickets: Ticket[] = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;
  const allTickets: Ticket[] = allTicketsData?.data ?? [];

  const isDateInPeriod = (ticketDate: string, period: "day" | "week" | "month" | "year") => {
    const ticketCreatedAt = new Date(ticketDate);
    const now = new Date();
    const normalizeDate = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const today = normalizeDate(now);
    const ticketDay = normalizeDate(ticketCreatedAt);
    if (period === "day") return ticketDay.getTime() === today.getTime();
    if (period === "week") {
      const dayOfWeek = today.getDay();
      const todayDate = today.getDate() as number;
      const dowNum = dayOfWeek as number;
      const adjustment = dayOfWeek === 0 ? -6 : 1;
      const diff = todayDate - dowNum + adjustment;
      const startOfWeek = new Date(today.setDate(diff));
      startOfWeek.setHours(0, 0, 0, 0);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);
      return ticketCreatedAt >= startOfWeek && ticketCreatedAt <= endOfWeek;
    }
    if (period === "month") return ticketCreatedAt.getMonth() === now.getMonth() && ticketCreatedAt.getFullYear() === now.getFullYear();
    if (period === "year") return ticketCreatedAt.getFullYear() === now.getFullYear();
    return false;
  };

  const filteredTickets = allTickets.filter((ticket) => {
    const d = new Date(ticket.date_appointment);
    const matchYear = selectedFilter === "all" || d.getFullYear() === Number(selectedFilter);
    const matchMonth = selectedMonth === "all" || d.getMonth() === months.indexOf(months.find(m => m.toLowerCase() === selectedMonth) ?? "");
    return matchYear && matchMonth;
  });

  const totalTickets = filteredTickets.length;
  const resolvedTickets = filteredTickets.filter((ticket) => ticket.status === "CLOSED").length;
  const resolvedPercentage = totalTickets > 0 ? Math.round((resolvedTickets / totalTickets) * 100) : 0;
  const filteredDisplayTickets = tickets;
  const availableYears = [...new Set(allTickets.map((t) => new Date(t.date_appointment).getFullYear()))].sort((a, b) => b - a);

  const handleSendMessage = async () => {
    if (!selectedTicket?.ticket_id.trim()) { toast.error("No ticket found"); return; }
    if (!message.message.trim()) { toast.error("Please enter a message"); return; }
    try {
      const res = await fetch("/api/messages/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...message, ticket_id: selectedTicket.ticket_id }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error("Failed to create message"); console.log("Error: ", data?.error); return; }
      toast.success(`New message has been created`);
      setOpenForm(false);
      setMessage({ message: "" });
      queryClient.invalidateQueries({ queryKey: ["message"], exact: false });
    } catch (err) {
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const { data: messages, isLoading: isLoadingMessages } = useQuery({
    queryKey: ["message", page, selectedTicket?.ticket_id],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), ticket_id: selectedTicket!.ticket_id });
      const res = await fetch(`/api/messages/message?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error);
      return json;
    },
    enabled: hasChosenTicket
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

  // Shared form label style
  const fieldLabel = "block text-xs font-medium text-slate-500 mb-1.5";

  return (
    <div className="w-full min-h-screen bg-slate-50 p-5 space-y-4">

      {/* ── Hero Analytics Card ──────────────────────────────────────────────────── */}
      <div className="w-full relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 shadow-xl">
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{backgroundImage: "repeating-linear-gradient(0deg,#fff,#fff 1px,transparent 1px,transparent 40px),repeating-linear-gradient(90deg,#fff,#fff 1px,transparent 1px,transparent 40px)"}} />
        {/* Red glow accent */}
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-red-600 opacity-10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row items-start justify-between gap-6">
          {/* Left — KPIs */}
          <div className="flex gap-8">
            <div>
              <p className="text-xs font-medium text-slate-400 mb-1 tracking-wide uppercase">Total Tickets</p>
              <p className="text-2xl lg:text-5xl font-bold text-white leading-none tabular-nums">{totalTickets}</p>
              <p className="text-xs text-slate-500 mt-2">
                {selectedFilter === "all" ? "All time" : selectedFilter}
                {selectedMonth !== "all" && ` · ${months.find(m => m.toLowerCase() === selectedMonth)}`}
              </p>
            </div>
            <div className="w-px bg-slate-700" />
            <div>
              <p className="text-xs font-medium text-slate-400 mb-1 tracking-wide uppercase">Resolution Rate</p>
              <p className="text-2xl lg:text-5xl font-bold text-white leading-none tabular-nums">
                {resolvedPercentage}<span className="text-2xl text-slate-400 font-medium">%</span>
              </p>
              <p className="text-xs text-slate-500 mt-2">{resolvedTickets} of {totalTickets} resolved</p>
            </div>
          </div>

          {/* Right — filters + CTA */}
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

            <Button
              size="sm"
              onClick={() => setOpenForm(true)}
              className="h-9 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg shadow-sm transition-all hover:shadow-md"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              New Ticket
            </Button>
          </div>
        </div>
      </div>

      {/* ── Segmented Tabs ───────────────────────────────────────────────────────── */}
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
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              )}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0 transition-colors", active ? "bg-white/50" : cfg.dot)} />
              {cfg.label}
            </button>
          );
        })}
      </div>

      {/* ── Ticket Grid ──────────────────────────────────────────────────────────── */}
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
            const cfg = statusConfig[ticket.status as Tab] ?? statusConfig.OPEN;
            const lastMessage = ticketsWithMessages?.[ticket.ticket_id];
            const lastSeen = seenTickets[ticket.ticket_id];
            const hasUnread = lastMessage && (!lastSeen || new Date(lastMessage.lastMessageAt) > new Date(lastSeen));

            return (
              <div
                key={ticket.ticket_id}
                className="group relative bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200 overflow-hidden"
              >
                {/* Unread indicator */}
                {hasUnread && (
                  <span className="absolute top-3.5 right-11 w-2 h-2 bg-red-600 rounded-full ring-2 ring-white z-10" />
                )}

                <div className="p-4 space-y-3">
                  {/* Top row */}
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

                    {ticket.status === "OPEN" || ticket.status === "WAITING" ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            className="h-7 w-7 p-0 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36 rounded-xl shadow-lg border-slate-200">
                          <DropdownMenuGroup>
                            <DropdownMenuItem
                              className="text-sm rounded-lg"
                              onClick={() => {
                                setSelectedTicket(ticket);
                                setEditForm({ status: ticket.status, ticket_type: ticket.ticket_type, content: ticket.content, date_appointment: ticket.date_appointment });
                                setEditDate(new Date(ticket.date_appointment));
                                setOpenEditForm(true);
                              }}
                            >
                              Edit ticket
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-sm text-red-600 rounded-lg focus:text-red-600 focus:bg-red-50"
                              onClick={() => { setSelectedTicket(ticket); setOpenDialog(true); }}
                            >
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <button
                        className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                        onClick={() => { setSelectedTicket(ticket); setOpenDialog(true); }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Description */}
                  <p
                    className="text-sm text-slate-500 line-clamp-2 leading-relaxed cursor-pointer hover:text-slate-700 transition-colors"
                    onClick={() => { setSelectedTicket(ticket); setOpenPopup(true); }}
                  >
                    {ticket.content}
                  </p>

                  {/* Metadata */}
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

                  {/* Ticket ID */}
                  <p className="text-[10px] text-slate-300 font-mono tracking-wide">{ticket.ticket_id}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── Pagination ───────────────────────────────────────────────────────────── */}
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

      {/* ── Create Ticket Sheet ──────────────────────────────────────────────────── */}
      <Sheet open={openForm} onOpenChange={setOpenForm}>
        <SheetContent side="right" className="overflow-y-scroll bg-white border-l border-slate-200 p-0 w-full sm:max-w-md">
          <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-100">
            <SheetTitle className="text-base font-semibold text-slate-900">Create Ticket</SheetTitle>
            <SheetDescription className="text-sm text-slate-500">
              Fill in the details to submit a new support ticket.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-5 p-6">
            <div>
              <label className={fieldLabel}>Date of Appointment</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    data-empty={!date}
                    className="w-full h-9 justify-start text-left font-normal rounded-lg border-slate-200 text-sm text-slate-700 data-[empty=true]:text-slate-400 hover:bg-slate-50 focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                  >
                    <CalendarIcon className="w-4 h-4 mr-2 text-slate-400" />
                    {date ? format(date, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 rounded-xl shadow-lg border-slate-200">
                  <Calendar mode="single" selected={date} onSelect={(selected) => {
                    setDate(selected);
                    setForm({ ...form, date_appointment: selected ? format(selected, "yyyy-MM-dd") : "" });
                  }} />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className={fieldLabel}>Ticket Type</label>
              <Select value={form.ticket_type} onValueChange={(value) => setForm({ ...form, ticket_type: value })}>
                <SelectTrigger className="w-full h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0">
                  <SelectValue placeholder="Select a type" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200 shadow-lg">
                  <SelectItem value="Software Issue">Software Issue</SelectItem>
                  <SelectItem value="Hardware Issue">Hardware Issue</SelectItem>
                  <SelectItem value="General Concern">General Concerns</SelectItem>
                  <SelectItem value="Request Item">Request Item</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Field>
                <FieldLabel htmlFor="textarea-message" className={fieldLabel}>Description</FieldLabel>
                <Textarea
                  id="textarea-message"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Describe your concern in detail…"
                  className="rounded-lg border-slate-200 text-sm resize-none min-h-[120px] focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-0"
                />
              </Field>
            </div>
          </div>

          <SheetFooter className="px-6 pb-6 gap-2 flex-col sm:flex-col">
            <Button
              onClick={handleCreateTicket}
              className="w-full h-10 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg"
            >
              Create Ticket
            </Button>
            <SheetClose asChild>
              <Button variant="outline" className="w-full h-10 rounded-lg border-slate-200 text-sm font-medium text-slate-600">
                Cancel
              </Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ── Edit Ticket Sheet ─────────────────────────────────────────────────────── */}
      <Sheet open={openEditForm} onOpenChange={setOpenEditForm}>
        <SheetContent side="right" className="overflow-y-scroll bg-white border-l border-slate-200 p-0 w-full sm:max-w-md">
          <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-100">
            <SheetTitle className="text-base font-semibold text-slate-900">Edit Ticket</SheetTitle>
            <SheetDescription className="text-xs font-mono text-slate-400">
              {selectedTicket?.ticket_id}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-5 p-6">
            <div>
              <label className={fieldLabel}>Date of Appointment</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    data-empty={!editDate}
                    className="w-full h-9 justify-start text-left font-normal rounded-lg border-slate-200 text-sm text-slate-700 data-[empty=true]:text-slate-400 hover:bg-slate-50"
                  >
                    <CalendarIcon className="w-4 h-4 mr-2 text-slate-400" />
                    {editDate ? format(editDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 rounded-xl shadow-lg border-slate-200">
                  <Calendar mode="single" selected={editDate} onSelect={(selected) => {
                    setEditDate(selected);
                    setEditForm({ ...editForm, date_appointment: selected ? format(selected, "yyyy-MM-dd") : "" });
                  }} />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className={fieldLabel}>Ticket Type</label>
              <Select value={editForm.ticket_type} onValueChange={(value) => setEditForm({ ...editForm, ticket_type: value })}>
                <SelectTrigger className="w-full h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0">
                  <SelectValue placeholder="Select a type" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200 shadow-lg">
                  <SelectItem value="Software Issue">Software Issue</SelectItem>
                  <SelectItem value="Hardware Issue">Hardware Issue</SelectItem>
                  <SelectItem value="General Concern">General Concerns</SelectItem>
                  <SelectItem value="Request Item">Request Item</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Field>
                <FieldLabel htmlFor="edit-textarea-message" className={fieldLabel}>Description</FieldLabel>
                <Textarea
                  id="edit-textarea-message"
                  value={editForm.content}
                  onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                  placeholder="Describe your concern in detail…"
                  className="rounded-lg border-slate-200 text-sm resize-none min-h-[120px] focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-0"
                />
              </Field>
            </div>
          </div>

          <SheetFooter className="px-6 pb-6 gap-2 flex-col sm:flex-col">
            <Button
              onClick={handleUpdateTicket}
              className="w-full h-10 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg"
            >
              Save Changes
            </Button>
            <SheetClose asChild>
              <Button variant="outline" className="w-full h-10 rounded-lg border-slate-200 text-sm font-medium text-slate-600">
                Cancel
              </Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ── Ticket Detail Dialog ─────────────────────────────────────────────────── */}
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
            {/* <Button
              className="flex-1 h-9 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg"
              onClick={handleUpdateTicket}
              disabled={selectedTicket?.status?.toLowerCase() === "closed" || selectedTicket?.status?.toLowerCase() === "unresolve"}
            >
              Mark Resolved
            </Button> */}
            <Button
              className="h-9 w-full px-3 bg-red-600 hover:bg-red-700 text-white rounded-lg"
              onClick={() => { setHasChosenTicket(true); setOpenMessageForm(true); }}
            >
              Send Message
              <MessageCircleMore className="w-4 h-4" />
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Delete Dialog ────────────────────────────────────────────────────────── */}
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

      {/* ── Message Thread Sheet ──────────────────────────────────────────────────── */}
      <Sheet open={openMessageForm} onOpenChange={(open) => {
        setOpenMessageForm(open);
        if (!open && selectedTicket) {
          const updated = { ...seenTickets, [selectedTicket.ticket_id]: new Date().toISOString() };
          setSeenTickets(updated);
          localStorage.setItem("seenTickets", JSON.stringify(updated));
        }
      }}>
        <SheetContent side="bottom" className="flex flex-col bg-white border-t border-slate-200 p-0 h-[80vh] rounded-t-2xl overflow-x-auto">
          {/* Header */}
          <SheetHeader className="px-6 py-4 border-b border-slate-100 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <SheetTitle className="text-sm font-semibold text-slate-900">Ticket Thread</SheetTitle>
                <SheetDescription className="text-xs font-mono text-slate-400">{selectedTicket?.ticket_id}</SheetDescription>
              </div>
              {selectedTicket?.status && (
                <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full", statusConfig[selectedTicket.status as Tab]?.badge)}>
                  {statusConfig[selectedTicket.status as Tab]?.label}
                </span>
              )}
            </div>
          </SheetHeader>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-slate-50/30">
            {isLoadingMessages ? (
              <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
                <Spinner className="w-4 h-4" />
                <span className="text-sm">Loading messages…</span>
              </div>
            ) : (
              <>
                {/* Original ticket */}
                <div className="flex gap-3">
                  <Avatar name={selectedTicket?.user?.name?.charAt(0).toUpperCase()} round size="32" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-1">
                      <p className="text-xs font-semibold text-slate-800">{selectedTicket?.user?.name}</p>
                      <p className="text-[10px] text-slate-400">{selectedTicket?.user?.email}</p>
                      <span className="ml-auto text-[10px] text-slate-400 flex-shrink-0">
                        {new Date(selectedTicket?.createdAt ?? "").toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div className="bg-white rounded-xl rounded-tl-sm border border-slate-200 px-4 py-3 shadow-sm">
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{selectedTicket?.content ?? ""}</p>
                    </div>
                  </div>
                </div>

                {/* Replies */}
                {(!messages?.data || messages.data.length === 0) ? (
                  <div className="flex items-center gap-3 py-4">
                    <div className="flex-1 h-px bg-slate-200" />
                    <span className="text-xs text-slate-400">No replies yet</span>
                    <div className="flex-1 h-px bg-slate-200" />
                  </div>
                ) : (
                  messages.data.map((msg: Messages, index: number) => (
                    <div key={msg.id} className="flex gap-3">
                      <Avatar name={msg.user?.name?.charAt(0).toUpperCase()} round size="32" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2 mb-1">
                          <p className="text-xs font-semibold text-slate-800">{msg.user?.name ?? "Unknown"}</p>
                          <p className="text-[10px] text-slate-400">{msg.user?.email}</p>
                          <span className="ml-auto text-[10px] text-slate-400 flex-shrink-0">
                            {new Date(msg.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <div className="bg-white rounded-xl rounded-tl-sm border border-slate-200 px-4 py-3 shadow-sm">
                          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </>
            )}
          </div>

          {/* Compose */}
          <div className="px-6 py-4 border-t border-slate-100 flex gap-2 flex-shrink-0 bg-white">
            <Input
              value={message.message}
              onChange={(e) => setMessage({ ...message, message: e.target.value })}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
              className="flex-1 h-9 rounded-lg border-slate-200 text-sm placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-0"
              placeholder="Write a reply…"
            />
            <Button
              onClick={handleSendMessage}
              disabled={selectedTicket?.status === "CLOSED" || selectedTicket?.status === "UNRESOLVE"}
              className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </Button>
          </div>

          <SheetFooter />
        </SheetContent>
      </Sheet>
    </div>
  );
}