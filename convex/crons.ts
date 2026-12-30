import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Toutes les heures : un signalement disparaît donc entre 24 h et 25 h après
// sa création
crons.interval(
  "delete expired reports",
  { hours: 1 },
  internal.cleanup.deleteExpiredReports,
  {},
);

export default crons;
