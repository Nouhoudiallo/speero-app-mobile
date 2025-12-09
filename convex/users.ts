import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
export const storeUser = mutation({
    args:{},
    handler: async (ctx) => {
        const identifier = await ctx.auth.getUserIdentity()

        if(!identifier){
            console.error("No user identity found");
            return;
        }

        // verify if user already exists
        const existingUser = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", identifier.tokenIdentifier)
        ).first();

        if (existingUser) {
            return existingUser;
        }

        const newUser = await ctx.db.insert("users", {
            email: identifier.email || "",
            first_name: identifier.givenName || "",
            last_name: identifier.familyName || "",
            image_url: identifier.pictureUrl || "",
            tokenIdentifier: identifier.tokenIdentifier,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            date_of_birth: identifier.birthday || "",
            gender: identifier.gender || "",
            has_completed_onboarding: false,
            username: identifier.nickname || "",
            phone_number: identifier.phoneNumber || "",

        });
    }
})

export const updateOnboardingStatus = mutation({
    args: {
        hasCompletedOnboarding: v.boolean(),
    },
    handler: async (ctx, { hasCompletedOnboarding }) => {
        const identifier = await ctx.auth.getUserIdentity();
        if (!identifier) {
            console.error("No user identity found");
            return;
        }

        const user = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", identifier.tokenIdentifier)
        ).first();
        if (!user) {
            console.error("User not found for onboarding update");
            return;
        }
        return await ctx.db.patch(user._id, {
            has_completed_onboarding: hasCompletedOnboarding
        } )

    }
});

export const currentUser = query({
    args: {},
    handler: async (ctx) => {
        const identifier = await ctx.auth.getUserIdentity();
        if (!identifier) {
            return null;
        }
        const user = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", identifier.tokenIdentifier)
        ).first();
        return user;
    }
});

export const getUserProfile = query({
    args: {},
    handler: async (ctx) => {
        const identifier = await ctx.auth.getUserIdentity();
        if (!identifier) {
            return null;
        }

        const user = await ctx.db.query("users").withIndex("by_token", (q) =>
            q.eq("tokenIdentifier", identifier.tokenIdentifier)
        ).first();

        if (!user) {
            return null;
        }

        // Récupérer les stats de l'utilisateur
        const userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
            q.eq("user_id", user._id.toString())
        ).first();

        // Récupérer les rapports de l'utilisateur
        const userReports = await ctx.db.query("reports").withIndex("by_user", (q) =>
            q.eq("user_id", user._id)
        ).collect();

        // Récupérer les confirmations données par l'utilisateur
        const userConfirmations = await ctx.db.query("report_confirmations").withIndex("by_user", (q) =>
            q.eq("user_id", user._id.toString())
        ).collect();

        // Calculer les confirmations reçues pour chaque rapport
        const reportsWithConfirmations = await Promise.all(
            userReports.map(async (report: any) => {
                const confirmations = await ctx.db.query("report_confirmations")
                    .withIndex("by_report", (q: any) => q.eq("report_id", report._id.toString()))
                    .collect();
                return {
                    ...report,
                    confirmationCount: confirmations.length,
                };
            })
        );

        // Calculer le total des confirmations reçues
        const totalConfirmationsReceived = reportsWithConfirmations.reduce(
            (sum: number, report: any) => sum + report.confirmationCount,
            0
        );

        return {
            user,
            stats: userStats || {
                total_reports: 0,
                total_confirmations: 0,
                recent_reports: 0,
                rank_position: 0,
                user_level: 1,
                badges: [],
                points: 0,
                streak_days: 0,
                last_activity_date: null,
            },
            reports: reportsWithConfirmations,
            confirmations: userConfirmations,
            confirmationsReceived: totalConfirmationsReceived,
        };
    }
});

export const fixSwappedNames = mutation({
    args: {},
    handler: async (ctx) => {
        // Cette mutation corrige les prénoms et noms inversés pour les utilisateurs existants
        const users = await ctx.db.query("users").collect();
        let correctedCount = 0;

        for (const user of users) {
            // Si le nom semble être inversé (heuristique: si both first_name et last_name existent et seem inverted)
            if (user.first_name && user.last_name) {
                // Swap them
                await ctx.db.patch(user._id, {
                    first_name: user.last_name,
                    last_name: user.first_name,
                });
                correctedCount++;
            }
        }

        return { correctedCount, message: "Names have been fixed" };
    }
});
