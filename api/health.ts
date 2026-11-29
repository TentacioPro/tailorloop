// Vercel function (Web API signature). Local dev uses server/index.ts instead.
export function GET(): Response {
  return Response.json({ speech: Boolean(process.env.SARVAM_API_KEY) }, { headers: { "Cache-Control": "no-store" } });
}
