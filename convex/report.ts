import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const CreactReport = mutation({
    args: {
        route: v.string(),
        description: v.string(),
        category_id: v.string(),
        severity: v.string(),
        lat: v.string(),
        lng: v.string()
    },
    handler: async (ctx, { route, description, category_id,lat,lng,severity }) => {
        const user = await ctx.auth.getUserIdentity();
        if(!user){
            throw new Error("User not authenticated");
        }

        const userInfo = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", user.tokenIdentifier)
        ).first();

        if(!userInfo){
            throw new Error("User not found in database");
        }

        const newReport = await ctx.db.insert("reports", {
            user_id: userInfo._id,
            title: route,
            description: description,
            category_id: category_id,
            latitude: parseFloat(lat),
            longitude: parseFloat(lng),
            severity: severity as "low" | "medium" | "high",
            status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });
        return newReport;
    }
})

export const GetAllReports = query({
    handler: async (ctx) => {
        const reports = await ctx.db.query("reports").collect();
        return reports;
    }
})

export const GetReportsByUser = query({
    handler: async (ctx) => {
        const user = await ctx.auth.getUserIdentity();
        if(!user){
            throw new Error("User not authenticated");
        }  
        const userInfo = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", user.tokenIdentifier)
        ).first();
        if(!userInfo){
            throw new Error("User not found in database");
        }
        const reports = await ctx.db.query("reports").withIndex("by_user", (q) =>
            q.eq("user_id", userInfo._id)
        ).collect();
        return reports;
    }
})