import express from 'express';
import multer from 'multer';

import { sendEventForMultipleEmailsController, sendEventForMultipleNumbersController, sendEventForSingleEmailController, sendEventForSingleNumberController, sendEventPhoneNumbersController } from '../controller/whitelistingControllers';
import { authenticatePrivilageKey } from '../middleware/authMiddleware';

const whitelistingRouter = express.Router();

const upload = multer({}); 

//Test Route
whitelistingRouter.get("/sendEvent",sendEventPhoneNumbersController);




/**
 * @openapi
 * /api/whitelisting/whitelistSingleNumber:
 *   post:
 *     tags:
 *       - Whitelisting
 *     summary: Whitelist a single phone number
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "9046109909"
 *     responses:
 *       '200':
 *         description: Phone number whitelisted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Whitelisted the number"
 *       '400':
 *         description: Bad request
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
 *                   example: "No phone number found"
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Some error occurred"
 */
whitelistingRouter.post(
    "/whitelistSingleNumber",
    authenticatePrivilageKey,
    sendEventForSingleNumberController
);


/**
 * @openapi
 * /api/whitelisting/whitelistNumbers:
 *   post:
 *     tags:
 *       - Whitelisting
 *     summary: Whitelist multiple phone numbers
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       '200':
 *         description: Phone numbers whitelisted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Whitelisted the numbers"
 *       '400':
 *         description: Bad request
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
 *                   example: "No file uploaded"
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Some error occurred"
 */
whitelistingRouter.post(
    "/whitelistNumbers",
    authenticatePrivilageKey,
    upload.single('file'),
    sendEventForMultipleNumbersController)
;

/**
 * @openapi
 * /api/whitelisting/whitelistSingleEmail:
 *   post:
 *     tags:
 *       - Whitelisting
 *     summary: Whitelist a single email
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 example: "user@example.com"
 *     responses:
 *       '200':
 *         description: Email whitelisted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Whitelisted the email"
 *       '400':
 *         description: Bad request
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
 *                   example: "No email found"
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Some error occurred"
 */
whitelistingRouter.post(
    "/whitelistSingleEmail",
    authenticatePrivilageKey,
    sendEventForSingleEmailController
);


/**
 * @openapi
 * /api/whitelisting/whitelistEmails:
 *   post:
 *     tags:
 *       - Whitelisting
 *     summary: Whitelist multiple emails
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       '200':
 *         description: Emails whitelisted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Whitelisted the emails"
 *       '400':
 *         description: Bad request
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
 *                   example: "No file uploaded"
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Some error occurred"
 */
whitelistingRouter.post(
    "/whitelistEmails",
    authenticatePrivilageKey,
    upload.single('file'),
    sendEventForMultipleEmailsController
);

export default whitelistingRouter;