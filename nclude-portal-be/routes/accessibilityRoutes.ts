import express from "express";
import multer from "multer";
import {
  convertDocument,
  convertMedia,
  getDocument,
  getMediaDocs,
  userDocCallback,
  userMediaDocsCallback,
} from "../controller/accessibilityControllers";
import { authenticateToken } from "../middleware/authMiddleware";
const upload = multer();

const accessibilityRouter = express.Router();

// Route for audio/video accessibility
/**
 * @openapi
 * /api/accessibility/convertMedia:
 *   post:
 *     tags:
 *       - Media
 *     summary: Convert media file
 *     description: Converts an uploaded media file to another format.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               audio:
 *                 type: string
 *                 format: binary
 *                 description: The audio file to be converted.
 *               tag:
 *                 type: string
 *                 description: Tag associated with the media file.
 *               isWhatsApp:
 *                 type: Boolean
 *                 description: true for calling this api from whatsapp
 *                 default: false
 *               extraParams:
 *                 type: String
 *                 description: Extra parameter in string object foramt
 *     responses:
 *       '200':
 *         description: Successful conversion
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: string
 *                   description: The converted media data.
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
 *               type: string
 *               example: File is not present
 */
accessibilityRouter.post(
  "/convertMedia",
  authenticateToken,
  upload.single("audio"),
  convertMedia
);

/**
 * @openapi
 * /api/accessibility/mediaDocs:
 *   get:
 *     tags:
 *       - Media
 *     summary: Get all Media Dcoument
 *     description: Get All Media Documents.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successfully fetched media documents
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: string
 *                   description: The converted media Document data.
 *       '400':
 *         description: Bad Request - No file uploaded
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: No file uploaded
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
accessibilityRouter.get("/mediaDocs", authenticateToken, getMediaDocs);

/**
 * @openapi
 * /api/accessibility/documents:
 *   get:
 *     tags:
 *       - Document
 *     summary: Get all documents
 *     description: Get All Documents.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successfully fetched documents
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: string
 *                   description: The converted Document data.
 *       '400':
 *         description: Bad Request - No file uploaded
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: No file uploaded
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
accessibilityRouter.get("/documents", authenticateToken, getDocument);

/**
 * @openapi
 * /api/accessibility/convertDocument:
 *   post:
 *     tags:
 *       - Document
 *     summary: Convert Document file
 *     description: Converts an uploaded Document file to another format.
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
 *                 description: The Document file to be converted.
 *               tag:
 *                 type: string
 *                 description: An optional tag for the document.
 *               output_format:
 *                 type: string
 *                 description: File format.
 *               isWhatsApp:
 *                 type: Boolean
 *                 description: true for calling this api from whatsapp
 *                 default: false
 *               extraParams:
 *                 type: String
 *                 description: Extra parameter in string object foramt
 *     responses:
 *       '200':
 *         description: Successful conversion
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: string
 *                   description: The converted Document data.
 *       '400':
 *         description: Bad Request - No file uploaded
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: No file uploaded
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
accessibilityRouter.post(
  "/convertDocument",
  authenticateToken,
  upload.single("file"),
  convertDocument
);

accessibilityRouter.post("/user-docs-callback", userDocCallback);

accessibilityRouter.post("/user-mediaDocs-callback", userMediaDocsCallback);

export default accessibilityRouter;
