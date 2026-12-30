import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import {
    awardBeingConfirmed,
    awardConfirmation,
    awardReportCreation,
    revokeReportCreation,
} from "./gamification";
import { getCurrentUser, requireCurrentUser } from "./model/auth";

// Confirmations requises pour marquer un rapport comme résolu
const CONFIRMATIONS_THRESHOLD = 3;

// Limite anti-abus : signalements publiés par utilisateur et par heure
const MAX_REPORTS_PER_HOUR = 10;

const MAX_ROUTE_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 500;

// Catégorie proposée par l'application quand le serveur ne l'a pas
const BUILT_IN_CATEGORY = "inondation";

const invalid = (message: string) =>
    new ConvexError({ code: "INVALID_REPORT", message });

const parseCoordinate = (value: string, max: number): number => {
    const parsed = value.trim() === "" ? NaN : Number(value);
    if (!Number.isFinite(parsed) || Math.abs(parsed) > max) {
        throw invalid("Position invalide.");
    }
    return parsed;
};

export const CreactReport = mutation({
    args: {
        route: v.string(),
        description: v.string(),
        category_id: v.string(),
        severity: v.union(
            v.literal("low"),
            v.literal("medium"),
            v.literal("high")
        ),
        lat: v.string(),
        lng: v.string()
    },
    handler: async (ctx, args) => {
        const user = await requireCurrentUser(ctx);

        const route = args.route.trim();
        const description = args.description.trim();
        if (!route || route.length > MAX_ROUTE_LENGTH) {
            throw invalid("Route invalide.");
        }
        if (description.length > MAX_DESCRIPTION_LENGTH) {
            throw invalid("Description trop longue.");
        }
        const latitude = parseCoordinate(args.lat, 90);
        const longitude = parseCoordinate(args.lng, 180);

        if (args.category_id !== BUILT_IN_CATEGORY) {
            const categoryId = ctx.db.normalizeId("report_categories", args.category_id);
            if (!categoryId || !(await ctx.db.get(categoryId))) {
                throw invalid("Catégorie inconnue.");
            }
        }

        const oneHourAgo = Date.now() - 60 * 60 * 1000;
        const recent = await ctx.db.query("reports")
            .withIndex("by_user", (q) =>
                q.eq("user_id", user._id).gt("_creationTime", oneHourAgo)
            )
            .take(MAX_REPORTS_PER_HOUR);
        if (recent.length >= MAX_REPORTS_PER_HOUR) {
            throw new ConvexError({
                code: "RATE_LIMITED",
                message: "Trop de signalements en peu de temps. Réessayez plus tard.",
            });
        }

        const now = new Date().toISOString();
        const newReport = await ctx.db.insert("reports", {
            user_id: user._id,
            title: route,
            description,
            category_id: args.category_id,
            latitude,
            longitude,
            severity: args.severity,
            status: "pending",
            created_at: now,
            updated_at: now
        });

        await awardReportCreation(ctx, user._id);

        // Après l'enregistrement : un échec d'envoi n'annule pas le signalement
        await ctx.scheduler.runAfter(0, internal.notifications.notifyNewReport, {
            report_id: newReport,
            cursor: null,
        });

        return newReport;
    }
})

// Liste publique : ne jamais y ajouter l'auteur (identifiant, nom, e-mail).
export const GetAllReportsWithCounts = query({
    args: {},
    handler: async (ctx) => {
        const reports = await ctx.db.query("reports").collect();

        return await Promise.all(
            reports.map(async (report) => {
                const confirmations = await ctx.db.query("report_confirmations")
                    .withIndex("by_report", (q) => q.eq("report_id", report._id))
                    .collect();

                return {
                    _id: report._id,
                    _creationTime: report._creationTime,
                    title: report.title,
                    description: report.description,
                    category_id: report.category_id,
                    latitude: report.latitude,
                    longitude: report.longitude,
                    location_address: report.location_address,
                    images: report.images,
                    severity: report.severity,
                    status: report.status,
                    created_at: report.created_at,
                    updated_at: report.updated_at,
                    confirmationCount: confirmations.length,
                };
            })
        );
    }
})

export const GetReportsByUser = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireCurrentUser(ctx);
        return await ctx.db.query("reports").withIndex("by_user", (q) =>
            q.eq("user_id", user._id)
        ).collect();
    }
})

export const DeleteReport = mutation({
    args: {
        report_id: v.id("reports")
    },
    handler: async (ctx, { report_id }) => {
        const user = await requireCurrentUser(ctx);

        const report = await ctx.db.get(report_id);
        if (!report) {
            return null;
        }
        if (report.user_id !== user._id) {
            throw new ConvexError({
                code: "FORBIDDEN",
                message: "Vous ne pouvez supprimer que vos signalements.",
            });
        }

        const confirmations = await ctx.db.query("report_confirmations")
            .withIndex("by_report", (q) => q.eq("report_id", report_id))
            .collect();
        for (const confirmation of confirmations) {
            await ctx.db.delete(confirmation._id);
        }

        await ctx.db.delete(report_id);
        await revokeReportCreation(ctx, user._id);
        return null;
    }
})

export const ConfirmReport = mutation({
    args: {
        report_id: v.id("reports")
    },
    handler: async (ctx, { report_id }) => {
        const user = await requireCurrentUser(ctx);

        const report = await ctx.db.get(report_id);
        if (!report) {
            throw new ConvexError({
                code: "REPORT_NOT_FOUND",
                message: "Ce signalement n'existe plus.",
            });
        }
        if (report.user_id === user._id) {
            throw new ConvexError({
                code: "OWN_REPORT",
                message: "Vous ne pouvez pas confirmer votre propre signalement.",
            });
        }

        const confirmations = await ctx.db.query("report_confirmations")
            .withIndex("by_report", (q) => q.eq("report_id", report_id))
            .collect();
        if (confirmations.some((c) => c.user_id === user._id)) {
            throw new ConvexError({
                code: "ALREADY_CONFIRMED",
                message: "Vous avez déjà confirmé ce signalement.",
            });
        }

        const now = new Date().toISOString();
        const confirmation = await ctx.db.insert("report_confirmations", {
            report_id,
            user_id: user._id,
            confirmed_at: now,
            created_at: now
        });

        await awardConfirmation(ctx, user._id);
        // L'auteur a pu supprimer son compte entre-temps
        if (await ctx.db.get(report.user_id)) {
            await awardBeingConfirmed(ctx, report.user_id);
        }

        if (
            confirmations.length + 1 >= CONFIRMATIONS_THRESHOLD &&
            report.status !== "resolved"
        ) {
            await ctx.db.patch(report_id, { status: "resolved", updated_at: now });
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
            .withIndex("by_report", (q) => q.eq("report_id", report_id))
            .collect();
        return confirmations.length;
    }
})

export const HasUserConfirmedReport = query({
    args: {
        report_id: v.id("reports")
    },
    handler: async (ctx, { report_id }) => {
        const user = await getCurrentUser(ctx);
        if (!user) {
            return false;
        }

        const confirmation = await ctx.db.query("report_confirmations")
            .withIndex("by_report", (q) => q.eq("report_id", report_id))
            .filter((q) => q.eq(q.field("user_id"), user._id))
            .first();

        return confirmation !== null;
    }
})
