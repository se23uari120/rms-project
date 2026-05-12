import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class LeetCodeService {
  private baseUrl = 'https://leetcode.com/graphql';

  constructor(private prisma: PrismaService) {}

  async fetchUserProfile(username: string) {
    try {
      const query = `
        query {
          matchedUser(username: "${username}") {
            username
            profile {
              realName
              userAvatar
              countryName
            }
            submitStats {
              acSubmissionNum {
                difficulty
                count
                submissions
              }
              totalSubmissionNum {
                difficulty
                count
                submissions
              }
            }
          }
        }
      `;

      const response = await axios.post(this.baseUrl, { query }, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.data.errors) {
        throw new Error(`LeetCode API Error: ${response.data.errors[0].message}`);
      }

      return response.data.data.matchedUser;
    } catch (error) {
      throw new Error(`Failed to fetch LeetCode profile: ${error.message}`);
    }
  }

  async fetchUserStats(username: string) {
    try {
      const profile = await this.fetchUserProfile(username);

      const stats = {
        username: profile.username,
        name: profile.profile.realName,
        avatar: profile.profile.userAvatar,
        country: profile.profile.countryName,
        submissions: {
          easy: profile.submitStats.acSubmissionNum.find((s: any) => s.difficulty === 'Easy'),
          medium: profile.submitStats.acSubmissionNum.find((s: any) => s.difficulty === 'Medium'),
          hard: profile.submitStats.acSubmissionNum.find((s: any) => s.difficulty === 'Hard'),
        },
        totalProblems: profile.submitStats.acSubmissionNum.reduce((sum: number, s: any) => sum + s.count, 0),
      };

      return stats;
    } catch (error) {
      throw new Error(`Failed to fetch LeetCode stats: ${error.message}`);
    }
  }

  async syncCandidateProfile(candidateId: string, username: string) {
    try {
      const stats = await this.fetchUserStats(username);

      return this.prisma.candidateProfile.upsert({
        where: { candidateId },
        update: {
          leetcodeUsername: username,
          leetcodeUrl: `https://leetcode.com/${username}`,
          leetcodeStats: stats,
        },
        create: {
          candidateId,
          leetcodeUsername: username,
          leetcodeUrl: `https://leetcode.com/${username}`,
          leetcodeStats: stats,
        },
      });
    } catch (error) {
      throw new Error(`Failed to sync LeetCode profile: ${error.message}`);
    }
  }
}
