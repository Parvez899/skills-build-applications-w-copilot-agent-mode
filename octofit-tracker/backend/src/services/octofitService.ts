import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Activity input is required'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw Object.assign(new Error('A valid userId, teamId, type, and positive minutes are required'), { status: 400 });
  }

  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw Object.assign(new Error('Activity references must be valid IDs'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 404 });
  }

  return Activity.create({
    user: new mongoose.Types.ObjectId(userId),
    team: new mongoose.Types.ObjectId(teamId),
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Team input is required'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
  ) {
    throw Object.assign(new Error('A valid team name and mascot are required'), { status: 400 });
  }

  if (!Array.isArray(members)) {
    throw Object.assign(new Error('Team members must be an array of user IDs'), { status: 400 });
  }

  if (members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
    throw Object.assign(new Error('Team member IDs must be valid'), { status: 400 });
  }

  const memberIds = members as string[];
  if (memberIds.length > 0) {
    const existingMembers = await User.find({
      _id: { $in: memberIds },
    }).select('_id').lean();
    if (existingMembers.length !== new Set(memberIds).size) {
      throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
    }
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds.map((memberId) => new mongoose.Types.ObjectId(memberId)),
  });
}

export async function getLeaderboard() {
  const activities = await Activity.find().select('team points').lean();
  const totalPointsByTeam = new Map<string, number>();

  for (const activity of activities) {
    const teamId = activity.team.toString();
    totalPointsByTeam.set(teamId, (totalPointsByTeam.get(teamId) ?? 0) + activity.points);
  }

  if (totalPointsByTeam.size === 0) {
    return [];
  }

  const teams = await Team.find({
    _id: { $in: [...totalPointsByTeam.keys()] },
  }).select('_id name').lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return [...totalPointsByTeam.entries()]
    .map(([teamId, totalPoints]) => ({
      teamName: teamNames.get(teamId),
      totalPoints,
    }))
    .filter((entry): entry is { teamName: string; totalPoints: number } => Boolean(entry.teamName))
    .sort((left, right) =>
      right.totalPoints - left.totalPoints
      || left.teamName.localeCompare(right.teamName),
    )
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User was not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .select('type')
    .lean();

  const activityFocus = recentActivity?.type.toLowerCase() === 'run'
    ? 'endurance'
    : recentActivity?.type.toLowerCase() === 'strength'
      ? 'strength'
      : recentActivity?.type.toLowerCase() === 'walk'
        ? 'mobility'
        : null;
  const focus = activityFocus ?? user.fitnessGoal;

  const workouts = await Workout.find(
    focus ? { focus } : {},
  ).lean();

  if (workouts.length === 0) {
    return [];
  }

  const reason = recentActivity
    ? `Recommended for your recent ${recentActivity.type} activity and ${focus} goal`
    : `Recommended to support your ${focus} goal`;

  return workouts.map((workout) => ({
    ...workout,
    reason,
  }));
}

export { User };
