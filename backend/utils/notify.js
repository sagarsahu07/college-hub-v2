const { Notification } = require('../models/index');

/**
 * Create a notification for a single user.
 * Fails silently (logs only) so notification errors never break the main request.
 */
async function notify({ user, type, title, message, link, relatedResource }) {
  try {
    await Notification.create({ user, type, title, message, link, relatedResource });
  } catch (err) {
    console.error('Notification creation failed:', err.message);
  }
}

/**
 * Create the same notification for many users at once (e.g. all students in a branch).
 */
async function notifyMany(userIds, { type, title, message, link, relatedResource }) {
  if (!userIds || userIds.length === 0) return;
  try {
    const docs = userIds.map((user) => ({ user, type, title, message, link, relatedResource }));
    await Notification.insertMany(docs, { ordered: false });
  } catch (err) {
    console.error('Bulk notification creation failed:', err.message);
  }
}

module.exports = { notify, notifyMany };
