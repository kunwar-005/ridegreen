import SibApiV3Sdk from "@sendinblue/client";
import dotenv from "dotenv";
dotenv.config();

const client = new SibApiV3Sdk.TransactionalEmailsApi();

client.setApiKey(
  SibApiV3Sdk.TransactionalEmailsApiApiKeys.apiKey,
  process.env.BREVO_API_KEY
);

export const sendEmail = async (to, subject, html) => {
  try {
    const data = {
      sender: { name: "RideGreen", email: process.env.BREVO_USER },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    };

    await client.sendTransacEmail(data);
  } catch (error) {
    console.error("Email sending failed:", error);
    throw error;
  }
};
