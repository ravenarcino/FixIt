"use client";

import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ellipsis, Check, X, Send, SquarePen, Trash, ChevronDownIcon, RefreshCcw } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Checkbox } from "@/components/ui/checkbox";
import Avatar from "react-avatar";
import { Textarea } from "@/components/ui/textarea"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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

type Ticket = {
  id: number;
  ticket_id: string;
  userId: string;
  status: string;
  ticket_type: string;
  date_appointment: string;
  content?: string;
  assignee?: string;
  it_staff?:  {
    name: string;
    email: string;
    department?: string;
    role: string;
  };
  comments?: string;
  createdAt: string;
  resolveAt?: string;
  user: {
    user_id: string;
    name: string;
    email: string;
    department: string;
    role: string;
  };
  first_response_time?: string;
  close_response_time?: string;
};

type Comment = {
  id: number;
  comment_id: string;
  staffId: string;
  title: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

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

type Employee = {
  id: number;
  user_id: string;
  name: string;
  department: string;
  role: string;
  email: string;
  systemRole: string;
  status: string;
};

export default function TicketPage() {
  const [hasChosenTicket, setHasChosenTicket] = useState(false);
  const [open, setOpen] = useState(false);
  const [openForm, setOpenForm] = useState(false);
  const [openEditForm, setOpenEditForm] = useState(false);
  const [openEditCommentForm, setOpenEditCommentForm] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [openCommentDialog, setOpenCommentDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 10;
  const queryClient = useQueryClient();
  // const [date, setDate] = React.useState<Date>()

  // Declare form states FIRST before using in useEffect
  const [form, setForm] = useState({
    title: "",
    comment: "",
  });
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    department: "",
    ticket_type: "",
    date_appointment: "",
    content: "",
    createdAt: "",
    resolveAt: "",
    status: "",
    assignee: "",
    comments: "",
  });
  const [editCommentForm, setEditCommentForm] = useState({
    title: "",
    comment: "",
  });
  const [message, setMessage] = useState({
    message: "",
  });
  const [seenTickets, setSeenTickets] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    return JSON.parse(localStorage.getItem("seenTickets") || "{}");
  });

  // Watch editForm changes
  // useEffect(() => {
  //   console.log("=== editForm changed ===");
  //   console.log(editForm);
  // }, [editForm]);
  
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [selectedComments, setSelectedComments] = useState<Comment | null>(null);
  const [selectedMessages, setSelectedMessages] = useState<Messages | null>(null);
  const [selectedUser, setSelectedUser] = useState<Employee | null>(null);
  
  const dateAppointment = editForm.date_appointment ? new Date(editForm.date_appointment) : undefined;
  const dateResolve = editForm.resolveAt ? new Date(editForm.resolveAt) : undefined;

   // filters
  const [search, setSearch] = useState("");
  // const [role, setRole] = useState("all");
  const [status, setStatus] = useState("OPEN");

  const { data: employeeData, isLoading: isLoadingEmployee } = useQuery({
    queryKey: ["employee", page],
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

  const handleCreateComment = async () => {
    // Validation
    if (!form.title.trim()) {
      toast.error("Please enter a title");
      return;
    }
    if (!form.comment.trim()) {
      toast.error("Please enter a comment");
      return;
    }

    const loadingToast = toast.loading("Creating comment ...");

    try {
      const res = await fetch("/api/comments/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
        }),
      });

      const data = await res.json();

      // delay AFTER response (for UX)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to create comment");
        console.log("Error: ", data?.error);
        return;
      }

      toast.success(`New comment has been created`);

      setOpenForm(false);
      setForm({
        title: "",
        comment: "",
      });

      queryClient.invalidateQueries({
        queryKey: ["comment"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const { data: commentData, isLoading: isLoadingComment } = useQuery({
    queryKey: ["comment"],
    queryFn: async () => {
      const res = await fetch(`/api/comments/comment`);
      const json = await res.json();

      if (!res.ok) throw new Error(json?.error);

      return json;
    },
  });

  const handleUpdateComment = async () => {
    if (!selectedComments) return;

    console.log(selectedComments);

    // Validation
    if (!editCommentForm.title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    if (!editCommentForm.comment.trim()) {
      toast.error("Please enter a comment");
      return;
    }

    const loadingToast = toast.loading("Updating comment...");       

    try {
      const res = await fetch(`/api/comments/${selectedComments.comment_id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...editCommentForm,
        }),
      });

      const data = await res.json();

      // UX delay (same as create/delete)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to update comment");
        console.log("Error:", data);
        return;
      }

      toast.success("Comment has been updated");

      setOpenEditCommentForm(false);
      setSelectedComments(null);

      queryClient.invalidateQueries({
        queryKey: ["comment"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);

      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const handleDeleteComment = async () => {
    if (!selectedComments) return;

    console.log(selectedComments);

    const loadingToast = toast.loading("Deleting comment...");

    setDeleting(true);

    try {
      const res = await fetch(`/api/comments/${selectedComments.comment_id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      // UX delay (same pattern as create)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to delete comment");
        console.log("Error:", data);
        return;
      }

      toast.success(`Comment has been deleted`);

      setOpenDialog(false);
      setSelectedComments(null);
      setDeleting(false);

      queryClient.invalidateQueries({
        queryKey: ["comment"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);

      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ["ticket", page, search, status],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        // systemRole: "USER",
        ...(search && { search }),
        ...(status !== "all" && { status }),
      });

      const res = await fetch(`/api/tickets/ticket?${params}`);
      const json = await res.json();

      if (!res.ok) throw new Error(json?.error);

      return json;
    },
  });

  useEffect(() => { setPage(1); }, [search, status]);

  const handleDeleteTicket = async () => {
    if (!selectedTicket) return;

    const loadingToast = toast.loading("Deleting ticket...");

    setDeleting(true);

    try {
      const res = await fetch(`/api/tickets/${selectedTicket.ticket_id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemRole: "IT_ADMIN",
        }),
      });

      const data = await res.json();

      // UX delay (same pattern as create)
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

      queryClient.invalidateQueries({
        queryKey: ["ticket"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);

      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  const handleUpdateTicket = async () => {
    if (!selectedTicket) return;
    let firstResponseTime;
    let closeResponseTime;
    // const dateNow = new Date();
    const ticketCreated = new Date(selectedTicket.createdAt);

    const appointmentDate = new Date(selectedTicket.date_appointment);
    appointmentDate.setHours(0, 0, 0, 0);

    const dateNow = new Date();
    dateNow.setHours(0, 0, 0, 0);

    if (appointmentDate < dateNow) {
      toast.error("Can't update past date and unresolved tickets.");
      return;
    }
 
    if (!editForm.assignee) {
      toast.error("Assign assignee");
      return;
    }

    if (editForm.assignee && editForm.status == "OPEN") {
      toast.error("Change the status to 'On Process' to process this ticket.");
      return;
    }

    if (editForm.resolveAt && editForm.status != "CLOSED") {
      toast.error("Change the status to close first to resolve the ticket");
      return;
    }

    if(selectedTicket.first_response_time != null && selectedTicket.close_response_time != null){
      console.log("Im inside 1");
      firstResponseTime = selectedTicket.first_response_time;
      closeResponseTime = selectedTicket.close_response_time;
    } else if (selectedTicket.first_response_time == null && selectedTicket.close_response_time == null){
      console.log("Im inside 2");
      firstResponseTime = Math.floor(
        (dateNow.getTime() - ticketCreated.getTime()) / 1000
      );
      closeResponseTime = null;
    } else if (selectedTicket.close_response_time == null){
      console.log("Im inside 3");
      firstResponseTime = selectedTicket.first_response_time;

      const resolveNowAt = new Date(editForm.resolveAt);
      const now = new Date();
      resolveNowAt.setHours(
        now.getHours(),
        now.getMinutes(),
        now.getSeconds(),
        // now.getMilliseconds()
      );

      closeResponseTime = Math.floor(
        (resolveNowAt.getTime() - new Date(selectedTicket.date_appointment).getTime()) / 1000
      );
    }
    

    const loadingToast = toast.loading("Updating ticket...");       

    try {
      const res = await fetch(`/api/tickets/${selectedTicket.ticket_id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...editForm,
          firstResponseTime,
          closeResponseTime,
        }),
      });

      const data = await res.json();

      // UX delay (same as create/delete)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to update ticket");
        console.log("Error:", data);
        return;
      }

      toast.success("Ticket has been updated");

      setOpenEditForm(false);
      setSelectedTicket(null);

      queryClient.invalidateQueries({
        queryKey: ["ticket"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);

      toast.error("Something went wrong");
      console.log("error", err);
    }
  };

  function toLocalISOString(d: Date) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}T00:00:00.000Z`;
  }

  const tickets: Ticket[] = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  // const filteredTickets = tickets.filter((t) => {
  //   const matchSearch =
  //     t.ticket_id.toLowerCase().includes(search.toLowerCase()) 
  //     || t.user.name.toLowerCase().includes(search.toLowerCase())

  //   const matchStatus = status === "all" || t.status.toLowerCase() === status.toLowerCase();

  //   return matchSearch && matchStatus;
  // });

  // const totalPages = Math.ceil(filteredTickets.length / limit) || 1;

  const handleSendMessage = async () => {
    console.log(selectedTicket);
    // Validation
    if (!selectedTicket?.ticket_id.trim()) {
      toast.error("No ticket found");
      return;
    }
    if (!message.message.trim()) {
      toast.error("Please enter a message");
      return;
    }

    // const loadingToast = toast.loading("Creating message ...");

    try {
      const res = await fetch("/api/messages/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...message,
          ticket_id: selectedTicket.ticket_id,
        }),
      });

      const data = await res.json();

      // delay AFTER response (for UX)
      // await new Promise((r) => setTimeout(r, 1000));

      // toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to create message");
        console.log("Error: ", data?.error);
        return;
      }

      toast.success(`New message has been created`);

      setOpenForm(false);
      setMessage({
        message: "",
      });

      queryClient.invalidateQueries({
        queryKey: ["message"],
        exact: false,
      });
    } catch (err) {
      // await new Promise((r) => setTimeout(r, 1500));
      // toast.dismiss(loadingToast);
      toast.error("Something went wrong");
      console.log("error", err);
    }
  };
  
  const { data: messages, isLoading: isLoadingMessages } = useQuery({
    queryKey: ["message", page, selectedTicket?.ticket_id],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        // limit: String(limit),
        ticket_id: selectedTicket!.ticket_id, 
      });
      
      const res = await fetch(`/api/messages/message?${params}`);
      const json = await res.json();


      if (!res.ok) throw new Error(json?.error);

      return json;
    },
    enabled: hasChosenTicket
  });

  const handleRefreshTicketStatus = async () => {
      const loadingToast = toast.loading("Refreshing ticket status...");    
      
      const getDate = new Date();
      const dateToday = getDate.toISOString().split("T")[0];
      
      try {
      const res = await fetch(`/api/tickets/refresh`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          dateToday: dateToday,
        }),
      });

      const data = await res.json();

      // UX delay (same as create/delete)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to refresh tickets");
        console.log("Error:", data);
        return;
      }

      toast.success("Ticket status has been refreshed");

      setOpenDialog(false);
      setSelectedTicket(null);

      queryClient.invalidateQueries({
        queryKey: ["Tickets"],
        exact: false,
      });
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1500));
      toast.dismiss(loadingToast);

      toast.error("Something went wrong");
      console.log("error", err);
    }
  }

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

  return (
    <div className="h-full flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row items-center justify-between">
        <div>
          <p className="text-lg font-semibold">Ticket Management</p>
          <p className="text-sm text-muted-foreground text-wrap">
            Manage employee tickets
          </p>
        </div>
        <div className="flex flex-col lg:flex-row gap-2 w-full lg:w-fit">
          <div className='h-full w-full'>
            <Button
                className="w-full lg:w-fit bg-white text-black border border-stone-800 px-4 py-4 rounded-sm font-medium"
                onClick={handleRefreshTicketStatus}
            >
                <RefreshCcw />
                Refresh
            </Button>
          </div>
          <div className='h-full w-full'>
            <Button
              onClick={() => setOpen(true)}
              className="w-full lg:w-fit bg-green-800 text-white px-4 py-4 rounded-sm font-medium "
            >
              Manage Comment
            </Button>
          </div>
        </div>
      </div>
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative lg:w-full lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            placeholder="Search ticket"
            className="pl-9 focus-visible:ring-0 focus-visible:ring-offset-0"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* <Select value={role} onValueChange={setRole}>
          <SelectTrigger className="w-full lg:max-w-48 focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0">
            <SelectValue placeholder={"Role"} />
          </SelectTrigger>

          <SelectContent
            position="popper"
            sideOffset={4}
            className="w-fit "
          >
          <SelectGroup>
            <SelectLabel>Role</SelectLabel>
            <SelectItem value="all">All</SelectItem>
            {rolesData?.data?.map((r: string) => (
              <SelectItem key={r} value={r}>
                {r.replace(/\b\w/g, c => c.toUpperCase())}
              </SelectItem>
            ))}
          </SelectGroup>
          </SelectContent>
        </Select> */}

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full lg:max-w-48 focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0">
            <SelectValue placeholder={"Status"} />
          </SelectTrigger>

          <SelectContent
            position="popper"
            sideOffset={4}
            className="w-fit "
          >
          <SelectGroup>
            <SelectLabel>Status</SelectLabel>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="OPEN">Open</SelectItem>
            <SelectItem value="ON_PROCESS">Ongoing</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
            <SelectItem value="WAITING">Waiting</SelectItem>
            <SelectItem value="UNRESOLVE">Unresolved</SelectItem>
          </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="flex h-full flex-col">
        <div className="flex-1 overflow-auto rounded-md border lg:w-fit">
          <div className="w-full lg:w-[1030px]">
            <Table className="w-full min-w-[1200px]">
              {isLoading ? (
                <TableBody>
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10">
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                        <Spinner />
                        <span>
                          Loading tickets
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                </TableBody>
              ) : tickets.length === 0 ? (
                <>
                  <TableBody>
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="text-center py-10 text-muted-foreground"
                      >
                        No tickets found
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </>
              ) : (
                <>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No.</TableHead>
                      <TableHead>Ticket ID</TableHead>
                      <TableHead>Employee Name</TableHead>
                      <TableHead>Ticket Type</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assignee</TableHead>
                      <TableHead>Date Appointment</TableHead>
                      <TableHead>Date Created</TableHead>
                      <TableHead>Date Resolve</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {tickets.map((ticket, index) => (
                      <TableRow
                        key={ticket.ticket_id}
                      >
                        <TableCell className="font-medium">
                          {index + 1 + (page - 1) * limit}
                        </TableCell>

                        <TableCell className="font-medium relative">
                          {ticket.ticket_id}
                          {(() => {
                            const lastMessage = ticketsWithMessages?.[ticket.ticket_id];
                            const lastSeen = seenTickets[ticket.ticket_id];
                            if (!lastMessage) return null;
                            if (!lastSeen || new Date(lastMessage.lastMessageAt) > new Date(lastSeen)) {
                              return <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full" />;
                            }
                          })()}
                        </TableCell>

                        <TableCell>{ticket.user.name}</TableCell>

                        <TableCell>{ticket.ticket_type}</TableCell>

                        <TableCell>{ticket.user.department}</TableCell>

                        <TableCell>{ticket.status === "OPEN" ? "Open" : ticket.status === "ON_PROCESS" ? "Ongoing" : ticket.status === "CLOSED" ? "Closed" : ticket.status === "UNRESOLVE" ? "Unresolved" : "Waiting"}</TableCell>

                        <TableCell>{ticket.it_staff?.name || "Not yet assigned"}</TableCell>

                        <TableCell>
                          {new Date(ticket.date_appointment).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </TableCell>

                        <TableCell>{new Date(ticket.createdAt).toLocaleDateString()}</TableCell>

                        <TableCell>{ticket.resolveAt ? new Date(ticket.resolveAt).toLocaleDateString() : "Not yet resolved"}</TableCell>

                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost">
                                <Ellipsis />
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent className="">
                              <DropdownMenuGroup>
                                {/* <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedUser(employee);
                                    setOpen(true);
                                  }}
                                >
                                  View
                                </DropdownMenuItem> */}

                                <DropdownMenuItem
                                  onClick={() => {
                                    setHasChosenTicket(true);
                                    setSelectedTicket(ticket);
                                    // // Parse the ticket's existing date and preserve it without timezone shift
                                    // const dateParts = ticket.date_appointment.split('T')[0].split('-');
                                    // const ticketDate = new Date(
                                    //   parseInt(dateParts[0]),
                                    //   parseInt(dateParts[1]) - 1,
                                    //   parseInt(dateParts[2])
                                    // );
                                    // setDate(ticketDate);
                                    // setDate(ticket.date_appointment ? new Date(ticket.date_appointment) : undefined);
                                    setEditForm({
                                      name: ticket.user.name,
                                      email: ticket.user.email,
                                      department: ticket.user.department,
                                      ticket_type: ticket.ticket_type,
                                      content: ticket.content ?? "",
                                      date_appointment: ticket.date_appointment,
                                      createdAt: ticket.createdAt,
                                      resolveAt: ticket.resolveAt ?? "",
                                      status: ticket.status,
                                      assignee: ticket.assignee || "",
                                      comments: ticket.comments ?? "",
                                    });
                                    setOpenEditForm(true);
                                  }}
                                >
                                  Take Action
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedTicket(ticket);
                                    setOpenDialog(true);
                                  }}
                                >
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </>
              )}
            </Table>
          </div>
        </div>

        <Pagination className="mt-4 justify-center lg:justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className={page === 1 ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>

            {Array.from({ length: totalPages }).map((_, i) => (
              <PaginationItem key={i}>
                <PaginationLink
                  isActive={page === i + 1}
                  onClick={() => setPage(i + 1)}
                >
                  {i + 1}
                </PaginationLink>
              </PaginationItem>
            ))}

            <PaginationItem>
              <PaginationNext
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                className={
                  page === totalPages ? "pointer-events-none opacity-50" : ""
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>

      <Sheet open={openEditForm} onOpenChange={(open) => {
          setOpenEditForm(open);
          if (!open && selectedTicket) {
            const updated = { ...seenTickets, [selectedTicket.ticket_id]: new Date().toISOString() };
            setSeenTickets(updated);
            localStorage.setItem("seenTickets", JSON.stringify(updated));
          }
        }}>
        <SheetContent side="bottom" className="flex flex-col">
          {/* <div className="overflow-y-scroll"> */}
            <div className="flex flex-col">
              <SheetHeader className="bg-green-800">
                <SheetTitle className="text-white font-bold">
                  Ticket Detail
                </SheetTitle>
                <SheetDescription className="text-white">
                  Manage ticket details below.
                </SheetDescription>
              </SheetHeader>
            </div>
            <div className="flex flex-col lg:flex-row gap-4 lg:px-4 overflow-y-auto lg:overflow-y-hidden h-80">
              <div className="flex flex-col px-4 lg:px-0 flex-1">
                <div className="flex flex-col h-full gap-2">
                  <label className="h-10 bg-green-800 text-white flex items-center text-lg font-bold px-4">Content</label>
                  <div className="h-80 min-h-0 bg-stone-200 overflow-y-scroll p-4">
                    {isLoadingMessages ? (
                      <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                        <Spinner />
                        <span>Loading messages</span>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {/* Original ticket content */}
                        <div className="flex flex-col gap-2 bg-white rounded-lg p-3 shadow-sm">
                          <div className="flex flex-row items-center gap-2">
                            <Avatar
                              name={editForm.name.charAt(0).toUpperCase()}
                              round
                              size="28"
                            />
                            <div className="flex flex-col gap-0">
                              <p className="text-sm font-bold">{editForm.name}</p>
                              <p className="text-xs font-medium text-gray-500">{editForm.email}</p>
                            </div>
                            <span className="ml-auto text-xs text-gray-400">
                              {new Date(editForm.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 px-9 leading-relaxed whitespace-pre-wrap">
                            {editForm.content}
                          </p>
                        </div>

                        {/* Divider */}
                        {/* <div className="flex items-center gap-2">
                          <div className="flex-1 h-px bg-stone-300" />
                          <span className="text-xs text-stone-400">Replies</span>
                          <div className="flex-1 h-px bg-stone-300" />
                        </div> */}

                        {/* Messages */}
                        {messages?.data?.length === 0 || !messages?.data ? (
                          <p className="text-center text-sm text-muted-foreground py-4">No messages yet</p>
                        ) : (
                          messages.data.map((msg: Messages, index: number) => (
                            <div key={msg.id}>
                              {/* Reply divider before each message */}
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-px bg-stone-300" />
                                <span className="text-xs text-stone-400">Reply</span>
                                <div className="flex-1 h-px bg-stone-300" />
                              </div>

                              {/* Message bubble */}
                              <div className="flex flex-col gap-2 bg-white rounded-lg p-3 shadow-sm">
                                <div className="flex flex-row items-center gap-2">
                                  <Avatar
                                    name={msg.user?.name?.charAt(0).toUpperCase()}
                                    round
                                    size="28"
                                  />
                                  <div className="flex flex-col">
                                    <p className="text-sm font-bold">{msg.user?.name ?? "Unknown"}</p>
                                    <p className="text-xs text-gray-500">{msg.user?.email}</p>
                                  </div>
                                  <span className="ml-auto text-xs text-gray-400">
                                    {new Date(msg.createdAt).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-700 px-9 leading-relaxed whitespace-pre-wrap">
                                  {msg.message}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <div className="h-10 flex flex-row gap-1">
                    <Input
                      value={message.message}
                      onChange={(e) => setMessage({ ...message, message: e.target.value })}
                      className="rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0 h-10"
                      placeholder="Add a comment..."
                    />
                    <Select
                      value={message.message}
                      onValueChange={(value) => setMessage({ ...message, message: value })}
                    >
                      <SelectTrigger className="w-40 !h-10 rounded-sm focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0">
                        <SelectValue placeholder="Select Response" />
                      </SelectTrigger>
                      <SelectContent>
                        {commentData?.data?.map((item: Comment) => (
                          <SelectItem key={item.comment_id} value={item.comment}>
                            {item.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      className="w-30 h-10 bg-green-800 rounded-sm py-5 text-white font-medium"
                      onClick={() => {
                        handleSendMessage();
                      }}
                      disabled={selectedTicket?.status === "CLOSED" || selectedTicket?.status === "UNRESOLVE"}
                    >
                      <Send />
                      Send
                    </Button>
                  </div>
                </div>
              </div>

              <div className="h-[50vh] lg:h-[50vh] flex flex-col gap-2 px-4 w-full lg:w-100">
                <SheetHeader className="bg-green-800">
                  <SheetTitle className="text-white font-bold">
                    Ticket Detail
                  </SheetTitle>
                  <SheetDescription className="text-xs font-normal tracking-wide text-white">
                    {selectedTicket?.ticket_id}.
                  </SheetDescription>
                </SheetHeader>
    
                <div className="flex flex-col gap-3 h-[50vh] overflow-y-scroll">
                  <div className="flex flex-col">
                    <label>Name</label>
                    <Input
                      value={editForm.name}
                      className="rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      readOnly
                    />
                  </div>
              

                  <div className="flex flex-col">
                    <label>Email</label>
                    <Input
                      value={editForm.email}
                      className="rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      readOnly
                    />
                  </div>

                  <div className="flex flex-col">
                    <label>Department</label>
                    <Input
                      value={editForm.department}
                      className="rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      readOnly
                    />
                  </div>

                  <div className="flex flex-col">
                    <label>Ticket Type</label>
                    <Input
                      value={editForm.ticket_type}
                      className="rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      readOnly
                    />
                  </div>

                  <div className="flex flex-col">
                    <label>Date Appointment</label>
                    <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            data-empty={!dateAppointment}
                            className="w-full !rounded-sm justify-between text-left font-normal data-[empty=true]:text-muted-foreground"
                          >
                            {dateAppointment ? format(dateAppointment, "PPP") : <span>Pick a date</span>}
                            <ChevronDownIcon />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={dateAppointment}
                            onSelect={(d) => {
                              setEditForm((prev) => ({
                                ...prev,
                                date_appointment: d ? toLocalISOString(d) : prev.date_appointment,
                              }));
                            }}
                          />
                        </PopoverContent>
                      </Popover>
                  </div>

                  <div className="flex flex-col">
                    <label>Assignee</label>
                    <Select
                      value={editForm.assignee}
                      onValueChange={(value) => 
                        setEditForm((prev) => ({ ...prev, assignee: value }))
                      }
                    >
                      <SelectTrigger className="w-full rounded-sm focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0">
                        <SelectValue placeholder="Select assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {isLoadingEmployee ? (
                          <div className="flex items-center justify-center gap-2 py-2 text-muted-foreground">
                            <Spinner />
                            <span className="text-sm">Loading...</span>
                          </div>
                        ) : (
                          employeeData?.data?.map((staff: any) => (
                            <SelectItem key={staff.user_id} value={staff.user_id}>
                              {staff.name} - {staff.role}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col">
                    <label>Status</label>
                    <Select
                      value={editForm.status}
                      onValueChange={(value) => 
                        setEditForm((prev) => ({ ...prev, status: value }))
                      }
                    >
                      <SelectTrigger className="w-full rounded-sm focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OPEN">Open</SelectItem>
                        <SelectItem value="ON_PROCESS">On Process</SelectItem>
                        <SelectItem value="CLOSED">Closed</SelectItem>
                        <SelectItem value="WAITING">Waiting</SelectItem>
                        <SelectItem value="UNRESOLVE">Unresolved</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col">
                    <label>Resolve At</label>
                    <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            data-empty={!dateResolve}
                            className="w-full !rounded-sm justify-between text-left font-normal data-[empty=true]:text-muted-foreground"
                          >
                            {dateResolve ? format(dateResolve, "PPP") : <span>Set Resolve Date</span>}
                            <ChevronDownIcon />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={dateResolve}
                            onSelect={(d) => {
                              setEditForm((prev) => ({
                                ...prev,
                                resolveAt: d ? toLocalISOString(d) : prev.resolveAt,
                              }));
                            }}
                          />
                        </PopoverContent>
                      </Popover>
                  </div>
                </div>
              </div>
            </div>

            <SheetFooter>
              <Button
                onClick={handleUpdateTicket}
                className="w-full bg-green-800 rounded-sm py-5 text-white font-medium"
                disabled={selectedTicket?.status === "CLOSED" || selectedTicket?.status === "UNRESOLVE"}
              >
                Update Ticket
              </Button>

              <SheetClose asChild>
                <Button
                  variant="outline"
                  className="w-full rounded-sm py-5 font-medium"
                >
                  Cancel
                </Button>
              </SheetClose>
            </SheetFooter>
          {/* </div> */}
        </SheetContent>
      </Sheet>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="overflow-y-scroll">
          <SheetHeader className="bg-green-800">
            <SheetTitle className="text-white font-bold">
              Comment Section
            </SheetTitle>
            <SheetDescription className="text-white">
              Create and manage comments.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-2 p-4">
            {isLoadingComment ? (
                <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                  <Spinner />
                  <span>Loading comments</span>
                </div>
              ) : (
                (commentData?.data?.length === 0 || !commentData?.data) ? (
                  <div className="text-center py-10 text-muted-foreground">
                    No comments found
                  </div>
                ) : (
                  commentData?.data?.map((item: Comment) => (
                    <Card key={item.comment_id} className="w-full">
                      <CardHeader>
                        <div className="flex flex-row items-center justify-between">
                        <CardTitle>{item.title}</CardTitle>
                        <CardTitle className="flex flex-row gap-1">
                          <SquarePen 
                          size={16} 
                          className="text-gray-500 hover:text-green-800"
                          onClick={() => {
                            setSelectedComments(item);
                            setEditCommentForm({
                              title: item.title,
                              comment: item.comment,
                            });
                            setOpenEditCommentForm(true);
                          }}
                          />
                          <Trash 
                          size={16} 
                          className="text-red-400 hover:text-red-600"
                          onClick={() => {
                            setSelectedComments(item);
                            setOpenCommentDialog(true);
                          }}
                          />
                        </CardTitle>
                        </div>
                        <CardDescription>
                          {item.comment}
                        </CardDescription>
                        <CardDescription>
                          {new Date(item.createdAt).toLocaleDateString()}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  ))
                )
              )}
          </div>

          <SheetFooter>
            <Button
              onClick={() => {
                setOpen(false);
                setOpenForm(true);
              }}
              className="w-full bg-green-800 rounded-sm py-5 text-white font-medium"
            >
              Create Comment
            </Button>

            <SheetClose asChild>
              <Button
                variant="outline"
                className="w-full rounded-sm py-5 font-medium"
              >
                Cancel
              </Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={openForm} onOpenChange={setOpenForm}>
        <SheetContent side="right" className="overflow-y-scroll">
          <SheetHeader className="bg-green-800">
            <SheetTitle className="text-white font-bold">
              Add New Comment
            </SheetTitle>
            <SheetDescription className="text-white">
              Create ready made comment below.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-2 p-4">
            <div className="flex flex-col">
              <Field>
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <Input id="title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Type your title here." 
                className="rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </Field>
            </div>
            <div className="flex flex-col">
              <Field>
                <FieldLabel htmlFor="textarea-message">Description</FieldLabel>
                <Textarea id="textarea-message"
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                placeholder="Type your concern here." 
                className="!h-70 rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </Field>
            </div>
          </div>

          <SheetFooter>
            <Button
              onClick={handleCreateComment}
              className="w-full bg-green-800 rounded-sm py-5 text-white font-medium"
            >
              Create Comment
            </Button>

            <SheetClose asChild>
              <Button
                variant="outline"
                className="w-full rounded-sm py-5 font-medium"
              >
                Cancel
              </Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={openEditCommentForm} onOpenChange={setOpenEditCommentForm}>
        <SheetContent side="right" className="flex flex-col overflow-y-scroll">
          <div className="flex flex-col">
            <SheetHeader className="bg-green-800">
              <SheetTitle className="text-white font-bold">
                Comment Detail
              </SheetTitle>
              <SheetDescription className="text-white">
               Update comment details below.
              </SheetDescription>
            </SheetHeader>
          </div>
           <div className="flex flex-col gap-2 p-4">
            <div className="flex flex-col">
              <Field>
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <Input id="title"
                value={editCommentForm.title}
                onChange={(e) => setEditCommentForm({ ...editCommentForm, title: e.target.value })}
                placeholder="Type your title here." 
                className="rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </Field>
            </div>
            <div className="flex flex-col">
              <Field>
                <FieldLabel htmlFor="textarea-message">Description</FieldLabel>
                <Textarea id="textarea-message"
                value={editCommentForm.comment}
                onChange={(e) => setEditCommentForm({ ...editCommentForm, comment: e.target.value })}
                placeholder="Type your concern here." 
                className="!h-70 rounded-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </Field>
            </div>
          </div>
          <SheetFooter>
            <Button
              onClick={handleUpdateComment}
              className="w-full bg-green-800 rounded-sm py-5 text-white font-medium"
            >
              Update Comment
            </Button>

            <SheetClose asChild>
              <Button
                variant="outline"
                className="w-full rounded-sm py-5 font-medium"
              >
                Cancel
              </Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={openCommentDialog} onOpenChange={setOpenCommentDialog}>
        <AlertDialogContent className="">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bold">
              Delete this item?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              This action cannot be undone. This will permanently delete this
              record and remove it from your system.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteComment}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={openDialog} onOpenChange={setOpenDialog}>
        <AlertDialogContent className="">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bold">
              Delete this item?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              This action cannot be undone. This will permanently delete this
              record and remove it from your system.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTicket}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
