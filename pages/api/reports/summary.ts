// pages/api/reports/summary.ts
import { adminDb } from '@/lib/firebase-admin';
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  // TODO: Add role-based authentication to ensure only tutors can access this route
  // For now, it's open for development, but it should be protected similar to other tutor routes.

  try {
    const [usersSnapshot, challengesSnapshot, submissionsSnapshot] = await Promise.all([
      adminDb.collection('users').count().get(),
      adminDb.collection('challenges').count().get(),
      adminDb.collection('submissions').count().get(),
    ]);

    const summary = {
      totalUsers: usersSnapshot.data().count,
      totalChallenges: challengesSnapshot.data().count,
      totalSubmissions: submissionsSnapshot.data().count,
    };

    return res.status(200).json(summary);
  } catch (error) {
    console.error('Error fetching reports summary:', error);
    return res.status(500).json({ message: 'Internal Server Error', error: error });
  }
}