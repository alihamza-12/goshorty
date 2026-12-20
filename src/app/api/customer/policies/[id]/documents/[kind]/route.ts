import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { connectDatabase } from "@/lib/vehicle-lookup/database";
import { COOKIE_NAME, getCustomerSession, validToken } from "@/lib/auth/customer-auth";
import { generateGoShortyDocuments } from "@/lib/policy-documents/goshorty/index.js";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'",
};

const DOCUMENTS = {
  certificate: { key: "certificate", filename: "Certificate.pdf" },
  schedule: { key: "schedule", filename: "Schedule.pdf" },
  statement: { key: "proposal", filename: "Proposal.pdf" },
} as const;

type RouteContext = { params: Promise<{ id: string; kind: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const { id, kind } = await context.params;
  const document = DOCUMENTS[kind as keyof typeof DOCUMENTS];
  if (!document || !/^[a-f\d]{24}$/i.test(id)) {
    return NextResponse.json({ success: false, message: "Document not found." }, { status: 404, headers: PRIVATE_HEADERS });
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!validToken(token)) {
    return NextResponse.json({ success: false, message: "Please sign in again." }, { status: 401, headers: PRIVATE_HEADERS });
  }

  try {
    const db = await connectDatabase();
    const customer = await getCustomerSession(db, token);
    if (!customer) {
      return NextResponse.json({ success: false, message: "Please sign in again." }, { status: 401, headers: PRIVATE_HEADERS });
    }

    const policyId = new ObjectId(id);
    const customerId = new ObjectId(customer.id);
    const [policy, user] = await Promise.all([
      db.collection("goshorty_policies").findOne({ _id: policyId, customerId, project: "goshorty" }),
      db.collection("goshorty_users").findOne({ _id: customerId, project: "goshorty", role: "Customer" }),
    ]);
    if (!policy || !user || !policy.vehicleId) {
      return NextResponse.json({ success: false, message: "Document not found." }, { status: 404, headers: PRIVATE_HEADERS });
    }

    const vehicleId = policy.vehicleId instanceof ObjectId ? policy.vehicleId : new ObjectId(String(policy.vehicleId));
    const vehicle = await db.collection("vehicles").findOne({ _id: vehicleId });
    if (!vehicle) {
      return NextResponse.json({ success: false, message: "The insured vehicle could not be found." }, { status: 404, headers: PRIVATE_HEADERS });
    }

    const docs = await generateGoShortyDocuments(policy, user, vehicle, { documents: [document.key] });
    const pdf = docs[document.key].buffer;
    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        ...PRIVATE_HEADERS,
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${document.filename}"`,
        "Content-Length": String(pdf.length),
      },
    });
  } catch (error) {
    console.error("[goshorty-customer-document] generation failed", error);
    return NextResponse.json(
      { success: false, message: "This document could not be generated from the current policy details." },
      { status: 422, headers: PRIVATE_HEADERS },
    );
  }
}
