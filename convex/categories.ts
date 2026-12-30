import { internalMutation, query } from "./_generated/server";

interface Category {
    name: string;
    desciption: string;
    icon: string;
    color: string;
    isActive: boolean;
}

// Interne : à lancer depuis le tableau de bord Convex ou avec
// `npx convex run categories:createCategories`.
export const createCategories = internalMutation({
    args:{},
    handler: async (ctx) => {
        const cats:Category[] = [
            {
                name: "Embouteillage",
                desciption: "Bouchons de circulation ou ralentissements importants.",
                icon: "🚗",
                color: "#EF4444",
                isActive: true
            },
            {
                name: "Accident",
                desciption: "Accident de la route impliquant un ou plusieurs véhicules.",

                icon: "⚠️",
                color: "#F59E0B",
                isActive: true
            },
            {
                name: "Travaux Routiers",
                desciption: "Travaux de construction ou de maintenance sur la route.",
                icon: "🚧",
                color: "#F97316",
                isActive: true
            },
            {
                name: "Route fermée",
                desciption: "Fermeture temporaire ou permanente d'une route.",
                icon: "🚫",
                color: "#DC2626",
                isActive: true
            },
            {
                name: "Manifestation",
                desciption: "Manifestation publique affectant la circulation.",
                icon: "👥",
                color: "#8B5CF6",
                isActive: true
            },
            {
                name: "Véhicule en panne",
                desciption: "Véhicule immobilisé sur la route en raison d'une panne mécanique.",
                icon: "🔧",
                color: "#6B7280",
                isActive: true
            },
            {
                name: "Nids de poule",
                desciption: "Présence de nids de poule ou de déformations importantes sur la chaussée.",
                icon: "🕳️",
                color: "#92400E",
                isActive: true
            },
            {
                name: "Feux défaillants",
                desciption: "Feux de signalisation ne fonctionnant pas correctement.",
                icon: "🚦",
                color: "#DC2626",
                isActive: true
            },
            {
                name: "Contrôle de police",
                desciption: "Présence d'un contrôle de police ou d'un barrage routier.",
                icon: "👮",
                color: "#1E40AF",
                isActive: true
            },
            {
                name: "Intempéries",
                desciption: "Conditions météorologiques défavorables affectant la circulation.",
                icon: "🌧️",
                color: "#0F766E",
                isActive: true
            },
        ]

        for(const cat of cats){
            const existing = await ctx.db.query("report_categories")
                .withIndex("by_name", (q) => q.eq("name", cat.name))
                .first();
            if (existing) continue;

            await ctx.db.insert("report_categories", {
                name: cat.name,
                description: cat.desciption,
                icon: cat.icon,
                color: cat.color,
                is_active: cat.isActive,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            })
        }

        return { success: true };
    }
})

export const getCategories = query({
    args:{},
    handler: async (ctx) => {
        const categories = await ctx.db.query("report_categories").collect()

        return categories.map(cat => {
            return {
            label: `${cat.icon} ${cat.name}`,
            value: cat._id,
            description: cat.description,
            }
        })
    }
})