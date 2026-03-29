import express from 'express';
import { authenticatePrivilageKey, authenticateToken } from '../middleware/authMiddleware';
import { getLuckyDrawSurveyController, sendDailyNewsPreferenceNotification } from '../controller/userNotificationControllers';
import { sendLuckyDrawSurveyInitController,patchLuckyDrawSurveyInfoController} from "../controller/userNotificationControllers";


const notificationRouter = express.Router();

/**
 * @openapi
 * /api/notification/send-daily-news-preference:
 *   get:
 *     summary: Ask users if they want to receive daily news notification 
 *     description: Send a whatsapp message to the user to capture their daily news preference
 *     responses:
 *       201:
 *         description: User's sent notification successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       500:
 *         description: Internal server error
 */
notificationRouter.get('/send-daily-news-preference', authenticatePrivilageKey, sendDailyNewsPreferenceNotification);

/**
 * @openapi
 *   /api/user/sendSurveyInvites:
 *     post:
 *       tags:
 *         - User
 *       responses:
 *         '200':
 *           description: Successfully invited
 *           content:
 *             application/json:
 *               schema:
 *                 type: object
 *                 properties:
 *                   success:
 *                     type: boolean
 *                     example: true
 *                   data:
 *                     type: string
 *                     description: The value of the requested secret.
 *                     example: ""
 *         '500':
 *           description: Internal Server Error
 *           content:
 *             application/json:
 *               schema:
 *                 type: object
 *                 properties:
 *                   success:
 *                     type: boolean
 *                     example: false
 *                   message:
 *                     type: string
 *                     example: "An unexpected error occurred"
 */
notificationRouter.post("/initLuckyDrawSurvey", sendLuckyDrawSurveyInitController);

/**
 * @openapi
 * /api/user/luckyDrawSurvey:
 *   patch:
 *     tags:
 *       - User
 *     summary: Update lucky draw survey information
 *     description: Partially update the lucky draw survey information of the authenticated user.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userPhone:
 *                 type: string
 *                 example: "8888888888"
 *               participate:
 *                 type: boolean
 *                 example: true
 *               employmentAnswer:
 *                 type: string
 *                 example: "employed_yes_private"
 *               incomeAnswer:
 *                 type: string
 *                 example: "income_3L_6L"
 *               usageRatingAnswer:
 *                 type: string
 *                 example: "rating_3"
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                       example: "abcd1234"
 *                     userPhone:
 *                       type: string
 *                       example: "8888888888"
 *                     participate:
 *                       type: boolean
 *                       example: true
 *                     employmentAnswer:
 *                       type: string
 *                       example: "employed_yes_private"
 *                     incomeAnswer:
 *                       type: string
 *                       example: "income_3L_6L"
 *                     usageRatingAnswer:
 *                       type: string
 *                       example: "rating_3"
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-01-01T00:00:00.000Z"
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-01-02T00:00:00.000Z"
 *       '400':
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "No fields provided for update"
 *       '404':
 *         description: Not Found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Account information not found"
 *       '500':
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "An unexpected error occurred"
 */
notificationRouter.patch(
    "/luckyDrawSurvey",
    authenticateToken,
    patchLuckyDrawSurveyInfoController
);
  

/**
 * @openapi
 * /api/notification/get-lucky-draw-survey:
 *   get:
 *     summary: Get csv report of lucky draw users
 *     description: Get csv report of lucky draw users
 *     responses:
 *       200:
 *         description: User's data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       500:
 *         description: Internal server error
 */
notificationRouter.get('/get-lucky-draw-survey', authenticatePrivilageKey, getLuckyDrawSurveyController);

  
export default notificationRouter;