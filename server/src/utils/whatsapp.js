const axios = require('axios');
const env = require('../config/env');

const sendWhatsAppMessage = async (to, message) => {
  try {
    if (!env.twilio.accountSid || !env.twilio.authToken) {
      console.log('WhatsApp not configured. Would send:', { to, message });
      return { success: true, simulated: true };
    }

    const response = await axios.post(
      `https://api.twilio.com/2010-04-01/Accounts/${env.twilio.accountSid}/Messages.json`,
      new URLSearchParams({
        From: env.twilio.whatsappNumber,
        To: `whatsapp:${to}`,
        Body: message,
      }),
      {
        auth: {
          username: env.twilio.accountSid,
          password: env.twilio.authToken,
        },
      }
    );

    return { success: true, sid: response.data.sid };
  } catch (error) {
    console.error('WhatsApp send error:', error.message);
    return { success: false, error: error.message };
  }
};

const sendInvoiceOnWhatsApp = async (phoneNumber, invoice) => {
  const message = `*MuFar Business ERP*\n\nInvoice: ${invoice.invoiceNumber}\nCustomer: ${invoice.customerName}\nAmount: ₹${invoice.grandTotal.toFixed(2)}\nStatus: ${invoice.paymentStatus}\n\nThank you for your business!`;
  return sendWhatsAppMessage(phoneNumber, message);
};

const sendPaymentReminder = async (phoneNumber, invoice) => {
  const daysOverdue = Math.floor((new Date() - new Date(invoice.dueDate)) / (1000 * 60 * 60 * 24));
  const message = `*Payment Reminder - MuFar Business ERP*\n\nInvoice: ${invoice.invoiceNumber}\nDue Date: ${new Date(invoice.dueDate).toLocaleDateString('en-IN')}\nAmount Due: ₹${invoice.balanceDue.toFixed(2)}\nDays Overdue: ${daysOverdue}\n\nPlease make the payment at your earliest convenience.`;
  return sendWhatsAppMessage(phoneNumber, message);
};

module.exports = { sendWhatsAppMessage, sendInvoiceOnWhatsApp, sendPaymentReminder };
