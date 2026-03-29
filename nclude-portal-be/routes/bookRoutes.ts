import express from 'express';
import { addReviewController, allBooksController, allCommentsController, getUserReviewController, uploadBookController } from '../controller/bookController';
import { authenticateToken } from '../middleware/authMiddleware';

const bookRouter = express.Router();

bookRouter.post('/uploadBook',uploadBookController);

bookRouter.post('/addReview',authenticateToken,addReviewController);

bookRouter.get('/userReview/:bookId',authenticateToken,getUserReviewController);

bookRouter.get('/allComments/:bookId',authenticateToken,allCommentsController);

bookRouter.get('/allbooks',allBooksController)

export default bookRouter;