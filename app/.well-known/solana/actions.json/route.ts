export function GET() {
  return Response.json({
    rules: [{ pathPattern: "/check/**", apiPath: "/api/actions/check/**" }],
  });
}
