import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class WhatsAppService {
  private accountSid: string;
  private authToken: string;
  private fromNumber: string;
  private twilioClient: any;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    this.accountSid = this.configService.get('TWILIO_ACCOUNT_SID');
    this.authToken = this.configService.get('TWILIO_AUTH_TOKEN');
    this.fromNumber = this.configService.get('TWILIO_WHATSAPP_NUMBER');
    this.initializeTwilio();
  }

  private initializeTwilio() {
    try {
      // Dynamically require twilio
      const twilio = require('twilio');
      this.twilioClient = twilio(this.accountSid, this.authToken);
    } catch (error) {
      console.warn('Twilio not installed. Install with: npm install twilio');
    }
  }

  async sendMessage(phoneNumber: string, message: string) {
    try {
      if (!this.twilioClient) {
        throw new Error('Twilio client not initialized');
      }

      const to = phoneNumber.startsWith('whatsapp:') ? phoneNumber : `whatsapp:${phoneNumber}`;
      const from = this.fromNumber.startsWith('whatsapp:') ? this.fromNumber : `whatsapp:${this.fromNumber}`;

      const result = await this.twilioClient.messages.create({
        body: message,
        from,
        to,
      });

      return {
        messageId: result.sid,
        status: result.status,
        sentAt: new Date(),
      };
    } catch (error) {
      throw new Error(`Failed to send WhatsApp message: ${error.message}`);
    }
  }

  async sendJobAlert(candidateId: string, phoneNumber: string, jobTitle: string) {
    const message = `Hi! We found a great job opportunity for you. ${jobTitle}. Are you interested? Reply with YES or NO.`;
    return this.sendMessage(phoneNumber, message);
  }

  async sendCandidateMessage(
    candidateId: string,
    phoneNumber: string,
    templateId: string,
    variables: any = {},
  ) {
    try {
      if (!this.twilioClient) {
        throw new Error('Twilio client not initialized');
      }

      let message = this.getTemplateMessage(templateId, variables);

      const result = await this.sendMessage(phoneNumber, message);

      // Track the outreach
      await this.prisma.socialOutreach.create({
        data: {
          candidateId,
          platform: 'WHATSAPP',
          messageType: templateId,
          messageContent: message,
          status: result.status,
          sentAt: result.sentAt,
          metadata: { messageId: result.messageId },
        },
      });

      return result;
    } catch (error) {
      throw new Error(`Failed to send candidate message: ${error.message}`);
    }
  }

  async trackMessageResponse(messageId: string, response: string) {
    try {
      const outreach = await this.prisma.socialOutreach.findFirst({
        where: { metadata: { path: ['messageId'], equals: messageId } },
      });

      if (!outreach) {
        throw new Error('Outreach record not found');
      }

      return this.prisma.socialOutreach.update({
        where: { id: outreach.id },
        data: {
          response,
          responseAt: new Date(),
          status: 'RESPONDED',
        },
      });
    } catch (error) {
      console.error('Failed to track response:', error.message);
    }
  }

  private getTemplateMessage(templateId: string, variables: any = {}): string {
    const templates: { [key: string]: string } = {
      JOB_ALERT: `Hi ${variables.candidateName || 'there'}! We have a new opportunity for you: ${variables.jobTitle}. Interested? Reply YES or NO.`,
      INTERVIEW_INVITE: `Hi ${variables.candidateName || 'there'}! You're invited for an interview for the ${variables.jobTitle} role. ${variables.interviewTime || ''} Confirm by replying YES.`,
      OFFER_LETTER: `Hi ${variables.candidateName || 'there'}! Congratulations! We're excited to offer you the ${variables.jobTitle} position. Check your email for the offer letter.`,
      FOLLOW_UP: `Hi ${variables.candidateName || 'there'}! Just following up on the ${variables.jobTitle} position. Are you still interested? Reply or call us.`,
      STUDY_RESOURCES: `Hi ${variables.candidateName || 'there'}! Here are some resources to prepare for your interview: ${variables.resourceUrl || ''} Good luck!`,
    };

    return templates[templateId] || `Hi ${variables.candidateName || 'there'}, ${variables.message || 'Thank you for your interest!'}`;
  }
}
