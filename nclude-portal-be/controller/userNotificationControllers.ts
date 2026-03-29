import { Request, Response } from "express";
import User, { IUser } from "../models/user";
import loggerFactory from "../middleware/winstonLogger";
import axios from "axios";
import dotenv from "dotenv";
import LuckyDrawSurvey from "../models/luckyDrawSurvey";

dotenv.config();

export interface AuthenticatedRequest extends Request {
    user?: IUser;
}

const fileName = 'userNotificationControllers.ts';

const turnio_token = process.env.TURNIO_TOKEN
const privilege_key = process.env.PRIVILAGE_KEY;
const turnio_namespace = process.env.TURNIO_NAMESPACE;

const mszApiCall = async (body: any) => {
    const methodName = 'mszApiCall';
    const logger = loggerFactory(fileName, methodName);
    try {
        await axios.post(`https://whatsapp.turn.io/v1/messages`, body, {
            headers: {
                'Authorization': `Bearer ${turnio_token}`,
                'Content-Type': `application/json`
            }
        });
    } catch (error: any) {
        logger.error(error);
        console.log("error while sending message : ", error.message);
    }
}

export const sendDailyNewsPreferenceNotification = async (req: AuthenticatedRequest, res: Response) => {
    const methodName = 'sendDailyNewsPreferenceNotification';
    const logger = loggerFactory(fileName, methodName);

    try {
        const testNumbers = (process.env.NOTIFICATION_TEST_NUMBERS || "").split(",").filter(Boolean);

        const allUser = req.query.allUser;

        let filterBody: any = { $exists: true, $ne: null, $in: testNumbers }
        if (allUser && allUser == "1") {
            filterBody = { $exists: true, $ne: null }
        }

        const usersWithPhoneOnly = await User.find({
            phoneNumber: filterBody,
        }).select('phoneNumber -_id');

        const phoneNumbers = usersWithPhoneOnly.map(user => user.phoneNumber);


        //send whatsapp notification to number
        phoneNumbers.forEach(async (phoneNumber: string) => {
            const userIntent = {
                recipient_type: "individual",
                to: `91${phoneNumber}`,
                type: "interactive",
                interactive: {
                    type: "button",
                    body: {
                        text: "Hi, we hope you're enjoying your experience with NClude so far. We have a quick question for you. Would you like to receive news on a daily basis?"
                    },
                    action: {
                        buttons: [
                            {
                                type: "reply",
                                reply: {
                                    id: "receiveDailyNewsNotificationYes_button",
                                    title: "Yes"
                                }
                            },
                            {
                                type: "reply",
                                reply: {
                                    id: "receiveDailyNewsNotificationNo_button",
                                    title: "No"
                                }
                            }
                        ]
                    }
                }
            };
            await mszApiCall(userIntent);
        })

        res.status(200).json({
            users: phoneNumbers
        });
    } catch (error: any) {
        logger.error(error);
        throw error;
    }
}

export const patchLuckyDrawSurveyInfoController = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    const methodName = 'sendLuckyDrawSurveyInitController';
    const logger = loggerFactory(fileName, methodName);
    try {
        const userId = req.user?.id;

        // Validate userId
        if (!userId) {
            return res.status(400).send({
                success: false,
                message: "User ID is required",
            });
        }

        // Validate updates
        const updates = req.body;
        if (!updates || Object.keys(updates).length === 0) {
            return res.status(400).send({
                success: false,
                message: "No fields provided for update",
            });
        }

        // Allowed fields to update
        const allowedUpdates = [
            "participate",
            "employmentAnswer",
            "incomeAnswer",
            "usageRatingAnswer",
            "callbackAnswer"
        ];
        const fieldsToUpdate = Object.keys(updates).filter((field) =>
            allowedUpdates.includes(field)
        );

        if (fieldsToUpdate.length === 0) {
            return res.status(400).send({
                success: false,
                message: "No valid fields provided for update",
            });
        }

        // Fetch user survey
        let luckyDrawSurvey = await LuckyDrawSurvey.findOne({ userPhone: updates.userPhone });
        if (!luckyDrawSurvey) {
            // Create a new AccountInfo document
            luckyDrawSurvey = new LuckyDrawSurvey({ userPhone: updates.userPhone });
        }

        // Update fields
        fieldsToUpdate.forEach((field) => {
            (luckyDrawSurvey as any)[field] = updates[field];
        });

        // Save updated document
        const updatedLuckyDrawSurvey = await luckyDrawSurvey.save();

        res.status(200).send({
            success: true,
            data: updatedLuckyDrawSurvey,
        });
    } catch (error: any) {
        logger.error(error);
        res.status(500).send({
            success: false,
            message: error.message,
        });
    }
};


export const sendLuckyDrawSurveyInitController = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    const methodName = 'sendLuckyDrawSurveyInitController';
    const logger = loggerFactory(fileName, methodName);
    return;
    try {
        const { key } = req.body;

        // Validate userId
        if (!key || key !== privilege_key) {
            return res.status(400).send({
                success: false,
                message: "Key is required",
            });
        }

        let sentInvites = await LuckyDrawSurvey.find({}).distinct('userPhone');
        const invitationList = await User.find({
            phoneNumber: { $nin: sentInvites, $ne: null },  // Exclude null or empty phone numbers
        }).distinct('phoneNumber');

        if (invitationList && invitationList.length > 0) {
            console.log(`${invitationList.length} users found`);

            //get list of phone numbers and send invites
            const batchSize = 25;

            for (let i = 0; i < invitationList.length; i++) {
                console.log(`processing from ${i}`);

                    const phoneNumber = invitationList[i];

                    const inviteDoc = new LuckyDrawSurvey({
                        userPhone: phoneNumber,
                        participate: null,
                        employmentAnswer: "",
                        incomeAnswer: "",
                        usageRatingAnswer: "",
                        callbackAnswer: null
                    });

                    console.log('writing to db '+phoneNumber);
                    inviteDoc.save();

                    let data = JSON.stringify({
                        "to": `91${phoneNumber}`,
                        "type": "template",
                        "template": {
                            "namespace": turnio_namespace,
                            "name": "survey_lucky_draw",
                            "language": {
                                "code": "en",
                                "policy": "deterministic"
                            },
                            "components": [
                                {
                                    "type": "BUTTONS",
                                    "buttons": [
                                        {
                                            "type": "QUICK_REPLY",
                                            "text": "Yes. Start survey"
                                        },
                                        {
                                            "type": "QUICK_REPLY",
                                            "text": "Skip the survey"
                                        }
                                    ]
                                }
                            ]
                        }
                    });

                    await mszApiCall(data);

                    data = JSON.stringify({
                        "to": `91${phoneNumber}`,
                        "type": "template",
                        "template": {
                            "namespace": turnio_namespace,
                            "name": "survey_lucky_draw_hindi",
                            "language": {
                                "code": "hi",
                                "policy": "deterministic"
                            },
                            "components": [
                                {
                                    "type": "BUTTONS",
                                    "buttons": [
                                        {
                                            "type": "QUICK_REPLY",
                                            "text": "हाँ. सर्वेक्षण शुरू करें"
                                        },
                                        {
                                            "type": "QUICK_REPLY",
                                            "text": "सर्वेक्षण छोड़ें"
                                        }
                                    ]
                                }
                            ]
                        }
                    });

                    await mszApiCall(data);
                    console.log('sending complete.');

                    //for rate limiting bypass
                    await new Promise((resolve) => setTimeout(resolve, 3000));
                
                    if(i > 0 && i%batchSize == 0){
                        //for rate limiting bypass
                        await new Promise((resolve) => setTimeout(resolve, 60000));
                    }
            }
        }
        res.status(200).send({
            success: true,
            data: invitationList.length,
        });
    } catch (error: any) {
        logger.error(error);
        res.status(500).send({
            success: false,
            message: error.message,
        });
    }
};


export const getLuckyDrawSurveyController = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    const methodName = 'getLuckyDrawSurveyController';
    const logger = loggerFactory(fileName, methodName);
    try {

        let sentInvites = await LuckyDrawSurvey.find({participate:{$ne:null}});
        
        const output = ["phone,participated,employed,household_income,usageRating,callback"];
        if (sentInvites && sentInvites.length > 0) {
            console.log(`${sentInvites.length} invites found`);

            for (let i = 0; i < sentInvites.length; i++) {
                    const inviteDoc = sentInvites[i];
                    output.push(`${inviteDoc.userPhone}, ${inviteDoc.participate}, ${inviteDoc.employmentAnswer ?? ''}, ${inviteDoc.incomeAnswer ?? ''}, ${inviteDoc.usageRatingAnswer ?? ''}, ${inviteDoc.callbackAnswer ?? ''}`);
            }
        }
        res.status(200).send({
            success: true,
            data: output,
        });
    } catch (error: any) {
        logger.error(error);
        res.status(500).send({
            success: false,
            message: error.message,
        });
    }
};