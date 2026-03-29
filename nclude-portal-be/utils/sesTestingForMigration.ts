import AWS from 'aws-sdk';



AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-west-2'
  });

  const ses = new AWS.SES();

  export const sendDummyEmailForTesting = async () => {
    try {
        const sender = process.env.SES_SENDER_EMAIL || "noreply@example.com";
        const receiverEmail = process.env.SES_TEST_RECEIVER_EMAIL || "test@example.com";
        const AWS_REGION = "us-west-2";
        const SUBJECT = "Testing SES Migration";
        const BODY_TEXT = "Hello, testing the AWS SES migration";
        const BODY_HTML = `<html><head></head><body><p>Best Regards,</p><p>DevTeam I-Stem</p></body></html>`;
        const CHARSET = "UTF-8";

        const ses = new AWS.SES({ region: AWS_REGION });

        const params = {
            Destination: { ToAddresses: [receiverEmail] },
            Message: {
                Body: {
                    Html: { Charset: CHARSET, Data: BODY_HTML },
                    Text: { Charset: CHARSET, Data: BODY_TEXT },
                },
                Subject: { Charset: CHARSET, Data: SUBJECT },
            },
            Source: sender,
        };

        ses.sendEmail(params, (err, data) => {
            if (err) {
                console.error("Error sending email:", err);
            } else {
                console.log(receiverEmail);
                console.log("Email sent! Message ID:", data.MessageId);
            }
        });
    } catch (error : any) {
        console.log('Error while sending email:', error.message);
    }
};

// Function to verify email address
export const verifyEmailAddress = async (email:string) => {
  try {
      const params = {
          EmailAddress: email
      };
      const data = await ses.verifyEmailAddress(params).promise();
      console.log(`Verification email sent to ${email}:`, data);
  } catch (error : any) {
      console.error(`Error verifying email address ${email}:`, error.message);
  }
};