import { getSeoAuditReport } from "@/lib/seo-audit";

export function GET() {
  return Response.json(getSeoAuditReport());
}
