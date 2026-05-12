import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class GitHubService {
  private apiKey: string;
  private baseUrl = 'https://api.github.com';

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    this.apiKey = this.configService.get('GITHUB_API_KEY');
  }

  async fetchUserProfile(username: string) {
    try {
      const response = await axios.get(`${this.baseUrl}/users/${username}`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      return {
        username: response.data.login,
        name: response.data.name,
        bio: response.data.bio,
        location: response.data.location,
        followers: response.data.followers,
        following: response.data.following,
        publicRepos: response.data.public_repos,
        profileUrl: response.data.html_url,
        avatarUrl: response.data.avatar_url,
      };
    } catch (error) {
      throw new Error(`Failed to fetch GitHub profile: ${error.message}`);
    }
  }

  async fetchUserRepositories(username: string) {
    try {
      const response = await axios.get(`${this.baseUrl}/users/${username}/repos`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: 'application/vnd.github.v3+json',
        },
        params: {
          sort: 'stars',
          per_page: 20,
        },
      });

      return response.data.map((repo) => ({
        name: repo.name,
        description: repo.description,
        url: repo.html_url,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
      }));
    } catch (error) {
      throw new Error(`Failed to fetch repositories: ${error.message}`);
    }
  }

  async fetchUserStats(username: string) {
    try {
      const [profile, repos] = await Promise.all([
        this.fetchUserProfile(username),
        this.fetchUserRepositories(username),
      ]);

      const languages = this.calculateLanguageStats(repos);
      const totalStars = repos.reduce((sum, repo) => sum + repo.stars, 0);
      const totalForks = repos.reduce((sum, repo) => sum + repo.forks, 0);

      return {
        profile,
        repositories: repos,
        stats: {
          totalRepos: repos.length,
          totalStars,
          totalForks,
          languages,
          averageStars: totalStars / repos.length || 0,
        },
      };
    } catch (error) {
      throw new Error(`Failed to fetch GitHub stats: ${error.message}`);
    }
  }

  async syncCandidateProfile(candidateId: string, username: string) {
    try {
      const stats = await this.fetchUserStats(username);

      return this.prisma.candidateProfile.upsert({
        where: { candidateId },
        update: {
          githubUsername: username,
          githubUrl: stats.profile.profileUrl,
          githubStats: stats,
        },
        create: {
          candidateId,
          githubUsername: username,
          githubUrl: stats.profile.profileUrl,
          githubStats: stats,
        },
      });
    } catch (error) {
      throw new Error(`Failed to sync candidate profile: ${error.message}`);
    }
  }

  private calculateLanguageStats(repos: any[]) {
    const languages: { [key: string]: number } = {};
    repos.forEach((repo) => {
      if (repo.language) {
        languages[repo.language] = (languages[repo.language] || 0) + 1;
      }
    });
    return languages;
  }
}
