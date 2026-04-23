const axios = require('axios');
const logger = require('../utils/logger');

/**
 * Send SMS via Termii API (Nigerian-friendly)
 * Docs: https://developers.termii.com
 */
async function sendSMS(to, message) {
  const apiKey = process.env.TERMII_API_KEY;

  if (!apiKey || process.env.NODE_ENV === 'test') {
    logger.info(`[SMS-MOCK] To: ${to} | Message: ${message.substring(0, 80)}`);
    return { status: 'mocked', to, message };
  }

  try {
    const response = await axios.post('https://api.ng.termii.com/api/sms/send', {
      to,
      from: process.env.TERMII_SENDER_ID || 'RURALSECU',
      sms: message,
      type: 'plain',
      channel: 'generic',
      api_key: apiKey,
    }, { timeout: 10000 });

    logger.info(`SMS sent to ${to}: ${response.data?.message_id || 'ok'}`);
    return response.data;
  } catch (err) {
    logger.error(`SMS send failed to ${to}:`, err.response?.data || err.message);
    throw err;
  }
}

/**
 * Send bulk SMS to multiple recipients
 */
async function sendBulkSMS(recipients, message) {
  const results = await Promise.allSettled(
    recipients.map((phone) => sendSMS(phone, message))
  );

  const sent = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.filter((r) => r.status === 'rejected').length;

  logger.info(`Bulk SMS: ${sent} sent, ${failed} failed of ${recipients.length}`);
  return { sent, failed, total: recipients.length };
}

/**
 * Send WhatsApp message via Twilio
 */
async function sendWhatsApp(to, message) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || process.env.NODE_ENV === 'test') {
    logger.info(`[WHATSAPP-MOCK] To: ${to} | Message: ${message.substring(0, 80)}`);
    return { status: 'mocked' };
  }

  try {
    const twilio = require('twilio')(accountSid, authToken);
    const result = await twilio.messages.create({
      from: process.env.TWILIO_WHATSAPP_FROM,
      to: `whatsapp:${to}`,
      body: message,
    });
    logger.info(`WhatsApp sent to ${to}: ${result.sid}`);
    return result;
  } catch (err) {
    logger.error(`WhatsApp send failed to ${to}:`, err.message);
    throw err;
  }
}

module.exports = { sendSMS, sendBulkSMS, sendWhatsApp };
