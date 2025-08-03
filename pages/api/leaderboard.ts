// pages/api/leaderboard.ts
import { adminDb } from '@/lib/firebase-admin';
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  try {
    const usersRef = adminDb.collection('users');
    const snapshot = await usersRef.orderBy('totalPoints', 'desc').get();

    const leaderboard = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name,
        totalPoints: data.totalPoints || 0, // Ensure totalPoints is a number, default to 0
      };
    });

    return res.status(200).json(leaderboard);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return res.status(500).json({ message: 'Internal Server Error', error: error });
  }
}