import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { BrevoClient } from "@getbrevo/brevo";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // 1. Check if user exists
    const user = await prisma.users.findUnique({
      where: { email },
    });

    // IMPORTANT: don't reveal if email exists or not (security)
    if (!user) {
      return NextResponse.json(
        { success: true },
        { status: 200 }
      );
    }

    // 2. Create reset token
    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 min

    // 3. Save token
    await prisma.passwordReset.create({
      data: {
        email,
        token,
        expiresAt,
      },
    });

    // 4. Setup Brevo
    const brevo = new BrevoClient({
      apiKey: process.env.BREVO_API_KEY!,
    });

    // 5. Send email
    const resetUrl = `${req.nextUrl.origin}/auth/reset-password?token=${token}`;
    await brevo.transactionalEmails.sendTransacEmail({
      sender: {
        email: process.env.BREVO_FROM_EMAIL!,
        name: "FixIt",
      },
      to: [{ email }],
      subject: "Reset your password",
      htmlContent: `
        <p>You requested a password reset.</p>
        <p>Click the link below:</p>
        <a href="${resetUrl}">
          Reset Password
        </a>
        <p>This link expires in 30 minutes.</p>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Forgot password error:", error);

    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}