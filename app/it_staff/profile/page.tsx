"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  User,
  Mail,
  Building2,
  Briefcase,
  Calendar,
  Shield,
  Pencil,
  X,
  Check,
} from "lucide-react";
import { format } from "date-fns";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import Avatar from "react-avatar";
import { cn } from "@/lib/utils";

type UserProfile = {
  id: number;
  user_id: string;
  name: string;
  department: string;
  role: string;
  status: string;
  email: string;
  systemRole: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

const fieldLabel = "block text-xs font-medium text-slate-500 mb-1.5";

export default function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const queryClient = useQueryClient();

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    department: "",
    role: "",
  });

  const { data: user, isLoading, error } = useQuery<UserProfile>({
    queryKey: ["myProfile"],
    queryFn: async () => {
      const response = await fetch("/api/users/myaccount/get");
      if (!response.ok) throw new Error("Failed to fetch profile");
      return response.json();
    },
  });

  const handleEditProfile = () => {
    if (!user) return;
    setProfileForm({
      name: user.name,
      email: user.email,
      department: user.department,
      role: user.role,
    });
    setIsEditing(true);
  };

  const handleEditCancel = () => setIsEditing(false);

  const handleUpdateProfile = async () => {
    if (!profileForm.name.trim()) { toast.error("Name is required"); return; }
    if (!profileForm.email.trim()) { toast.error("Email is required"); return; }
    if (!profileForm.department.trim()) { toast.error("Department is required"); return; }
    if (!profileForm.role.trim()) { toast.error("Position is required"); return; }

    const loadingToast = toast.loading("Updating profile...");
    try {
      const res = await fetch("/api/users/myaccount/action", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      toast.dismiss(loadingToast);
      if (!res.ok) { toast.error(data.error || "Failed to update profile"); return; }
      toast.success("Profile updated successfully");
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["myProfile"] });
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Failed to update profile");
    }
  };

  if (isLoading) {
    return (
      <div className="w-full min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <Spinner className="w-4 h-4" />
          <span className="text-sm">Loading profile…</span>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="w-full min-h-screen bg-slate-50 p-6">
        <p className="text-red-600">Failed to load profile. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-50 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
          <p className="text-sm text-slate-500 mt-1">
            View your account information and employee details.
          </p>
        </div>
      </div>

      {/* Profile Card */}
      <Card className="border-slate-200 shadow-sm rounded-xl overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 shadow-md overflow-hidden">
                  <Avatar
                    name={user.name}
                    size="80"
                    textSizeRatio={2}
                    className="rounded-none"
                  />
                </div>
              </div>
            </div>
            <div className="flex-1 text-center lg:text-left space-y-1.5">
              <h2 className="text-2xl font-bold text-slate-900">{user.name}</h2>
              <p className="text-sm text-slate-500">{user.role} · {user.department}</p>
              <p className="text-xs text-slate-400 font-mono">{user.email}</p>
              <div className="flex flex-wrap gap-2 pt-1 justify-center lg:justify-start">
                <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                  {user.systemRole}
                </Badge>
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 border">
                  {user.status}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Information Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Personal Information */}
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold text-slate-900">
                Personal Information
              </CardTitle>
              {!isEditing ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEditProfile}
                  className="h-8 px-3 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border-slate-200 text-sm"
                >
                  <Pencil className="h-3.5 w-3.5 mr-1.5" />
                  Edit
                </Button>
              ) : (
                <div className="flex gap-1">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleUpdateProfile}
                    className="h-8 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm"
                  >
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                    Save
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleEditCancel}
                    className="h-8 px-3 bg-white hover:bg-slate-50 text-slate-600 rounded-lg border-slate-200 text-sm"
                  >
                    <X className="h-3.5 w-3.5 mr-1.5" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
                <User className="h-4 w-4 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>Full Name</p>
                {isEditing ? (
                  <Input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                  />
                ) : (
                  <p className="text-sm font-medium text-slate-900">{user.name}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
                <Mail className="h-4 w-4 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>Email Address</p>
                {isEditing ? (
                  <Input
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                  />
                ) : (
                  <p className="text-sm font-medium text-slate-900">{user.email}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
                <Building2 className="h-4 w-4 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>Department</p>
                {isEditing ? (
                  <Input
                    value={profileForm.department}
                    onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                    className="h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                  />
                ) : (
                  <p className="text-sm font-medium text-slate-900">{user.department}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
                <Briefcase className="h-4 w-4 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>Position</p>
                {isEditing ? (
                  <Input
                    value={profileForm.role}
                    onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
                    className="h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                  />
                ) : (
                  <p className="text-sm font-medium text-slate-900">{user.role}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-slate-900">
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
                <Shield className="h-4 w-4 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>User ID</p>
                <p className="text-sm font-medium text-slate-900 font-mono">{user.user_id}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
                <Shield className="h-4 w-4 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>System Role</p>
                <p className="text-sm font-medium text-slate-900">{user.systemRole}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-emerald-50 rounded-lg">
                <Shield className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>Account Status</p>
                <p className="text-sm font-medium text-emerald-700">{user.status}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
                <Calendar className="h-4 w-4 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className={fieldLabel}>Last Updated</p>
                <p className="text-sm font-medium text-slate-900">{format(new Date(user.updatedAt), "MMMM dd, yyyy")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
