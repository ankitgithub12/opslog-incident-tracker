/**
 * Replaces everything in the database with demo data. For local development only.
 * Run with: npm run seed
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { STATUSES } from './constants.js';
import { Incident } from './models/Incident.js';
import { Notification } from './models/Notification.js';
import { Rota } from './models/Rota.js';
import { Service } from './models/Service.js';
import { ShiftChange } from './models/ShiftChange.js';
import { User } from './models/User.js';

const DEMO_PASSWORD = 'opslog-demo';
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const USERS = [
  { name: 'Asha Rao', email: 'admin@opslog.test', role: 'admin' },
  { name: 'Vikram Shah', email: 'vikram@opslog.test', role: 'engineer' },
  { name: 'Meera Nair', email: 'meera@opslog.test', role: 'engineer' },
];

const SERVICES = [
  { name: 'Payments API', description: 'Takes card and UPI payments' },
  { name: 'Customer website', description: 'The public storefront' },
  { name: 'Login service', description: 'Accounts, passwords and sessions' },
  { name: 'Email delivery', description: 'Receipts and password resets' },
];

// `user` and `assignee` are positions in USERS, and `service` is a position in SERVICES.
const INCIDENTS = [
  { service: 0, severity: 'SEV1', status: 'investigating', daysAgo: 0.05, user: 1, assignee: 2, title: 'Card payments failing at checkout', description: 'About one in three card payments fails with a gateway timeout.', comment: 'The payment provider confirms slow responses in Mumbai.' },
  { service: 1, severity: 'SEV2', status: 'open', daysAgo: 0.1, user: 2, title: 'Product pages load slowly', description: 'Product pages take over 8 seconds to load on mobile.' },
  { service: 3, severity: 'SEV3', status: 'open', daysAgo: 0.4, user: 1, title: 'Receipts arrive an hour late', description: 'The email queue is backed up and receipts are delayed.' },
  { service: 2, severity: 'SEV2', status: 'investigating', daysAgo: 1, user: 0, assignee: 1, title: 'Users logged out at random', description: 'Several customers report being logged out while shopping.', comment: 'It only affects one of the three servers.' },
  { service: 1, severity: 'SEV4', status: 'open', daysAgo: 1.5, user: 2, title: 'Footer links point to old pages', description: 'Two links in the footer lead to a page that no longer exists.' },
  { service: 0, severity: 'SEV1', status: 'resolved', daysAgo: 2, minutes: 48, user: 1, assignee: 1, title: 'All UPI payments rejected', description: 'Every UPI payment has been rejected since 09:10.', rootCause: 'The signing certificate expired. Renewed it and added an expiry alert.' },
  { service: 2, severity: 'SEV2', status: 'resolved', daysAgo: 3, minutes: 95, user: 2, assignee: 2, title: 'Password reset links do not work', description: 'Reset links show an error as soon as they are opened.', rootCause: 'A config change shortened link expiry to zero minutes. Reverted it.' },
  { service: 1, severity: 'SEV3', status: 'closed', daysAgo: 4, minutes: 210, user: 0, assignee: 1, title: 'Search returns no results', description: 'Searching for any product shows an empty page.', rootCause: 'The search index was not rebuilt after the last release.' },
  { service: 0, severity: 'SEV2', status: 'closed', daysAgo: 6, minutes: 130, user: 1, assignee: 2, title: 'Refunds processed twice', description: 'Eleven customers received the same refund two times.', rootCause: 'A retry ran without checking whether the first refund succeeded.', comment: 'Finance has the list of affected customers.' },
  { service: 1, severity: 'SEV1', status: 'closed', daysAgo: 8, minutes: 35, user: 2, assignee: 1, title: 'Website down after release', description: 'Every page returns a 500 error since the 14:00 release.', rootCause: 'A required setting was missing in production. Added a startup check.' },
  { service: 3, severity: 'SEV4', status: 'closed', daysAgo: 9, minutes: 400, user: 0, assignee: 2, title: 'Wrong logo in emails', description: 'Order emails still show the logo from last year.', rootCause: 'The email template used a copied image instead of the shared one.' },
  { service: 0, severity: 'SEV3', status: 'closed', daysAgo: 11, minutes: 160, user: 1, assignee: 1, title: 'Payment page slow at midnight', description: 'Payments take 20 seconds between 00:00 and 00:30.', rootCause: 'A nightly report locked the orders table. Moved it to a replica.' },
  { service: 2, severity: 'SEV1', status: 'closed', daysAgo: 13, minutes: 62, user: 2, assignee: 2, title: 'Nobody can log in', description: 'All login attempts fail with an unknown error.', rootCause: 'The database ran out of connections. Raised the limit and fixed a leak.' },
  { service: 1, severity: 'SEV3', status: 'closed', daysAgo: 16, minutes: 180, user: 0, assignee: 1, title: 'Images missing on category pages', description: 'Category pages show blank boxes in place of images.', rootCause: 'The image store permissions were changed by mistake. Restored them.' },
  { service: 0, severity: 'SEV2', status: 'closed', daysAgo: 20, minutes: 75, user: 1, assignee: 2, title: 'Discount codes not applied', description: 'Valid discount codes are accepted but the price stays the same.', rootCause: 'A rounding change set small discounts to zero. Fixed and tested.' },
  { service: 3, severity: 'SEV2', status: 'closed', daysAgo: 36, minutes: 140, user: 2, assignee: 1, title: 'Welcome emails sent twice', description: 'New customers receive two copies of the welcome email.', rootCause: 'Two workers picked up the same job. Added a lock.' },
  { service: 2, severity: 'SEV3', status: 'closed', daysAgo: 42, minutes: 200, user: 0, assignee: 2, title: 'Login page slow on phones', description: 'The login page takes 12 seconds to load on slow connections.', rootCause: 'An uncompressed image was added to the page. Replaced it.' },
  { service: 1, severity: 'SEV2', status: 'closed', daysAgo: 49, minutes: 170, user: 1, assignee: 1, title: 'Basket empties on refresh', description: 'Items disappear from the basket when the page is refreshed.', rootCause: 'The basket cookie expired at once. Corrected its lifetime.' },
];

function buildIncident(details, users, services) {
  const createdAt = new Date(Date.now() - details.daysAgo * DAY);
  const after = (minutes) => new Date(createdAt.getTime() + minutes * MINUTE);
  const reporter = users[details.user];
  const assignee = users[details.assignee];
  const reached = (status) => STATUSES.indexOf(details.status) >= STATUSES.indexOf(status);

  const timeline = [{ type: 'created', actor: reporter.id, at: createdAt }];
  const add = (minutes, entry) => timeline.push({ actor: assignee.id, at: after(minutes), ...entry });

  if (assignee) add(4, { type: 'assigned', to: assignee.name });
  if (reached('investigating')) add(6, { type: 'status_changed', from: 'open', to: 'investigating' });
  if (details.comment) add(20, { type: 'comment', message: details.comment });
  if (reached('resolved')) {
    add(details.minutes, { type: 'status_changed', from: 'investigating', to: 'resolved' });
  }
  if (reached('closed')) {
    add(details.minutes + 60, { type: 'status_changed', from: 'resolved', to: 'closed' });
  }

  return {
    title: details.title,
    description: details.description,
    severity: details.severity,
    status: details.status,
    service: services[details.service].id,
    reportedBy: reporter.id,
    assignee: assignee?.id ?? null,
    rootCause: details.rootCause ?? null,
    resolvedAt: reached('resolved') ? after(details.minutes) : null,
    timeline,
    createdAt,
  };
}

/** The notifications a recent incident would have caused, following the rules in notificationService. */
function buildNotifications({ id, severity, reportedBy, assignee, timeline }, users) {
  return timeline.flatMap(({ type, actor, to, at }) => {
    const everyone = users.map((user) => user._id);
    const recipients = { created: severity === 'SEV1' ? everyone : [], assigned: [assignee] }[type] ?? [
      reportedBy,
      assignee,
    ];
    return recipients
      .filter((recipient) => recipient && !recipient.equals(actor))
      .map((recipient) => ({
        recipient,
        type: type === 'created' ? 'reported' : type,
        actor,
        incident: id,
        status: type === 'status_changed' ? to : undefined,
        read: Date.now() - at > 2 * DAY,
        createdAt: at,
      }));
  });
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The seed script deletes all data, so it will not run in production.');
  }

  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([User, Service, Incident, Notification, Rota, ShiftChange].map((model) => model.deleteMany({})));

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = await User.create(USERS.map((user) => ({ ...user, passwordHash })));
  const services = await Service.create(SERVICES);
  const incidents = await Incident.create(INCIDENTS.map((details) => buildIncident(details, users, services)));
  // MongoDB deletes notifications after 30 days, so older ones aren't worth adding.
  const recent = incidents.filter(({ createdAt }) => Date.now() - createdAt < 25 * DAY);
  await Notification.create(recent.flatMap((incident) => buildNotifications(incident, users)));

  console.log(`Added ${users.length} users, ${services.length} services and ${INCIDENTS.length} incidents.`);
  console.log('Demo logins are listed in README.md.');
}

try {
  await seed();
} catch (err) {
  console.error(`Seeding failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
