import { ConvexClient } from "convex/browser";

const convexUrl = process.env.CONVEX_URL || process.env.CONVEX_APP_URL || "";
if (!convexUrl) {
  console.warn('[ConvexUserService] No CONVEX_URL/CONVEX_APP_URL provided in env; Convex client will likely fail to connect.');
}
const client = new ConvexClient(convexUrl);

export class ConvexUserService {
  // static async createOrUpdateUser(userData: any) {
  //   return await client.mutation("createOrUpdateUser" as any, userData);
  // }

  // static async getUserProfile(userId: string) {
  //   return await client.query("getUserByUserId" as any, userId);
  // }
}
