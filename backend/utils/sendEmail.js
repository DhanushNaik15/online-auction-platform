// backend/utils/sendEmail.js
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");

dotenv.config(); // Ensure .env variables are loaded here for this utility file

const sendEmail = async (options) => {
  // Create a transporter using your email service details
  const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE_PROVIDER, // e.g., 'gmail', 'SendGrid', 'Outlook365'
    auth: {
      user: process.env.EMAIL_USER, // Your email address or API key
      pass: process.env.EMAIL_PASS, // Your email password or API secret
    },
  });

  const mailOptions = {
    from: `Auction Platform <${process.env.EMAIL_USER}>`, // Sender address
    to: options.email, // Recipient email address
    subject: options.subject, // Subject line
    html: options.message, // HTML body
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(
      `Email sent to ${options.email} with subject: ${options.subject}`
    );
  } catch (error) {
    console.error("Error sending email:", error);
    console.error(
      "Nodemailer configuration error. Please check EMAIL_USER, EMAIL_PASS, EMAIL_SERVICE_PROVIDER in your .env"
    );
  }
};

module.exports = sendEmail;
