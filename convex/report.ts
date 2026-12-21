import { v } from "convex/values";
import { api } from "./_generated/api";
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

        // Appeler la mutation de gamification
        try {
            await ctx.runMutation(api.gamification.addPointsForReportCreation, {
                userId: userInfo._id.toString()
            });
        } catch (error) {
            console.error("Error adding gamification points:", error);
            // Ne pas échouer si la gamification échoue
        }

        return newReport;
    }
})

export const GetAllReports = query({
    handler: async (ctx) => {
        const reports = await ctx.db.query("reports").collect();
        return reports;
    }
})

export const GetAllReportsWithCounts = query({
    handler: async (ctx) => {
        const reports = await ctx.db.query("reports").collect();
        
        // Enrichir chaque rapport avec le nombre de confirmations et les infos utilisateur
        const reportsWithCounts = await Promise.all(
            reports.map(async (report) => {
                const confirmations = await ctx.db.query("report_confirmations")
                    .withIndex("by_report", (q) => q.eq("report_id", report._id.toString()))
                    .collect();
                
                // Récupérer les informations de l'utilisateur
                const user = await ctx.db.get(report.user_id);
                
                return {
                    ...report,
                    confirmationCount: confirmations.length,
                    user: user ? {
                        username: user.username || 'Utilisateur',
                        firstName: user.first_name || '',
                        lastName: user.last_name || ''
                    } : {
                        username: 'Utilisateur',
                        firstName: '',
                        lastName: ''
                    }
                };
            })
        );
        
        return reportsWithCounts;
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

export const DeleteReport = mutation({
    args: {
        report_id: v.id("reports")
    },
    handler: async (ctx, { report_id }) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new Error("User not authenticated");
        }

        const userInfo = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", identity.tokenIdentifier)
        ).first();
        if (!userInfo) {
            throw new Error("User not found in database");
        }

        const report = await ctx.db.get(report_id);
        if (!report) {
            return null;
        }
        if (report.user_id !== userInfo._id) {
            throw new Error("You can only delete your own reports");
        }

        const confirmations = await ctx.db.query("report_confirmations")
            .withIndex("by_report", (q) => q.eq("report_id", report_id.toString()))
            .collect();
        for (const confirmation of confirmations) {
            await ctx.db.delete(confirmation._id);
        }

        await ctx.db.delete(report_id);
        return null;
    }
})

export const ConfirmReport = mutation({
    args: {
        report_id: v.id("reports")
    },
    handler: async (ctx, { report_id }) => {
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

        // Vérifier si l'utilisateur a déjà confirmé ce signalement
        const existingConfirmation = await ctx.db.query("report_confirmations")
            .withIndex("by_report", (q) => q.eq("report_id", report_id.toString()))
            .filter((q) => q.eq(q.field("user_id"), userInfo._id.toString()))
            .first();

        if(existingConfirmation){
            throw new Error("You have already confirmed this report");
        }

        // Créer une nouvelle confirmation
        const confirmation = await ctx.db.insert("report_confirmations", {
            report_id: report_id.toString(),
            user_id: userInfo._id.toString(),
            confirmed_at: new Date().toISOString(),
            created_at: new Date().toISOString()
        });

        // Ajouter des points pour la confirmation
        try {
            await ctx.runMutation(api.gamification.addPointsForConfirmation, {
                userId: userInfo._id.toString()
            });
        } catch (error) {
            console.error("Error adding confirmation points:", error);
        }

        // Récupérer le rapport pour connaître le créateur
        const report = await ctx.db.get(report_id);
        if (report && report.user_id) {
            // Ajouter des points au créateur du rapport
            try {
                await ctx.runMutation(api.gamification.addPointsForBeingConfirmed, {
                    userId: report.user_id.toString()
                });
            } catch (error) {
                console.error("Error adding points to report creator:", error);
            }
        }

        // Vérifier si le rapport doit être marqué comme résolu
        try {
            await ctx.runMutation(api.gamification.checkAndUpdateReportStatus, {
                reportId: report_id.toString()
            });
        } catch (error) {
            console.error("Error checking report status:", error);
        }

        return confirmation;
    }
})

export const GetReportConfirmationCount = query({
    args: {
        report_id: v.id("reports")
    },
    handler: async (ctx, { report_id }) => {
        const confirmations = await ctx.db.query("report_confirmations")
            .withIndex("by_report", (q) => q.eq("report_id", report_id.toString()))
            .collect();
        return confirmations.length;
    }
})

export const HasUserConfirmedReport = query({
    args: {
        report_id: v.id("reports")
    },
    handler: async (ctx, { report_id }) => {
        const user = await ctx.auth.getUserIdentity();
        if(!user){
            return false;
        }

        const userInfo = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", user.tokenIdentifier)
        ).first();

        if(!userInfo){
            return false;
        }

        const confirmation = await ctx.db.query("report_confirmations")
            .withIndex("by_report", (q) => q.eq("report_id", report_id.toString()))
            .filter((q) => q.eq(q.field("user_id"), userInfo._id.toString()))
            .first();

        return confirmation !== null;
    }
})
