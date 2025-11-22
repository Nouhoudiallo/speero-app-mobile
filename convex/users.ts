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
            first_name: identifier.familyName || "",
            last_name: identifier.givenName || "",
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