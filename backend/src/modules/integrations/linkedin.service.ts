import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class LinkedInService {
  private clientId: string;
  private clientSecret: string;
  private redirectUri: string;
  private baseUrl = 'https://api.linkedin.com/v2';

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    this.clientId = this.configService.get('LINKEDIN_CLIENT_ID');
    this.clientSecret = this.configService.get('LINKEDIN_CLIENT_SECRET');
    this.redirectUri = this.configService.get('LINKEDIN_REDIRECT_URI');
  }

  async getAuthorizationUrl(): Promise<string> {
    const scope = ['r_liteprofile', 'r_emailaddress'];
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: scope.join(' '),
      state: this.generateState(),
    });

    return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string): Promise<any> {
    try {
      const response = await axios.post(
        'https://www.linkedin.com/oauth/v2/accessToken',
        {
          grant_type: 'authorization_code',
          code,
          redirect_uri: this.redirectUri,
          client_id: this.clientId,
          client_secret: this.clientSecret,
        },
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return {
        accessToken: response.data.access_token,
        expiresIn: response.data.expires_in,
      };
    } catch (error) {
      throw new Error(`Failed to exchange LinkedIn code: ${error.message}`);
    }
  }

  async getUserProfile(accessToken: string) {
    try {
      const response = await axios.get(`${this.baseUrl}/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const emailResponse = await axios.get(`${this.baseUrl}/emailAddress?q=members&projection=(elements*(handle~))`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return {
        id: response.data.id,
        firstName: response.data.localizedFirstName,
        lastName: response.data.localizedLastName,
        email: emailResponse.data.elements[0]['handle~']?.emailAddress,
      };
    } catch (error) {
      throw new Error(`Failed to fetch LinkedIn profile: ${error.message}`);
    }
  }

  async sendInvitation(candidateId: string, linkedinProfile: string, message: string) {
    try {
      // Store the invitation in the database
      const outreach = await this.prisma.socialOutreach.create({
        data: {
          candidateId,
          platform: 'LINKEDIN',
          messageType: 'CONNECTION_REQUEST',
          messageContent: message,
          status: 'PENDING',
          metadata: {
            linkedinProfile,
            messageType: 'CONNECTION_REQUEST',
          },
        },
      });

      // In a production environment, you would use LinkedIn's Messaging/InMail API
      // For now, we'll generate the LinkedIn message URL
      const linkedinMessageUrl = `https://www.linkedin.com/in/${linkedinProfile}`;

      return {
        id: outreach.id,
        platform: 'LINKEDIN',
        status: 'PENDING',
        linkedinUrl: linkedinMessageUrl,
        message: 'Connection request queued. Please send the message manually or via LinkedIn API.',
      };
    } catch (error) {
      throw new Error(`Failed to send LinkedIn invitation: ${error.message}`);
    }
  }

  async syncCandidateProfile(candidateId: string, linkedinUrl: string) {
    try {
      // Extract LinkedIn ID from URL
      const linkedinId = this.extractLinkedInId(linkedinUrl);

      return this.prisma.candidateProfile.upsert({
        where: { candidateId },
        update: {
          linkedinUrl,
          linkedinId,
        },
        create: {
          candidateId,
          linkedinUrl,
          linkedinId,
        },
      });
    } catch (error) {
      throw new Error(`Failed to sync LinkedIn profile: ${error.message}`);
    }
  }

  private extractLinkedInId(url: string): string {
    const match = url.match(/linkedin\.com\/in\/([a-zA-Z0-9-]+)/);
    return match ? match[1] : '';
  }

  private generateState(): string {
    return Math.random().toString(36).substring(7);
  }
}
