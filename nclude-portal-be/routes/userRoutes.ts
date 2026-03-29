import express from "express";
import {
  authenticatePrivilageKey,
  authenticateToken,
} from "../middleware/authMiddleware";
import {
  getAccountInfoController,
  getBookById,
  getBookInRequestedFormat,
  getBooks,
  getTelanganaBooks,
  getBooksByCatagoryAndLang,
  getBooksByCategory,
  getBooksByLang,
  getCategories,
  getLastUserSession,
  getMp3ZipController,
  getSavedBooksForUser,
  getUserController,
  getUserInfo,
  getUserName,
  patchAccountInfoController,
  patchUserController,
  saveBookInUserSelf,
  saveUserSession,
  updateUserSession,
  saveUserPreferences,
  getFrontendSecretController,
  // updateCategoryTelanganaBooks,
} from "../controller/userControllers";
import multer from "multer";
const upload = multer();

const userRouter = express.Router();

/**
 * @openapi
 * /api/user/getUserInfo:
 *   get:
 *     tags:
 *       - User
 *     summary: Get user information
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.get("/getUserInfo", authenticateToken, getUserInfo);

/**
 * @openapi
 * /api/user/getUsername:
 *   get:
 *     tags:
 *       - User
 *     summary: Get username
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.get("/getUsername", authenticateToken, getUserName);

/**
 * @openapi
 * /api/user/getBooks:
 *   get:
 *     tags:
 *       - Books
 *     summary: Get books
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: search
 *         in: query
 *         required: false
 *         schema:
 *           type: string
 *       - name: page
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: limit
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.get("/getBooks", authenticateToken, getBooks);

/**
 * @openapi
 * /api/user/getCategories:
 *   get:
 *     tags:
 *       - Books
 *     summary: Get categories
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: string
 */
userRouter.get("/getCategories", getCategories);

/**
 * @openapi
 * /api/user/getBooksByCat:
 *   post:
 *     tags:
 *       - Books
 *     summary: Get books by category
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               category:
 *                 type: string
 *     parameters:
 *       - name: page
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: limit
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.post("/getBooksByCat", authenticateToken, getBooksByCategory);

/**
 * @openapi
 * /api/user/getBooksByLang:
 *   post:
 *     tags:
 *       - Books
 *     summary: Get books by language
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               language:
 *                 type: string
 *                 description: The language of the books to retrieve
 *     parameters:
 *       - name: page
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: limit
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 books:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                       title:
 *                         type: string
 *                       author:
 *                         type: string
 *                       language:
 *                         type: string
 *                       category:
 *                         type: string
 *                       topics:
 *                         type: array
 *                         items:
 *                           type: string
 *                       publicationDate:
 *                         type: string
 *                         format: date
 *                       formats:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             formatType:
 *                               type: string
 *                             url:
 *                               type: string
 *                             fileSize:
 *                               type: number
 *                       downloads:
 *                         type: number
 *                       rating:
 *                         type: number
 *                 totalBooks:
 *                   type: integer
 */
userRouter.post("/getBooksByLang", authenticateToken, getBooksByLang);

/**
 * @openapi
 * /api/user/booksByCategoryAndLang:
 *   post:
 *     tags:
 *       - Books
 *     summary: Get books by category and language
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               language:
 *                 type: string
 *                 description: The language of the books
 *               category:
 *                 type: string
 *                 description: The category of the books
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *         description: Number of items per page
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 books:
 *                   type: array
 *                   items:
 *                     type: object
 *                 totalBooks:
 *                   type: integer
 *       '400':
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 */
userRouter.post(
  "/booksByCategoryAndLang",
  authenticateToken,
  getBooksByCatagoryAndLang
);

/**
 * @openapi
 * /api/user/getBookById/{id}:
 *   get:
 *     tags:
 *       - Books
 *     summary: Get book by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.get("/getBookById/:id", authenticateToken, getBookById);

/**
 * @openapi
 * /api/user/saveBook:
 *   post:
 *     tags:
 *       - Books
 *     summary: Save book in user self
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bookId:
 *                 type: string
 *               formatType:
 *                 type: string
 *               formatLink:
 *                 type: string
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.post("/saveBook", authenticateToken, saveBookInUserSelf);

/**
 * @openapi
 * /api/user/requestFormat:
 *   post:
 *     tags:
 *       - Books
 *     summary: Request book in specific format
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bookId:
 *                 type: string
 *               formatType:
 *                 type: string
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.post("/requestFormat", authenticateToken, getBookInRequestedFormat);

/**
 * @openapi
 * /api/user/getSavedBooks:
 *   get:
 *     tags:
 *       - Books
 *     summary: Get saved books for user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.get("/getSavedBooks", authenticateToken, getSavedBooksForUser);

userRouter.post("/getMp3Zip", getMp3ZipController);

/**
 * @openapi
 * /api/user//user-session/{origin}/{userPhone}:
 *   get:
 *     tags:
 *       - UserSession
 *     summary: Get user session by token
 *     parameters:
 *       - name: prigin
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *       - name: userPhone
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.get(
  "/user-session/:origin/:userPhone",
  authenticatePrivilageKey,
  getLastUserSession
);

/**
 * @openapi
 * /api/user/user-session:
 *   post:
 *     summary: Create a new user session
 *     description: Create a new session for the user with phone, language, current step, and selected options.
 *     parameters:
 *       - name: userPhone
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userPhone:
 *                 type: string
 *               currentStep:
 *                 type: string
 *               selectedOptions:
 *                 type: array
 *                 items:
 *                   type: string
 *               language:
 *                 type: string
 *               token:
 *                 type: string
 *               messages:
 *                 type: array
 *                 items:
 *                   type: string
 *               origin:
 *                 type: string
 *     responses:
 *       201:
 *         description: User session created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       500:
 *         description: Internal server error
 */
userRouter.post(
  "/user-session/:userPhone",
  authenticatePrivilageKey,
  saveUserSession
);

/**
 * @openapi
 * /api/user/user-session:
 *   pathc:
 *     summary: Update a new user session
 *     description: Update the user based on phone and origin
 *     parameters:
 *       - name: userPhone
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userPhone:
 *                 type: string
 *               currentStep:
 *                 type: string
 *               selectedOptions:
 *                 type: array
 *                 items:
 *                   type: string
 *               token:
 *                 type: string
 *               messages:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: User session updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       500:
 *         description: Internal server error
 */
userRouter.patch(
  "/user-session/:userPhone",
  authenticatePrivilageKey,
  updateUserSession
);

/**
 * @openapi
 * /api/user/user-preferences:
 *   post:
 *     summary: Insert user preference
 *     description: Insert the user preferences based on phone
 *     parameters:
 *       - name: userPhone
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               receiveDailyNewsNotification:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: User preferences created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       500:
 *         description: Internal server error
 */
userRouter.post(
  "/user-preferences/:userPhone",
  authenticatePrivilageKey,
  saveUserPreferences
);

// /**
//  * @openapi
//  * /api/user/getUser:
//  *   get:
//  *     tags:
//  *       - User
//  *     summary: Get user data
//  *     description: Retrieve the details of the authenticated user.
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       '200':
//  *         description: Successful operation
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                   example: true
//  *                 data:
//  *                   type: object
//  *                   properties:
//  *                     _id:
//  *                       type: string
//  *                       example: "abcd1234"
//  *                     phoneNumber:
//  *                       type: string
//  *                       example: "9876543210"
//  *                     userName:
//  *                       type: string
//  *                       example: "John Doe"
//  *                     email:
//  *                       type: string
//  *                       example: "john.doe@example.com"
//  *                     isOrg:
//  *                       type: boolean
//  *                       example: false
//  *                     role:
//  *                       type: string
//  *                       example: "user"
//  *                     resume:
//  *                       type: string
//  *                       example: "https://example.com/resume.pdf"
//  *                     social:
//  *                       type: array
//  *                       items:
//  *                         type: string
//  *                       example:
//  *                         - "https://linkedin.com/in/johndoe"
//  *       '400':
//  *         description: Bad Request
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                   example: false
//  *                 message:
//  *                   type: string
//  *                   example: "User ID is required"
//  *       '404':
//  *         description: User not found
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                   example: false
//  *                 message:
//  *                   type: string
//  *                   example: "User not found"
//  *       '500':
//  *         description: Internal Server Error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                   example: false
//  *                 message:
//  *                   type: string
//  *                   example: "An unexpected error occurred"
//  */
// userRouter.get('/getUser',authenticateToken,getUserController);

/**
 * @openapi
 * /api/user/patchUser:
 *   patch:
 *     tags:
 *       - User
 *     summary: Update user information
 *     description: Update user information such as phone number, email, profile info, or upload a resume file to S3 and save its URL in the user model.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "1234567890"
 *               userName:
 *                 type: string
 *                 example: "John Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@example.com"
 *               isOrg:
 *                 type: boolean
 *                 example: false
 *               orgId:
 *                 type: string
 *                 example: "org1234"
 *               role:
 *                 type: string
 *                 example: "admin"
 *               scope:
 *                 type: string
 *                 example: "portal"
 *               social:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["https://linkedin.com/in/johndoe", "https://twitter.com/johndoe"]
 *               profileInfo:
 *                 type: string
 *                 example: "A short profile description."
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Upload a file for the resume.
 *     responses:
 *       200:
 *         description: User updated successfully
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
 *                       example: "64bfcdb87354f0b1a27f9a58"
 *                     phoneNumber:
 *                       type: string
 *                       example: "1234567890"
 *                     userName:
 *                       type: string
 *                       example: "John Doe"
 *                     email:
 *                       type: string
 *                       example: "john.doe@example.com"
 *                     isOrg:
 *                       type: boolean
 *                       example: false
 *                     orgId:
 *                       type: string
 *                       example: "org1234"
 *                     role:
 *                       type: string
 *                       example: "admin"
 *                     scope:
 *                       type: string
 *                       example: "portal"
 *                     social:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["https://linkedin.com/in/johndoe", "https://twitter.com/johndoe"]
 *                     profileInfo:
 *                       type: string
 *                       example: "A short profile description."
 *                     resume:
 *                       type: string
 *                       example: "https://s3.amazonaws.com/istem-library-v2/documents/resume.pdf"
 *       400:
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
 *                   example: "No fields provided for update"
 *       404:
 *         description: User not found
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
 *                   example: "User not found"
 *       500:
 *         description: Internal server error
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
 *                   example: "Error in patching user data: Unexpected error occurred"
 */
userRouter.patch(
  "/patchUser",
  authenticateToken,
  upload.single("file"),
  patchUserController
);

/**
 * @openapi
 * /api/user/getAccountInfo:
 *   get:
 *     tags:
 *       - User
 *     summary: Get account information
 *     description: Retrieve the account information of the authenticated user.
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
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                       example: "abcd1234"
 *                     userId:
 *                       type: string
 *                       example: "user5678"
 *                     employmentStatus:
 *                       type: string
 *                       example: "Employed"
 *                     jobSearchStatus:
 *                       type: string
 *                       example: "Not Searching"
 *                     disability:
 *                       type: string
 *                       example: "Visual Impairment"
 *                     preferredIndustry:
 *                       type: string
 *                       example: "IT"
 *                     preferredRole:
 *                       type: string
 *                       example: "Software Developer"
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
 *                   example: "User ID is required"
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
userRouter.get("/getAccountInfo", authenticateToken, getAccountInfoController);

/**
 * @openapi
 * /api/user/patchAccountInfo:
 *   patch:
 *     tags:
 *       - User
 *     summary: Update account information
 *     description: Partially update the account information of the authenticated user.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               employmentStatus:
 *                 type: string
 *                 example: "Unemployed"
 *               jobSearchStatus:
 *                 type: string
 *                 example: "Actively Searching"
 *               disability:
 *                 type: string
 *                 example: "Hearing Impairment"
 *               preferredIndustry:
 *                 type: string
 *                 example: "Healthcare"
 *               preferredRole:
 *                 type: string
 *                 example: "Nurse"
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
 *                     userId:
 *                       type: string
 *                       example: "user5678"
 *                     employmentStatus:
 *                       type: string
 *                       example: "Unemployed"
 *                     jobSearchStatus:
 *                       type: string
 *                       example: "Actively Searching"
 *                     disability:
 *                       type: string
 *                       example: "Hearing Impairment"
 *                     preferredIndustry:
 *                       type: string
 *                       example: "Healthcare"
 *                     preferredRole:
 *                       type: string
 *                       example: "Nurse"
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
userRouter.patch(
  "/patchAccountInfo",
  authenticateToken,
  patchAccountInfoController
);

/**
 * @openapi
 *   /api/user/secrets/{key}:
 *     get:
 *       tags:
 *         - Secret
 *       summary: Retrieve a specific secret from AWS Secrets Manager
 *       description: Fetch a secret value from AWS Secrets Manager using the provided secret key.
 *       security:
 *         - bearerAuth: []
 *       responses:
 *         '200':
 *           description: Successfully retrieved the secret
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
 *                     example: "mongodb+srv://user:password@cluster0.mongodb.net/db?retryWrites=true&w=majority"
 *         '400':
 *           description: Invalid key or bad request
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
 *                     example: "Invalid key provided"
 *         '404':
 *           description: Secret not found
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
 *                     example: "Secret not found for the given key"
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
userRouter.get("/secrets", authenticateToken, getFrontendSecretController);

/**
 * @openapi
 * /api/user/getTelanganaBooks:
 *   get:
 *     tags:
 *       - Books
 *     summary: Get Telangana books
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: search
 *         in: query
 *         required: false
 *         schema:
 *           type: string
 *       - name: page
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: limit
 *         in: query
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
userRouter.get("/getTelanganaBooks", authenticateToken, getTelanganaBooks);

// userRouter.get("/update-telangana-books",  updateCategoryTelanganaBooks);
export default userRouter;
