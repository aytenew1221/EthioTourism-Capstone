import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { createHash } from 'node:crypto';

@Injectable()
export class MailService {
  async sendVerificationEmail(to: string, name: string, token: string) {

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.MAIL_FROM || user;
    const frontendUrl = (process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:3000').replace(/\/+$/, '');

    if (!host || !user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
      throw new ServiceUnavailableException('Email delivery is not configured. Please contact the administrator.');
    }

    const verificationUrl = `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
    const safeName = name.replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[character] || character);

    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE
          ? process.env.SMTP_SECURE.toLowerCase() === 'true'
          : port === 465,
        auth: { user, pass },
      });

      await transporter.sendMail({
        from,
        to,
        subject: 'Verify your Ethio Tourism account',
        text: `Hello ${name},\n\nPlease verify your email address using this link:\n${verificationUrl}\n\nThis link expires in 30 minutes. If you did not create this account, you can ignore this email.`,
        html: `
          <div style="font-family:Arial,sans-serif;line-height:1.6;max-width:600px;margin:auto">
            <h2>Verify your Ethio Tourism account</h2>
            <p>Hello ${safeName},</p>
            <p>Please confirm your email address by clicking the button below.</p>
            <p><a href="${verificationUrl}" style="display:inline-block;padding:12px 20px;background:#176b45;color:#fff;text-decoration:none;border-radius:6px">Verify email address</a></p>
            <p>This link expires in 30 minutes.</p>
            <p>If you did not create this account, you can ignore this email.</p>
          </div>
        `,
      });
    } catch {
      throw new ServiceUnavailableException('We could not send the verification email. Please try again later.');
    }
  }
}
