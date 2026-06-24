"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
import {
  User,
  Mail,
  Building2,
  Briefcase,
  Calendar,
  Shield,
  Lock,
  ShieldAlert,
  Pencil,
  X,
  Check,
} from "lucide-react";
import { format } from "date-fns";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import Avatar from "react-avatar";

const fieldLabel = "block text-xs font-medium text-slate-500 mb-1.5";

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

const tabs = ["Profile", "Settings"] as const;
type Tab = (typeof tabs)[number];

function AdminGeneralSkeleton() {
  return (
    <div className="w-full min-h-screen bg-slate-50 p-5 space-y-4">
      {/* Header Skeleton */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-64 mt-1" />
        </div>
      </div>

      {/* Profile Summary Skeleton */}
      <Card className="border-slate-200 shadow-sm rounded-xl overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-200 animate-pulse">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                </div>
              </div>
            </div>
            <div className="flex-1 text-center lg:text-left space-y-1.5">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-32" />
              <div className="flex flex-wrap gap-2 pt-1 justify-center lg:justify-start">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs Skeleton */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
        <Skeleton className="h-10 flex-1 rounded-lg" />
        <Skeleton className="h-10 flex-1 rounded-lg" />
      </div>

      {/* Profile Tab Skeleton */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-8 w-16 rounded-lg" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-5 w-full" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-44" />
          </CardHeader>
          <CardContent className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-5 w-40" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AccountPage() {
  const [activeTab, setActiveTab] = useState<Tab>("Profile");
  const [isEditing, setIsEditing] = useState(false);
  const queryClient = useQueryClient();

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    department: "",
    role: "",
  });

  // Password form
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [deleteConfirm, setDeleteConfirm] = useState("");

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

  const handleEditCancel = () => {
    setIsEditing(false);
  };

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

  const handleUpdatePassword = async () => {
    if (!form.currentPassword) { toast.error("Current password is required"); return; }
    if (!form.newPassword) { toast.error("New password is required"); return; }
    if (form.newPassword.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    if (form.newPassword !== form.confirmPassword) { toast.error("Passwords do not match"); return; }

    const loadingToast = toast.loading("Updating password...");
    try {
      const res = await fetch("/api/users/myaccount/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      const data = await res.json();
      toast.dismiss(loadingToast);
      if (!res.ok) { toast.error(data.error || "Failed to update password"); return; }
      toast.success("Password updated successfully");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Failed to update password");
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") { toast.error('Type "DELETE" to continue'); return; }
    const loadingToast = toast.loading("Deleting account...");
    try {
      const res = await fetch("/api/users/myaccount/action", { method: "DELETE" });
      const data = await res.json();
      toast.dismiss(loadingToast);
      if (!res.ok) { toast.error(data.error || "Failed to delete account"); return; }
      toast.success("Account scheduled for deletion");
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Failed to delete account");
    }
  };

  if (isLoading) {
    return <AdminGeneralSkeleton />;
  }

  if (error || !user) {
    return (
      <div className="p-6">
        <p className="text-red-600">Failed to load profile. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-50 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your profile and account settings.
          </p>
        </div>
      </div>

      {/* Profile Summary Card */}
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

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-sm font-semibold transition-all duration-200 rounded-lg px-4 ${
              activeTab === tab
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === "Profile" && (
        <div className="grid gap-4 md:grid-cols-2">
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
      )}

      {/* Settings Tab */}
      {activeTab === "Settings" && (
        <div className="space-y-4">
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Lock className="h-4 w-4 text-slate-600" />
                Security
              </CardTitle>
              <CardDescription className="text-sm text-slate-500">
                Change your account password.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className={fieldLabel}>Current Password</Label>
                <Input
                  type="password"
                  value={form.currentPassword}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      currentPassword: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                />
              </div>

              <div className="space-y-2">
                <Label className={fieldLabel}>New Password</Label>
                <Input
                  type="password"
                  value={form.newPassword}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      newPassword: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                />
              </div>

              <div className="space-y-2">
                <Label className={fieldLabel}>Confirm Password</Label>
                <Input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      confirmPassword: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border-slate-200 text-sm focus:ring-2 focus:ring-slate-900 focus:ring-offset-0"
                />
              </div>

              <Button
                onClick={handleUpdatePassword}
                className="h-9 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm mt-2"
              >
                Update Password
              </Button>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-red-200 shadow-sm rounded-xl bg-red-50/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-red-700 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4" />
                Danger Zone
              </CardTitle>
              <CardDescription className="text-sm text-red-600/80">
                Permanently deactivate your account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-red-200 bg-red-100 p-4">
                <ul className="list-disc pl-5 text-sm text-red-800 space-y-1.5">
                  <li>Your account will no longer be accessible.</li>
                  <li>Your tickets will remain for audit purposes.</li>
                  <li>This action cannot be easily reversed.</li>
                </ul>
              </div>

              <div className="space-y-2">
                <Label className={fieldLabel}>Type "DELETE" to confirm</Label>
                <Input
                  placeholder="DELETE"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  className="h-9 rounded-lg border-red-200 text-sm focus:ring-2 focus:ring-red-600 focus:ring-offset-0"
                />
              </div>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    disabled={deleteConfirm !== "DELETE"}
                    className="h-9 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
                  >
                    Delete Account
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent className="max-w-md rounded-2xl border-slate-200 shadow-xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-base font-semibold text-slate-900">
                      Delete your account?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm text-slate-500 leading-relaxed">
                      This action will deactivate your account. Your tickets and activity history will be preserved for system records.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel className="h-9 rounded-lg border-slate-200 text-sm">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteAccount}
                      className="h-9 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
                      disabled={deleteConfirm !== "DELETE"}
                    >
                      Delete Account
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}