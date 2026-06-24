"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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

import { Lock, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

const fieldLabel = "block text-xs font-medium text-slate-500 mb-1.5";

export default function SettingsPage() {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [deleteConfirm, setDeleteConfirm] = useState("");

  const handleUpdatePassword = async () => {
    if (!form.currentPassword) {
      toast.error("Current password is required");
      return;
    }

    if (!form.newPassword) {
      toast.error("New password is required");
      return;
    }

    if (form.newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    const loadingToast = toast.loading("Updating password...");

    try {
      const res = await fetch("/api/users/myaccount/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.dismiss(loadingToast);
        toast.error(data.error || "Failed to update password");
        return;
      }

      toast.dismiss(loadingToast);
      toast.success("Password updated successfully");

      setForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      toast.dismiss(loadingToast);
      console.log(error);
      toast.error("Failed to update password");
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") {
      toast.error('Type "DELETE" to continue');
      return;
    }

    const loadingToast = toast.loading("Deleting account...");

    try {
      const res = await fetch("/api/users/myaccount/action", {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        toast.dismiss(loadingToast);
        toast.error(data.error || "Failed to delete account");
        return;
      }

      toast.dismiss(loadingToast);
      toast.success("Account scheduled for deletion");
    } catch (error) {
      toast.dismiss(loadingToast);
      console.log(error);
      toast.error("Failed to delete account");
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            General Settings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your account security and account preferences.
          </p>
        </div>
      </div>

      {/* Security */}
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
  );
}
