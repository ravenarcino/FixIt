"use client";

import React, { useState } from 'react'
import { Button } from "@/components/ui/button";
import { RefreshCcw } from "lucide-react";
import { format } from "date-fns"
import { ChevronDownIcon } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Spinner } from "@/components/ui/spinner";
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
} from "@/components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner";

type Ticket = {
  id: number;
  ticket_id: string;
  userId: string;
  status: string;
  ticket_type: string;
  content?: string;
  assignee?: string;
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
    user_id: string;
    name: string;
    email: string;
    department?: string;
    role: string;
  };
  first_response_time?: string;
  close_response_time?: string;
};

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

export default function Dashboard() {
    const [date, setDate] = React.useState<Date | null | undefined>(new Date())
    // const [selectedMonth, setSelectedMonth] = useState("all");
    const [openDialog, setOpenDialog] = useState(false)
    const [assignee, setAssignee] = useState("")
    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
    const queryClient = useQueryClient();

    // const months = [
    //     "January",
    //     "February",
    //     "March",
    //     "April",
    //     "May",
    //     "June",
    //     "July",
    //     "August",
    //     "September",
    //     "October",
    //     "November",
    //     "December",
    // ];

    const { data: allTicketsData, isLoading: ticketsIsLoading } = useQuery({
        queryKey: ["Tickets"],
        queryFn: async () => {
        const params = new URLSearchParams({
            systemRole: "IT_ADMIN",
            page: "1",
            limit: "100",
        });

        const res = await fetch(`/api/tickets/ticket?${params}`);
        const json = await res.json();

        if (!res.ok) throw new Error(json?.error);
        return json;
        },
    });

    const tickets: Ticket[] = allTicketsData?.data || [];
        const { data: staffData, isLoading: staffIsLoading } = useQuery({
        queryKey: ["staff"],
        queryFn: async () => {
        const params = new URLSearchParams({
            systemRole: "IT_STAFF",
        });

        const res = await fetch(`/api/users/user?${params}`);
        const json = await res.json();

        if (!res.ok) throw new Error(json?.error);

        return json;
        },
    });

    const staff: Staff[] = staffData?.data || [];

  const handleUpdateTicket = async () => {
    if (!selectedTicket) return;

    // Validation
    if (!assignee.trim()) {
      toast.error("Please select an assignee");
      return;
    }

    const loadingToast = toast.loading("Assigning staff member...");     
    let firstResponseTime;
    let closeResponseTime = null;
    const dateNow = new Date();
    const ticketCreated = new Date(selectedTicket.createdAt);  
    firstResponseTime = Math.floor(
        (dateNow.getTime() - ticketCreated.getTime()) / 1000
    );

    try {
      const res = await fetch(`/api/tickets/${selectedTicket.ticket_id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignee: assignee,
          firstResponseTime,
          closeResponseTime,
          status: "ON_PROCESS"
        }),
      });

      const data = await res.json();

      // UX delay (same as create/delete)
      await new Promise((r) => setTimeout(r, 1500));

      toast.dismiss(loadingToast);

      if (!res.ok) {
        toast.error("Failed to assign staff member");
        console.log("Error:", data);
        return;
      }

      toast.success("Staff member has been assigned");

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
  };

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

//   console.log("date is", date?.toISOString());

    const filteredTickets = tickets.filter((t) => {
        if (!date) return true; 

        const ticketDate = new Date(t.date_appointment).toDateString();
        const selectedDate = date?.toDateString();

        // const ticketMonth = new Date(t.date_appointment)
        // .toLocaleString("en-US", { month: "long" })
        // .toLowerCase();
 
        const matchDate = selectedDate ? ticketDate === selectedDate : true;
        // const matchMonth = selectedMonth ? ticketMonth === selectedMonth : true;

        return matchDate;
    }); 

return (
    <div className="h-full flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row justify-between gap-4">
            <div>
            <p className="text-lg font-semibold">Fixit Dashboard</p>
            <p className="text-sm text-muted-foreground text-wrap">
                Monitor and manage tickets submitted by your team
            </p>
            </div>
            <div className="flex flex-col lg:flex-row gap-2 w-full lg:w-fit">
                {/* <div className='h-full w-full'>
                    <Select onValueChange={(value) => setSelectedMonth(value)}>
                        <SelectTrigger className="w-full lg:w-[200px] ">
                            <SelectValue placeholder="Select a Month" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                            <SelectLabel>Months</SelectLabel>
                                <SelectItem value="all">All</SelectItem>
                                {months.map((month) => (
                                    <SelectItem key={month} value={month.toLowerCase()}>
                                        {month}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div> */}
                <div className='h-full w-full'>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            variant="outline"
                            data-empty={!date}
                            className="w-full lg:w-[212px] justify-between text-left font-normal data-[empty=true]:text-muted-foreground"
                            >
                            {date ? format(date, "PPP") : <span>Pick a date</span>}
                            <ChevronDownIcon />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                            mode="single"
                            selected={date || undefined}
                            onSelect={(d) => setDate(d)}
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <div className='h-full w-full'>
                    <Button
                        className="w-full lg:w-fit bg-green-800 text-white px-4 py-4 rounded-sm font-medium"
                        onClick={handleRefreshTicketStatus}
                    >
                        <RefreshCcw />
                        Refresh
                    </Button>
                </div>
            </div>
        </div>
        <div className='flex flex-col lg:flex-row h-fit w-full justify-evenly gap-2'>
            <div className='h-fit w-full lg:w-[200px] p-4 border border-gray-300 rounded-md'>
                <p className="text-lg font-semibold">{filteredTickets.filter(ticket => ticket.status === "OPEN").length}</p>
                <p className="text-sm text-muted-foreground">Open Tickets</p>
            </div>
            <div className='h-fit w-full lg:w-[200px] p-4 border border-gray-300 rounded-md'>
                <p className="text-lg font-semibold">{filteredTickets.filter(ticket => ticket.status === "ON_PROCESS").length}</p>
                <p className="text-sm text-muted-foreground">Ongoing Tickets</p>
            </div>
            <div className='h-fit w-full lg:w-[200px] p-4 border border-gray-300 rounded-md'>
                <p className="text-lg font-semibold">{filteredTickets.filter(ticket => ticket.status === "CLOSED").length}</p>
                <p className="text-sm text-muted-foreground">Resolved Tickets</p>
            </div>
            <div className='h-fit w-full lg:w-[200px] p-4 border border-gray-300 rounded-md'>
                <p className="text-lg font-semibold">{filteredTickets.filter(ticket => ticket.status === "WAITING").length}</p>
                <p className="text-sm text-muted-foreground">Tickets in Waiting List</p>
            </div>
            <div className='h-fit w-full lg:w-[200px] p-4 border border-gray-300 rounded-md'>
                <p className="text-lg font-semibold">{filteredTickets.length}</p>
                <p className="text-sm text-muted-foreground">Total Tickets</p>
            </div>
        </div>
        <div className='flex flex-col lg:flex-row h-fit w-full'>
            <div className="flex-1 overflow-auto rounded-md border">
                <Table>
                    {ticketsIsLoading ? (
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
                    ) : filteredTickets.length === 0 ? (
                    <>
                        <TableBody>
                        <TableRow>
                            <TableCell
                            colSpan={8}
                            className="text-center py-10 text-muted-foreground"
                            >
                            No ticket concern found
                            </TableCell>
                        </TableRow>
                        </TableBody>
                    </>
                    ) : (
                    <>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Ticket</TableHead>
                                <TableHead>Requester</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Assigned To</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredTickets.slice(0, 10).map((ticket) => (
                            <TableRow key={ticket.ticket_id}>
                                <TableCell>
                                <div className="font-medium text-slate-900">
                                    {ticket.ticket_type}
                                </div>
                                <div className="text-xs text-slate-400">
                                    {ticket.ticket_id}
                                </div>
                                </TableCell>

                                <TableCell className="text-slate-600">
                                {ticket.user.name}
                                </TableCell>

                                <TableCell>
                                    {ticket.status === "OPEN" ? "Open" : ticket.status === "ON_PROCESS" ? "Ongoing" : ticket.status === "CLOSED" ? "Closed" : ticket.status === "UNRESOLVE" ? "Unresolved" : "Waiting"}
                                </TableCell>

                                <TableCell>
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-slate-600" 
                                        onClick={() => {
                                            setSelectedTicket(ticket);
                                            setOpenDialog(true);
                                        }}
                                    >
                                        {ticket.it_staff ? ticket.it_staff.name : "Unassigned"}
                                    </span>
                                </div>
                                </TableCell>
                            </TableRow>
                            ))}
                        </TableBody>
                    </>
                    )}
                </Table>
            </div>
        </div>
        <AlertDialog open={openDialog} onOpenChange={setOpenDialog}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Select Staff</AlertDialogTitle>
                    <AlertDialogDescription>
                        Select a staff to assign the ticket to.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div>
                    {staffIsLoading ? 
                        (
                            <div>
                                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                                    <Spinner />
                                    <span>
                                        Loading tickets
                                    </span>
                                    </div>

                            </div>
                        ) : tickets.length === 0 ? 
                        (
                            <>
                                <div className="text-center py-10 text-muted-foreground">
                                    No staff found
                                </div>
                            </>
                        ) : (
                            <>
                                <select
                                    value={assignee}
                                    onChange={(e) => setAssignee(e.target.value)}
                                    className='w-full h-8'
                                >
                                    {staff.map((staff) => (
                                        <option key={staff.user_id} value={staff.user_id}>
                                            {staff.name} - {staff.role}
                                        </option>
                                    ))}
                                </select>
                            </>
                        )
                    }
                </div>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleUpdateTicket()}>Assign</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>  
    </div>
  )
}
