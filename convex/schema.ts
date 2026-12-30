import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    email: v.string(),
    first_name: v.optional(v.string()),
    last_name: v.optional(v.string()),
    image_url: v.optional(v.string()),
    phone_number: v.optional(v.string()),
    username: v.optional(v.string()),
    points: v.optional(v.number()), // défaut: 0
    level: v.optional(v.number()), // défaut: 1
    experience: v.optional(v.number()), // défaut: 0
    date_of_birth: v.optional(v.string()),
    gender: v.optional(v.string()),
    city: v.optional(v.string()),
    country: v.optional(v.string()),
    created_at: v.string(), // ISO date
    updated_at: v.string(),
    device_id: v.optional(v.string()),
    platform: v.optional(v.union(v.literal("ios"), v.literal("android"))),
    has_completed_onboarding: v.optional(v.boolean()), // défaut: false
    tokenIdentifier: v.string(),
  }).index("by_email", ["email"]).index("by_token", ["tokenIdentifier"]),

  report_categories: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
    color: v.optional(v.string()), // défaut: "#3B82F6"
    is_active: v.optional(v.boolean()), // défaut: true
    created_at: v.string(),
    updated_at: v.string(),
  }).index("by_name", ["name"]),

  reports: defineTable({
    user_id: v.id('users'), // réf vers users.id
    title: v.string(),
    description: v.string(),
    category_id: v.string(), // réf vers report_categories.id
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    location_address: v.optional(v.string()),
    images: v.optional(v.array(v.string())), // stockage multiple d’URLs
    severity: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    ), // défaut: "medium"
    status: v.union(
      v.literal("pending"),
      v.literal("in_progress"),
      v.literal("resolved"),
      v.literal("rejected")
    ), // défaut: "pending"
    created_at: v.string(),
    updated_at: v.string(),
    platform: v.optional(v.union(v.literal("ios"), v.literal("android"))),
  })
    .index("by_user", ["user_id"])
    .index("by_category", ["category_id"]),

  report_confirmations: defineTable({
    report_id: v.string(), // réf vers reports.id
    user_id: v.string(), // réf vers users.id
    confirmed_at: v.string(),
    device_id: v.optional(v.string()),
    platform: v.optional(v.union(v.literal("ios"), v.literal("android"))),
    created_at: v.string(),
  })
    .index("by_report", ["report_id"])
    .index("by_user", ["user_id"]),

  user_stats: defineTable({
    user_id: v.string(), // réf vers users.id
    total_reports: v.optional(v.number()), // défaut: 0
    total_confirmations: v.optional(v.number()), // défaut: 0
    recent_reports: v.optional(v.number()), // défaut: 0
    rank_position: v.optional(v.number()), // défaut: 1
    user_level: v.optional(v.number()), // défaut: 1
    badges: v.optional(v.array(v.any())), // équivaut à jsonb '[]'
    points: v.optional(v.number()), // défaut: 0
    streak_days: v.optional(v.number()), // défaut: 0
    last_activity_date: v.optional(v.string()),
    created_at: v.string(),
    updated_at: v.string(),
  }).index("by_user_id", ["user_id"]),

  // Appareils qui reçoivent les notifications push
  push_devices: defineTable({
    user_id: v.id("users"),
    fid: v.string(), // identifiant Firebase (FID) de l'appareil
    platform: v.union(v.literal("ios"), v.literal("android")),
    updated_at: v.number(),
  })
    .index("by_fid", ["fid"])
    .index("by_user", ["user_id"]),
});
