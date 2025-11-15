// src/scripts/seedData.ts
import 'dotenv/config';
import mongoose, { Types } from "mongoose";
import bcrypt from "bcrypt";

// Import models
import { User } from "../models/User";
import { Team } from "../models/Team";
import { Query } from "../models/Query";
import { SystemSettings } from '../models';
import { connectDB } from "../config/db";

const seedData = async () => {
  try {
    await connectDB();
    console.log("✅ MongoDB connected");

    // Clear existing data
    await User.deleteMany({});
    await Team.deleteMany({});
    await Query.deleteMany({});
    await SystemSettings.deleteMany({});
    console.log("🗑️ Cleared existing collections");

    // helper hash function
    const hashPassword = async (password: string) => {
      const salt = await bcrypt.genSalt(12);
      return bcrypt.hash(password, salt);
    };

    // -------------------------
    // 1️⃣ Create Teams (Using valid categories only)
    // -------------------------
    const supportTeam = await Team.create({
      name: 'Customer Support',
      description: 'Handles customer issues',
      assignedTags: ['billing', 'general', 'account', 'payment', 'refund'],
      assignedCategories: ['question', 'request', 'complaint', 'billing'],
      slaTarget: 120,
      isActive: true,
      teamLead: undefined
    });

    const techTeam = await Team.create({
      name: 'Tech Support',
      description: 'Handles technical bugs and issues',
      assignedTags: ['bug', 'technical', 'mobile', 'crash', 'login', 'authentication', 'feature'],
      assignedCategories: ['bug', 'technical', 'feature-request'],
      slaTarget: 90,
      isActive: true,
      teamLead: undefined
    });

    const salesTeam = await Team.create({
      name: 'Sales Team',
      description: 'Handles sales inquiries and demo requests',
      assignedTags: ['sales', 'pricing', 'demo', 'enterprise'],
      // Using existing valid categories only
      assignedCategories: ['question', 'request'],
      slaTarget: 60,
      isActive: true,
      teamLead: undefined
    });

    console.log("👥 Teams created");

    // -------------------------
    // 2️⃣ Create Users
    // -------------------------
    const adminUser = await User.create({
      email: 'admin@gmail.com',
      name: 'System Admin',
      password: await hashPassword('987321'),
      role: 'admin',
      isActive: true,
      permissions: ['all'],
      preferences: {
        notifications: { email: true, push: true, desktop: true },
        autoAssign: false,
        defaultView: 'list',
        itemsPerPage: 25
      }
    });

    const managerUser = await User.create({
      email: 'haman@gmail.com',
      name: 'Support Manager',
      password: await hashPassword('987321'),
      role: 'manager',
      isActive: true,
      team: supportTeam._id,
      permissions: ['manage_queries', 'view_analytics'],
      preferences: {
        notifications: { email: true, push: true, desktop: true },
        autoAssign: false,
        defaultView: 'list',
        itemsPerPage: 25
      }
    });

    const agent1 = await User.create({
      email: 'agent1@gmail.com',
      name: 'John Support',
      password: await hashPassword('987321'),
      role: 'agent',
      isActive: true,
      team: supportTeam._id,
      permissions: ['respond_queries'],
      preferences: {
        notifications: { email: true, push: true, desktop: true },
        autoAssign: true,
        defaultView: 'list',
        itemsPerPage: 20
      }
    });

    const agent2 = await User.create({
      email: 'agent2@gmail.com',
      name: 'Sarah Tech',
      password: await hashPassword('987321'),
      role: 'agent',
      isActive: true,
      team: techTeam._id,
      permissions: ['respond_queries'],
      preferences: {
        notifications: { email: true, push: true, desktop: true },
        autoAssign: true,
        defaultView: 'grid',
        itemsPerPage: 20
      }
    });

    const agent3 = await User.create({
      email: 'agent3@gmail.com',
      name: 'Mike Sales',
      password: await hashPassword('987321'),
      role: 'agent',
      isActive: true,
      team: salesTeam._id,
      permissions: ['respond_queries'],
      preferences: {
        notifications: { email: true, push: true, desktop: true },
        autoAssign: true,
        defaultView: 'list',
        itemsPerPage: 20
      }
    });

    console.log("👤 Users created");

    // Update teamLead fields
    supportTeam.teamLead = managerUser._id;
    techTeam.teamLead = agent2._id;
    salesTeam.teamLead = agent3._id;

    await supportTeam.save();
    await techTeam.save();
    await salesTeam.save();

    // -------------------------
    // 3️⃣ Create System Settings (COMPLETELY FIXED escalation rules)
    // -------------------------
    await SystemSettings.create({
      autoAssignment: {
        enabled: true,
        method: 'round-robin'
      },
      priorityRules: [
        {
          field: 'content',
          operator: 'contains',
          value: 'urgent',
          priority: 'urgent',
          score: 10
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'critical',
          priority: 'urgent',
          score: 10
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'billing',
          priority: 'high',
          score: 8
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'payment',
          priority: 'high',
          score: 8
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'login',
          priority: 'high',
          score: 8
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'bug',
          priority: 'medium',
          score: 6
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'feature',
          priority: 'low',
          score: 3
        }
      ],
      taggingRules: [
        {
          field: 'content',
          operator: 'contains',
          value: 'billing',
          tags: ['billing', 'payment']
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'login',
          tags: ['authentication', 'security']
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'mobile',
          tags: ['mobile', 'app']
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'bug',
          tags: ['bug', 'technical']
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'refund',
          tags: ['refund', 'billing']
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'pricing',
          tags: ['pricing', 'sales']
        },
        {
          field: 'content',
          operator: 'contains',
          value: 'demo',
          tags: ['demo', 'sales']
        }
      ],
      escalationRules: [
        {
          name: 'Support to Tech Escalation',
          condition: 'priority-based',
          priorityLevel: 'high',
          conditions: [
            {
              field: 'priority',
              operator: '==',
              value: 'high'
            },
            {
              field: 'team',
              operator: '==',
              value: supportTeam._id.toString()
            },
            {
              field: 'category',
              operator: '==',
              value: 'technical'
            }
          ],
          timeout: 60,
          targetTeam: techTeam._id.toString(),
          enabled: true,
          actions: ['escalate', 'notify'],
          notificationMessage: 'High priority technical issue escalated to Tech Support'
        },
        {
          name: 'Tech to Support Escalation',
          condition: 'priority-based',
          priorityLevel: 'urgent',
          conditions: [
            {
              field: 'priority',
              operator: '==',
              value: 'urgent'
            },
            {
              field: 'team',
              operator: '==',
              value: techTeam._id.toString()
            },
            {
              field: 'category',
              operator: '==',
              value: 'billing'
            }
          ],
          timeout: 30,
          targetTeam: supportTeam._id.toString(),
          enabled: true,
          actions: ['escalate', 'notify', 'reassign'],
          notificationMessage: 'Urgent billing issue escalated to Customer Support'
        },
        {
          name: 'Sales to Support Escalation',
          condition: 'priority-based',
          priorityLevel: 'high',
          conditions: [
            {
              field: 'priority',
              operator: '==',
              value: 'high'
            },
            {
              field: 'team',
              operator: '==',
              value: salesTeam._id.toString()
            }
          ],
          targetTeam: supportTeam._id.toString(),
          enabled: true,
          actions: ['escalate', 'notify'],
          notificationMessage: 'High priority customer issue escalated from Sales'
        },
        {
          name: 'Unassigned Urgent Escalation',
          condition: 'time-based',
          priorityLevel: 'urgent',
          conditions: [
            {
              field: 'priority',
              operator: '==',
              value: 'urgent'
            },
            {
              field: 'status',
              operator: '==',
              value: 'new'
            },
            {
              field: 'assignedTo',
              operator: '==',
              value: 'null' // ✅ FIXED: Use string 'null' instead of null
            }
          ],
          timeout: 15,
          targetTeam: supportTeam._id.toString(),
          enabled: true,
          actions: ['escalate', 'notify'],
          notificationMessage: 'Urgent query unassigned for too long'
        },
        {
          name: 'Stalled Query Escalation',
          condition: 'time-based',
          priorityLevel: 'high',
          conditions: [
            {
              field: 'status',
              operator: '==',
              value: 'in-progress'
            },
            {
              field: 'updatedAt',
              operator: '<=',
              value: new Date(Date.now() - 2 * 60 * 60 * 1000)
            }
          ],
          targetTeam: supportTeam._id.toString(),
          enabled: true,
          actions: ['escalate', 'notify'],
          notificationMessage: 'Query stalled in progress for too long'
        }
      ],
      sla: {
        urgent: 60,
        high: 240,
        medium: 480,
        low: 1440
      },
      businessHours: {
        timezone: 'UTC',
        startTime: '09:00',
        endTime: '17:00',
        days: [1, 2, 3, 4, 5] // Monday to Friday
      }
    });

    console.log("⚙️ System settings created");

    // -------------------------
    // 4️⃣ Create Sample Queries (Using valid categories only)
    // -------------------------
    const sampleQueries = [
      {
        source: 'email' as const,
        channel: 'support@company.com',
        content: 'I cannot login to my account. It says invalid credentials but I am sure my password is correct.',
        subject: 'Login Issues',
        sender: { name: 'Alice Johnson', email: 'alice@example.com' },
        status: 'new' as const,
        priority: 'high' as const,
        category: 'technical' as const,
        tags: ['login', 'authentication'],
        team: supportTeam._id,
        metadata: {
          wordCount: 25,
          hasAttachments: false,
          language: 'en',
          read: false,
          starred: false
        },
        history: []
      },

      {
        source: 'twitter' as const,
        channel: '@company_support',
        content: 'When will the new feature be released? I am excited to try it out!',
        sender: { name: 'Bob Smith', platformId: 'bobsmith123' },
        status: 'assigned' as const,
        priority: 'medium' as const,
        category: 'question' as const,
        tags: ['feature', 'release'],
        assignedTo: agent1._id,
        team: supportTeam._id,
        assignedAt: new Date(),
        metadata: {
          wordCount: 18,
          hasAttachments: false,
          language: 'en',
          read: true,
          starred: false
        },
        history: [
          {
            _id: new Types.ObjectId(),
            action: 'assigned',
            description: 'Query assigned to John Support',
            performedBy: managerUser._id,
            timestamp: new Date()
          }
        ]
      },

      {
        source: 'chat' as const,
        channel: 'Website Live Chat',
        content: 'I was charged twice for my subscription this month. Please refund the duplicate charge.',
        sender: { name: 'Carol Davis', email: 'carol@example.com' },
        status: 'in-progress' as const,
        priority: 'urgent' as const,
        category: 'billing' as const,
        assignedTo: agent1._id,
        team: supportTeam._id,
        assignedAt: new Date(),
        tags: ['billing', 'refund', 'duplicate'],
        metadata: {
          wordCount: 18,
          hasAttachments: false,
          language: 'en',
          read: true,
          starred: true
        },
        history: [
          {
            _id: new Types.ObjectId(),
            action: 'assigned',
            description: 'Assigned to John Support',
            performedBy: managerUser._id,
            timestamp: new Date()
          },
          {
            _id: new Types.ObjectId(),
            action: 'status-changed',
            description: 'Moved to in-progress',
            performedBy: agent1._id,
            timestamp: new Date()
          }
        ]
      },

      {
        source: 'email' as const,
        channel: 'sales@company.com',
        content: 'I am interested in your enterprise pricing and would like to schedule a demo.',
        subject: 'Enterprise Demo Request',
        sender: { name: 'David Wilson', email: 'david@enterprise.com' },
        status: 'new' as const,
        priority: 'medium' as const,
        category: 'request' as const,
        tags: ['sales', 'demo', 'enterprise'],
        team: salesTeam._id,
        metadata: {
          wordCount: 20,
          hasAttachments: false,
          language: 'en',
          read: false,
          starred: true
        },
        history: []
      },

      {
        source: 'facebook' as const,
        channel: 'Company Facebook Page',
        content: 'The mobile app keeps crashing when I try to upload photos. This is urgent as I need it for work!',
        sender: { name: 'Emma Roberts', platformId: 'emmarob' },
        status: 'new' as const,
        priority: 'high' as const,
        category: 'bug' as const,
        tags: ['mobile', 'crash', 'bug'],
        team: techTeam._id,
        metadata: {
          wordCount: 28,
          hasAttachments: false,
          language: 'en',
          read: false,
          starred: false
        },
        history: []
      },

      {
        source: 'email' as const,
        channel: 'billing@company.com',
        content: 'Can you explain the different pricing plans? I am confused about the features included in each tier.',
        subject: 'Pricing Information',
        sender: { name: 'Frank Miller', email: 'frank@example.com' },
        status: 'assigned' as const,
        priority: 'low' as const,
        category: 'question' as const,
        tags: ['pricing', 'billing'],
        assignedTo: agent3._id,
        team: salesTeam._id,
        assignedAt: new Date(),
        metadata: {
          wordCount: 22,
          hasAttachments: false,
          language: 'en',
          read: true,
          starred: false
        },
        history: [
          {
            _id: new Types.ObjectId(),
            action: 'assigned',
            description: 'Query assigned to Mike Sales',
            performedBy: managerUser._id,
            timestamp: new Date()
          }
        ]
      },

      {
        source: 'chat' as const,
        channel: 'Website Live Chat',
        content: 'I need to reset my password but the reset link is not working. Critical issue!',
        sender: { name: 'Grace Lee', email: 'grace@example.com' },
        status: 'in-progress' as const,
        priority: 'urgent' as const,
        category: 'technical' as const,
        assignedTo: agent2._id,
        team: techTeam._id,
        assignedAt: new Date(),
        tags: ['authentication', 'password', 'technical'],
        metadata: {
          wordCount: 19,
          hasAttachments: false,
          language: 'en',
          read: true,
          starred: true
        },
        history: [
          {
            _id: new Types.ObjectId(),
            action: 'assigned',
            description: 'Assigned to Sarah Tech',
            performedBy: managerUser._id,
            timestamp: new Date()
          },
          {
            _id: new Types.ObjectId(),
            action: 'status-changed',
            description: 'Moved to in-progress',
            performedBy: agent2._id,
            timestamp: new Date()
          }
        ]
      },

      {
        source: 'twitter' as const,
        channel: '@company_support',
        content: 'Love your product! When can we expect dark mode feature?',
        sender: { name: 'Henry Taylor', platformId: 'henryt' },
        status: 'closed' as const,
        priority: 'low' as const,
        category: 'feature-request' as const,
        tags: ['feature-request', 'enhancement'],
        assignedTo: agent2._id,
        team: techTeam._id,
        assignedAt: new Date(),
        resolvedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        metadata: {
          wordCount: 15,
          hasAttachments: false,
          language: 'en',
          read: true,
          starred: false
        },
        history: [
          {
            _id: new Types.ObjectId(),
            action: 'assigned',
            description: 'Assigned to Sarah Tech',
            performedBy: managerUser._id,
            timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000)
          },
          {
            _id: new Types.ObjectId(),
            action: 'status-changed',
            description: 'Moved to resolved',
            performedBy: agent2._id,
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
          },
          {
            _id: new Types.ObjectId(),
            action: 'status-changed',
            description: 'Moved to closed',
            performedBy: agent2._id,
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
          }
        ]
      }
    ];

    await Query.insertMany(sampleQueries);
    console.log("📩 Sample queries inserted");

    // -------------------------
    // 5️⃣ Done
    // -------------------------
    console.log("\n🎉 SEEDING COMPLETE!");
    console.log("=================================");
    console.log("📧 Login Credentials:");
    console.log("Admin   → email: admin@gmail.com / password: 987321");
    console.log("Manager → email: haman@gmail.com / password: 987321");
    console.log("Agent1  → email: agent1@gmail.com / password: 987321");
    console.log("Agent2  → email: agent2@gmail.com / password: 987321");
    console.log("Agent3  → email: agent3@gmail.com / password: 987321");
    console.log("=================================");
    console.log("👥 Teams: Customer Support, Tech Support, Sales Team");
    console.log("📊 Sample Data: 8 queries across different statuses and priorities");
    console.log("⚙️ System Settings: Auto-assignment, priority rules, tagging rules configured");

    process.exit(0);

  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
};

seedData();