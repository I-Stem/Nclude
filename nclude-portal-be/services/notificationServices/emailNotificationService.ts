import { sendMail } from "../mailservice";
import { generateApprovalToken } from "../utilsService";

const { FRONTEND_URL } = process.env;

export const sendEmailToUserForConversionCompletion = async (
  userEmail: string,
  url: string
) => {
  try {
    const subject = `Your document has been converted`;

    const text = `Your document has been converted into accessable format. Download the document from here : ${url}`;

    const html = `<p>Your document has been converted into accessable format. Download the document from here : ${url}</p>`;

    await sendMail(userEmail, subject, text, html);
  } catch (error: any) {
    console.log(
      "error in sending email for converted document : ",
      error.message
    );
  }
};

export const sendAccountLinkingEmail = async (
  email: string,
  phoneNumber: string,
  callback_info: string
) => {
  try {
    const frontendUrl = FRONTEND_URL;
    const linkToken = generateApprovalToken(phoneNumber, email);
    const encodedCallbackInfo = encodeURIComponent(callback_info);

    const subject = "Link Phone Number with Email Account on Nclude";
    const html = `
        <p>Hi</p>
        <p>Click on Below link to verify and link your phone number with email account.</p>
        <a href="${frontendUrl}/link?token=${linkToken}&callback_info=${encodedCallbackInfo}">Link Account</a>
       `;
    const text = `
          Hi,
          Click on Below link to verify and link your phone number with email account.
          ${frontendUrl}/link?token=${linkToken}&callback_info=${encodedCallbackInfo}
      `;

    await sendMail(email, subject, text, html);
  } catch (error: any) {
    console.log("error in sending email for Linking account : ", error.message);
    throw error;
  }
};
