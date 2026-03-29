import express from 'express';
import multer from "multer";
import { authenticateToken } from '../middleware/authMiddleware';
import { askInfoBotController, fetchInfoChats, fetchInformationChatsPrivilageController, fetchJobChats, fetchJobChatsPrivilageController, jobCoachController, parseLinkedInController, parseResumeController, storeInformationChatsPrivilageController, storeJobChatsPrivilageController } from '../controller/infoAccessControllers';
const upload = multer();


const infoAccessRouter = express.Router();

/**
 * @openapi
 * /api/infoAccess/parseResume:
 *   post:
 *     tags:
 *       - Info Access
 *     summary: Parse resume and update user information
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
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 userId:
 *                   type: string
 *                 skills:
 *                   type: array
 *                   items:
 *                     type: string
 *                 workHistory:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       employer:
 *                         type: string
 *                       jobTitle:
 *                         type: string
 *                       startDate:
 *                         type: string
 *                       endDate:
 *                         type: string
 *                       resp:
 *                         type: string
 *                 education:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       startYear:
 *                         type: string
 *                       endYear:
 *                         type: string
 *                       level:
 *                         type: string
 *                       major:
 *                         type: string
 *                       schoolName:
 *                         type: string
 *                       status:
 *                         type: string
 *                 summary:
 *                   type: string
 *       '400':
 *         description: No file uploaded
 *       '500':
 *         description: Internal server error
 */
infoAccessRouter.post('/parseResume',authenticateToken,upload.single('file'),parseResumeController);


/**
 * @swagger
 * /api/infoAccess/parseLinkedIn:
 *   post:
 *     tags:
 *       - Info Access
 *     summary: Parse LinkedIn URL and save user profile data
 *     security:
 *       - bearerAuth: []
 *     operationId: parseLinkedIn
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               linkedInUrl:
 *                 type: string
 *                 description: LinkedIn profile URL to parse
 *     responses:
 *       '200':
 *         description: Successfully parsed and saved LinkedIn profile data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 userId:
 *                   type: string
 *                   description: ID of the user
 *                 skills:
 *                   type: array
 *                   items:
 *                     type: string
 *                   description: List of skills
 *                 workHistory:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       employer:
 *                         type: string
 *                       jobTitle:
 *                         type: string
 *                       startDate:
 *                         type: string
 *                       endDate:
 *                         type: string
 *                       resp:
 *                         type: array
 *                         items:
 *                           type: string
 *                 education:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       startYear:
 *                         type: string
 *                       endYear:
 *                         type: string
 *                       schoolName:
 *                         type: string
 *                       level:
 *                         type: string
 *                       major:
 *                         type: string
 *                 summary:
 *                   type: string
 *       '400':
 *         description: Invalid LinkedIn URL
 *       '500':
 *         description: Internal Server Error
 */
infoAccessRouter.post("/parseLinkedIn",authenticateToken,parseLinkedInController);


/**
 * @openapi
 * /api/infoAccess/askJobCoach:
 *   post:
 *     tags:
 *       - Info Access
 *     summary: Ask job coach a question
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 response:
 *                   type: string
 *       '500':
 *         description: Internal server error
 */
infoAccessRouter.post('/askJobCoach',authenticateToken,jobCoachController);


/**
 * @openapi
 * /api/infoAccess/askInfoBot:
 *   post:
 *     tags:
 *       - Info Access
 *     summary: Ask InfoBot a question
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *               restart:
 *                 type: boolean
 *               sessionId:
 *                 type: string
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 response:
 *                   type: string
 *       '500':
 *         description: Internal server error
 */
infoAccessRouter.post('/askInfoBot',authenticateToken,askInfoBotController);

/**
 * @openapi
 * /api/infoAccess/fetchInfoChats:
 *   get:
 *     tags:
 *       - Info Access
 *     summary: Get all chats
 *     description: Get all chats.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successfully fetched chats
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: string
 *                   description: The converted Document data.
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '403':
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token can't be verified
 *       '500':
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Internal server error
 */
infoAccessRouter.get("/fetchInfoChats", authenticateToken, fetchInfoChats);

/**
 * @openapi
 * /api/infoAccess/fetchJobChats:
 *   get:
 *     tags:
 *       - Info Access
 *     summary: Get all chats
 *     description: Get all chats.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successfully fetched chats
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: string
 *                   description: The converted Document data.
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '403':
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token can't be verified
 *       '500':
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Internal server error
 */
infoAccessRouter.get("/fetchJobChats", authenticateToken, fetchJobChats);


/**
 * @openapi
 * /api/infoAccess/fetchJobChats/privilage:
 *   post:
 *     tags:
 *       - InfoAccess (Privilage)
 *     summary: Fetch job chat sessions with privilege
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId:
 *                 type: string
 *                 example: "sessionId_example"
 *               key:
 *                 type: string
 *                 example: "privilage_key_example"
 *     responses:
 *       '200':
 *         description: Job chat session fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sessionId:
 *                   type: string
 *                   example: "sessionId_example"
 *                 chats:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       message:
 *                         type: string
 *                         example: "Chat message example"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                         example: "2024-07-10T12:00:00Z"
 *       '403':
 *         description: Invalid key
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Invalid Key"
 *       '500':
 *         description: Internal server error
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Internal Server Error : error message"
 */
infoAccessRouter.post("/fetchJobChats/privilage",fetchJobChatsPrivilageController);


/**
 * @openapi
 * /api/infoAccess/fetchInformationChats/privilage:
 *   post:
 *     tags:
 *       - InfoAccess (Privilage)
 *     summary: Fetch information chat sessions with privilege
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId:
 *                 type: string
 *                 example: "sessionId_example"
 *               key:
 *                 type: string
 *                 example: "privilage_key_example"
 *     responses:
 *       '200':
 *         description: Information chat session fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sessionId:
 *                   type: string
 *                   example: "sessionId_example"
 *                 chats:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       message:
 *                         type: string
 *                         example: "Chat message example"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                         example: "2024-07-10T12:00:00Z"
 *       '403':
 *         description: Invalid key
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Invalid Key"
 *       '500':
 *         description: Internal server error
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Internal Server Error : error message"
 */
infoAccessRouter.post("/fetchInformationChats/privilage",fetchInformationChatsPrivilageController)


/**
 * @openapi
 * /api/infoAccess/storeJobChats/privilage:
 *   post:
 *     tags:
 *       - InfoAccess (Privilage)
 *     summary: Store job chat sessions with privilege
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId:
 *                 type: string
 *                 example: "sessionId_example"
 *               chats:
 *                 type: string[]
 *               key:
 *                 type: string
 *                 example: "privilage_key_example"
 *     responses:
 *       '200':
 *         description: Job chat session stored successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sessionId:
 *                   type: string
 *                   example: "sessionId_example"
 *                 chats:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       message:
 *                         type: string
 *                         example: "Chat message example"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                         example: "2024-07-10T12:00:00Z"
 *       '403':
 *         description: Invalid key
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Invalid Key"
 *       '500':
 *         description: Internal server error
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Internal Server Error : error message"
 */
infoAccessRouter.post("/storeJobChats/privilage",storeJobChatsPrivilageController);


/**
 * @openapi
 * /api/infoAccess/storeInformationChats/privilage:
 *   post:
 *     tags:
 *       - InfoAccess (Privilage)
 *     summary: Store information chat sessions with privilege
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId:
 *                 type: string
 *                 example: "sessionId_example"
 *               chats:
 *                 type: string[]
 *               key:
 *                 type: string
 *                 example: "privilage_key_example"
 *     responses:
 *       '200':
 *         description: Information chat session stored successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sessionId:
 *                   type: string
 *                   example: "sessionId_example"
 *                 chats:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       message:
 *                         type: string
 *                         example: "Chat message example"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                         example: "2024-07-10T12:00:00Z"
 *       '403':
 *         description: Invalid key
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Invalid Key"
 *       '500':
 *         description: Internal server error
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Internal Server Error : error message"
 */
infoAccessRouter.post("/storeInformationChats/privilage",storeInformationChatsPrivilageController)



export default infoAccessRouter;
