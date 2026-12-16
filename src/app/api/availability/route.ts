import { json, route } from "@/lib/api";
import { getPublicCalendar } from "@/services/availability";

export const dynamic = "force-dynamic";
export const GET = route(async () => json(await getPublicCalendar()));
