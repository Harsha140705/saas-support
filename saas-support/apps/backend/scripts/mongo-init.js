// MongoDB initialization script — creates the admin user and database
// Used by docker-compose to initialize the MongoDB service on first run.

db = db.getSiblingDB('saas_support');

db.createCollection('tenants');
db.createCollection('users');
db.createCollection('tickets');
db.createCollection('comments');
db.createCollection('ticket_events');
db.createCollection('notifications');
db.createCollection('sla_policies');
db.createCollection('teams');
db.createCollection('webhook_endpoints');
db.createCollection('webhook_deliveries');

// ── Indexes ───────────────────────────────────────────────────────────────────

// Tenants
db.tenants.createIndex({ slug: 1 }, { unique: true });
db.tenants.createIndex({ status: 1 });

// Users
db.users.createIndex({ tenant_id: 1, email: 1 }, { unique: true });
db.users.createIndex({ tenant_id: 1, role: 1 });
db.users.createIndex({ tenant_id: 1, status: 1 });

// Tickets — with text search
db.tickets.createIndex({ tenant_id: 1, number: 1 }, { unique: true });
db.tickets.createIndex({ tenant_id: 1, status: 1 });
db.tickets.createIndex({ tenant_id: 1, priority: 1 });
db.tickets.createIndex({ tenant_id: 1, assignee_id: 1 });
db.tickets.createIndex({ tenant_id: 1, created_at: -1 });
db.tickets.createIndex({ tenant_id: 1, "sla.resolution_due_at": 1 });
db.tickets.createIndex(
  { subject: "text", description_plain: "text", tags: "text" },
  { name: "tickets_text_search" }
);

// Comments
db.comments.createIndex({ ticket_id: 1, created_at: 1 });

// Notifications
db.notifications.createIndex({ tenant_id: 1, user_id: 1, created_at: -1 });
db.notifications.createIndex({ tenant_id: 1, user_id: 1, is_read: 1 });

// SLA Policies
db.sla_policies.createIndex({ tenant_id: 1, priority: 1 });
db.sla_policies.createIndex({ tenant_id: 1, is_default: 1 });

// Webhooks
db.webhook_deliveries.createIndex({ webhook_id: 1, delivered_at: -1 });

print('MongoDB initialized successfully for saas_support database.');
