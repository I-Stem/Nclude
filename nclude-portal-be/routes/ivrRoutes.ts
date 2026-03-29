import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { checkWhiteListedNumber, getAudioFilesController, getResumeInfo, playAudioFileController, playNextAudioController, playPreviousAudioController, saveResumeInfoController } from '../controller/ivrControllers';

const ivrRouter = express.Router();

/**
 * @openapi
 * /api/ivr/getAudioFiles/{bookId}:
 *   get:
 *     tags:
 *       - IVR
 *     summary: Get audio files for a book
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the book
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: string
 *       '400':
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 */
ivrRouter.get('/getAudioFiles/:bookId', authenticateToken, getAudioFilesController);

/**
 * @openapi
 * /api/ivr/playAudioFile/{bookId}:
 *   get:
 *     tags:
 *       - IVR
 *     summary: Play the current audio file for a book
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the book
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           audio/mpeg:
 *             schema:
 *               type: string
 *               format: binary
 *       '400':
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 */
ivrRouter.get('/playAudioFile/:bookId',authenticateToken,  playAudioFileController);

/**
 * @openapi
 * /api/ivr/playNextAudio/{bookId}:
 *   get:
 *     tags:
 *       - IVR
 *     summary: Play the next audio file for a book
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the book
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           audio/mpeg:
 *             schema:
 *               type: string
 *               format: binary
 *       '400':
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 */
ivrRouter.get('/playNextAudio/:bookId',authenticateToken, playNextAudioController);

/**
 * @openapi
 * /api/ivr/playPreviousAudio/{bookId}:
 *   get:
 *     tags:
 *       - IVR
 *     summary: Play the previous audio file for a book
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the book
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           audio/mpeg:
 *             schema:
 *               type: string
 *               format: binary
 *       '400':
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 */
ivrRouter.get('/playPreviousAudio/:bookId',authenticateToken, playPreviousAudioController);


/**
 * @openapi
 * /api/ivr/saveResumeInfo:
 *   post:
 *     tags:
 *       - IVR
 *     summary: Save or update user resume information
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               skills:
 *                 type: array
 *                 items:
 *                   type: string
 *               summary:
 *                 type: string
 *               workHistory:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     employer:
 *                       type: string
 *                     jobTitle:
 *                       type: string
 *                     resp:
 *                       type: array
 *                       items:
 *                         type: string
 *                     startDate:
 *                       type: string
 *                     endDate:
 *                       type: string
 *               education:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     startYear:
 *                       type: string
 *                     endYear:
 *                       type: string
 *                     major:
 *                       type: string
 *                     level:
 *                       type: string
 *                     schoolName:
 *                       type: string
 *                     status:
 *                       type: string
 *     responses:
 *       '200':
 *         description: User Info saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: User Info saved successfully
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
 *       '500':
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Internal Server error
 */
ivrRouter.post("/saveResumeInfo",authenticateToken,saveResumeInfoController);


/**
 * @openapi
 * /api/ivr/getResumeInfo:
 *   get:
 *     tags:
 *       - IVR
 *     summary: Get user resume information
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 skills:
 *                   type: array
 *                   items:
 *                     type: string
 *                 summary:
 *                   type: string
 *                 workHistory:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       employer:
 *                         type: string
 *                       jobTitle:
 *                         type: string
 *                       resp:
 *                         type: array
 *                         items:
 *                           type: string
 *                       startDate:
 *                         type: string
 *                         format: date
 *                       endDate:
 *                         type: string
 *                         format: date
 *                 education:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       startYear:
 *                         type: string
 *                         format: date
 *                       endYear:
 *                         type: string
 *                         format: date
 *                       major:
 *                         type: string
 *                       level:
 *                         type: string
 *                       schoolName:
 *                         type: string
 *                       status:
 *                         type: string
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
 *       '404':
 *         description: No resume information found for this user
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: No resume information found for this user
 *       '500':
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Internal Server error
 */
ivrRouter.get('/getResumeInfo',authenticateToken,getResumeInfo);


/**
 * @openapi
 * /api/ivr/checkWhiteListedNumber:
 *   post:
 *     tags:
 *       - IVR
 *     summary: Check if a phone number is whitelisted
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "+1234567890"
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 exists:
 *                   type: boolean
 *                   example: true
 *       '400':
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Invalid phone number format
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: Internal server error
 */
ivrRouter.post("/checkWhiteListedNumber",checkWhiteListedNumber);

export default ivrRouter;
