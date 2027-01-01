// iOS universal links for the HuDa mobile app: /surah/… links open the app when it's installed
// (it opens the surahs it carries and hands the rest back to this site). Needs the paid Apple team's ID in APPLE_TEAM_ID (Vercel env); without
// it the file is not served, so nothing claims the links before the app can handle them.
const BUNDLE_ID = "com.huda.rightguidance";

export const dynamic = "force-static";

export function GET() {
  const team = (process.env.APPLE_TEAM_ID ?? "").trim();
  if (!/^[A-Z0-9]{10}$/.test(team)) return new Response("Not found", { status: 404 });
  const body = {
    applinks: {
      details: [
        {
          appIDs: [`${team}.${BUNDLE_ID}`],
          components: [
            { "/": "/surah/*", comment: "The app opens the surahs it carries; it hands others back to the web" },
          ],
        },
      ],
    },
  };
  return Response.json(body, { headers: { "Content-Type": "application/json" } });
}
