import express from 'express';
import multer from 'multer';
import { approveOrRejectUserRequest, uploadFileWithUsersInfo } from '../controller/orgControllers';
const upload = multer();

const orgRouter = express.Router();

orgRouter.post('/uploadFileWithUsers',upload.single('file'),uploadFileWithUsersInfo);

orgRouter.get('/approval',approveOrRejectUserRequest);

export default orgRouter;