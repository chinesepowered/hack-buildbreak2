import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("delete expired talks", { hours: 1 }, internal.talks.expire, {});
export default crons;
