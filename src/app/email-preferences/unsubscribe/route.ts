import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyUnsubscribeToken } from "@/lib/email-preferences";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const email = verifyUnsubscribeToken(token);
  if (!email) return new NextResponse("This unsubscribe link is invalid or has expired.", { status: 400 });
  return new NextResponse(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Email preferences</title></head><body style="font-family:Arial,sans-serif;background:#f5f6f8;padding:40px 16px"><main style="max-width:480px;margin:auto;background:#fff;padding:32px;border-radius:14px;text-align:center"><h1>Manage email preferences</h1><p>Stop receiving optional CNERSH emails for this address?</p><form method="post"><input type="hidden" name="token" value="${token.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"><button style="background:#1d4ed8;color:white;border:0;border-radius:8px;padding:12px 20px;cursor:pointer">Unsubscribe from optional emails</button></form><p style="font-size:12px;color:#64748b">Essential account verification, password reset and security messages will still be sent.</p></main></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const token = String(form.get("token") || "");
  const email = verifyUnsubscribeToken(token);
  if (!email) return new NextResponse("This unsubscribe link is invalid or has expired.", { status: 400 });
  const result = await db.user.updateMany({ where: { email }, data: { optionalEmailsEnabled: false } });
  if (result.count === 0) return new NextResponse("No CNERSH account was found for this email address.", { status: 404 });
  return new NextResponse("You have been unsubscribed from optional CNERSH emails. Essential account and security messages remain enabled.", { status: 200 });
}
