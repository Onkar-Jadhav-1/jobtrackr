import { ACTIVE_STATUSES, STATUSES } from '../constants.js';
import JobApplication from '../models/JobApplication.js';
import AppError from '../utils/AppError.js';

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  company: { company: 1, createdAt: -1 },
  updated: { updatedAt: -1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Date-only fields are stored as midnight UTC, so "today" is compared in UTC too.
const startOfToday = () => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

export async function listApplications(userId, { search, status, followUp, sort, page, limit }) {
  const filter = { user: userId };
  if (status) filter.status = status;
  if (followUp === 'overdue') {
    filter.followUpOn = { $lt: startOfToday() };
    if (!status) filter.status = { $in: ACTIVE_STATUSES };
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }, { location: pattern }];
  }

  const [items, total] = await Promise.all([
    JobApplication.find(filter)
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-__v -statusHistory')
      .lean(),
    JobApplication.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getApplication(userId, id) {
  // Filtering by user as well as id means one user can never read another's data.
  const application = await JobApplication.findOne({ _id: id, user: userId });
  if (!application) throw new AppError(404, 'Application not found');
  return application;
}

export function createApplication(userId, data) {
  const status = data.status ?? 'applied';
  return JobApplication.create({
    ...data,
    status,
    user: userId,
    statusHistory: [{ status }],
  });
}

export async function updateApplication(userId, id, data) {
  const application = await getApplication(userId, id);
  if (data.status && data.status !== application.status) {
    application.statusHistory.push({ status: data.status });
  }
  application.set(data);
  await application.save();
  return application;
}

export async function deleteApplication(userId, id) {
  const deleted = await JobApplication.findOneAndDelete({ _id: id, user: userId });
  if (!deleted) throw new AppError(404, 'Application not found');
}

export async function getStats(userId) {
  const today = startOfToday();
  const inTwoWeeks = new Date(today);
  inTwoWeeks.setUTCDate(inTwoWeeks.getUTCDate() + 14);

  const [statusCounts, upcomingFollowUps, overdueFollowUps] = await Promise.all([
    JobApplication.aggregate([{ $match: { user: userId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    JobApplication.find({
      user: userId,
      status: { $in: ACTIVE_STATUSES },
      followUpOn: { $gte: today, $lte: inTwoWeeks },
    })
      .sort({ followUpOn: 1 })
      .limit(5)
      .select('company role status followUpOn')
      .lean(),
    JobApplication.countDocuments({ user: userId, status: { $in: ACTIVE_STATUSES }, followUpOn: { $lt: today } }),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of statusCounts) byStatus[_id] = count;

  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
  const submitted = total - byStatus.wishlist;
  const interviewRate = submitted ? Math.round(((byStatus.interview + byStatus.offer) / submitted) * 100) : 0;

  return { total, byStatus, interviewRate, upcomingFollowUps, overdueFollowUps };
}
